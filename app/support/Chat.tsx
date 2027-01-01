"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { browserClient } from "@/lib/supabase/client";
import { TOPICS, topicByTitle, type Topic } from "@/lib/support-topics";
import { FLOWS, type Node } from "@/lib/support-flow";

type Msg = {
  id: string;
  body: string;
  from_staff: boolean;
  created_at: string;
  topic: string | null;
  auto?: boolean;
  about_email?: string | null;
  details?: string | null;
  kind?: string;
  file_path?: string | null;
};
type Step = { node: string; picked?: string };

const COLS = "id, body, from_staff, created_at, topic, auto, about_email, details, kind, file_path";
const BUCKET = "support-files";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const time = (t: string) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const day = (t: string) => new Date(t).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });

// One support conversation. Members get the Goozio assistant first (pick a problem, which
// account, guided steps, "Did that help?"), then a live agent or an appeal with ID.
// Staff (staff=true) see the member's messages and reply.
export default function Chat({ userId, me, staff, title, back, email = "", startTopic }: { userId: string; me: string; staff: boolean; title: string; back?: string; email?: string; startTopic?: string }) {
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const reload = useRef<() => void>(() => {});
  const started = useRef(false);

  // Member assistant state.
  const [picking, setPicking] = useState(false);
  const [topic, setTopic] = useState<Topic | null>(null);
  const [acct, setAcct] = useState<string | null>(null);
  const [other, setOther] = useState(false);
  const [otherEmail, setOtherEmail] = useState("");
  const [path, setPath] = useState<Step[]>([]);
  const [notes, setNotes] = useState<string[]>([]);
  const [idFile, setIdFile] = useState<File | null>(null);

  const asking = !staff && !!topic && acct === null;
  const flow = topic ? FLOWS[topic.title] : undefined;
  const cur: Node | undefined = flow && path.length ? flow[path[path.length - 1].node] : undefined;
  const action = cur && "action" in cur ? cur.action : null;
  // Members write only when handed to an agent, or when an open chat continues.
  const canWrite = staff || (!picking && !asking && (topic ? action === "agent" || action === "appeal" : (msgs?.length ?? 0) > 0));

  useEffect(() => {
    const sb = browserClient();
    let live = true;
    const load = async () => {
      const { data } = await sb.from("support_messages").select(COLS).eq("user_id", userId).order("created_at", { ascending: true }).limit(500);
      if (!live || !data) return;
      setMsgs(data as Msg[]);
      if (!started.current) {
        started.current = true;
        // Opened from a screen that already knows the problem (e.g. Account disabled): start that topic.
        const st = !staff && startTopic ? topicByTitle(startTopic) : undefined;
        if (st) {
          setTopic(st);
          setAcct(email);
          setPath([{ node: "start" }]);
        } else if (!staff && data.length === 0) setPicking(true);
      }
    };
    load();
    reload.current = () => setTimeout(load, 700);
    const t = setInterval(() => document.visibilityState === "visible" && load(), 3000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [userId, staff]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [msgs?.length, path.length, acct, picking]);

  function reset() {
    setTopic(null);
    setAcct(null);
    setOther(false);
    setOtherEmail("");
    setPath([]);
    setNotes([]);
    setIdFile(null);
    setText("");
  }

  function chooseTopic(t: Topic) {
    reset();
    setTopic(t);
    setPicking(false);
  }

  function chooseAcct(a: string) {
    setAcct(a);
    setPath([{ node: "start" }]);
  }

  function pick(label: string, next: string, note?: string) {
    setPath((p) => [...p.slice(0, -1), { ...p[p.length - 1], picked: label }, { node: next }]);
    if (note) setNotes((n) => [...n, note]);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    const appeal = !staff && action === "appeal";
    if (appeal && !idFile) return setErr("Please add a photo of your ID.");
    setSending(true);
    setErr("");
    const sb = browserClient();
    let file_path: string | null = null;
    if (appeal && idFile) {
      const ext = (idFile.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "jpg";
      const name = `${userId}/${Date.now()}-id.${ext}`;
      const up = await sb.storage.from(BUCKET).upload(name, idFile, { contentType: idFile.type || "image/jpeg" });
      if (up.error) {
        setSending(false);
        return setErr("Couldn't upload your ID. Please try a smaller photo (under 10 MB).");
      }
      file_path = name;
    }
    const first = !staff && !!topic;
    const { data, error } = await sb
      .from("support_messages")
      .insert({
        user_id: userId,
        sender: me,
        from_staff: staff,
        body: body.slice(0, 2000),
        topic: first ? topic!.title : null,
        about_email: first ? acct : null,
        details: first && notes.length ? notes.join(" · ").slice(0, 500) : null,
        kind: appeal ? "appeal" : "message",
        file_path,
      })
      .select(COLS)
      .single();
    setSending(false);
    if (error || !data) return setErr("Couldn't send. Please try again.");
    reset();
    setMsgs((m) => [...(m || []), data as Msg]);
    if (!staff) reload.current();
  }

  async function openFile(p: string) {
    const { data } = await browserClient().storage.from(BUCKET).createSignedUrl(p, 300);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank", "noopener");
  }

  const fill = (s: string) => s.replaceAll("{email}", acct || "your email");

  let lastDay = "";
  return (
    <div className="sc">
      <header className="sc-top">
        {back && <Link href={back} className="sc-back" aria-label="Back">‹</Link>}
        <span className="sc-av" aria-hidden="true">{staff ? title.slice(0, 1).toUpperCase() : "G"}</span>
        <div>
          <b>{title}</b>
          <small>{staff ? "Member" : "Assistant · live agents reply here too"}</small>
        </div>
        {!staff && !picking && msgs !== null && (msgs.length > 0 || topic) && (
          <button type="button" className="sc-new" onClick={() => { reset(); setPicking(true); }}>+ New</button>
        )}
      </header>
      <div className="sc-list">
        {picking ? (
          <div className="sc-topics">
            <b className="sc-topics-h">What do you need help with?</b>
            <span className="muted">Pick one and our assistant will help.</span>
            <ul>
              {TOPICS.map((t) => (
                <li key={t.title}>
                  <button type="button" onClick={() => chooseTopic(t)}>
                    <span className="sc-ti" aria-hidden="true">{t.icon}</span>
                    <span><b>{t.title}</b><small>{t.sub}</small></span>
                    <span className="sc-chev" aria-hidden="true">›</span>
                  </button>
                </li>
              ))}
            </ul>
            {msgs && msgs.length > 0 && <button type="button" className="sc-cancel" onClick={() => setPicking(false)}>Back to chat</button>}
          </div>
        ) : msgs === null ? (
          <p className="muted sc-empty">Loading…</p>
        ) : (
          <>
            {msgs.length === 0 && !topic && (
              <div className="sc-empty">
                <b>{staff ? "No messages yet" : "How can we help?"}</b>
              </div>
            )}
            {msgs.map((m) => {
              const d = day(m.created_at);
              const show = d !== lastDay;
              lastDay = d;
              const mine = m.from_staff === staff;
              return (
                <div key={m.id}>
                  {show && <p className="sc-day">{d}</p>}
                  <div className={`sc-msg${mine ? " me" : ""}`}>
                    {m.auto && <span className="sc-bot">Goozio assistant</span>}
                    {m.kind === "appeal" && <span className="sc-tag">📝 Appeal</span>}
                    {m.topic && <span className="sc-tag">{topicByTitle(m.topic)?.icon} {m.topic}</span>}
                    {m.about_email && <span className="sc-about">Account: {m.about_email}</span>}
                    {m.details && <span className="sc-about">{m.details}</span>}
                    <p>{m.body}</p>
                    {m.file_path && (
                      <button type="button" className="sc-file" onClick={() => openFile(m.file_path!)}>🪪 View ID photo</button>
                    )}
                    <small>{time(m.created_at)}</small>
                  </div>
                </div>
              );
            })}
            {!staff && topic && (
              <>
                <div className="sc-msg sc-botmsg">
                  <span className="sc-bot">Goozio assistant</span>
                  <span className="sc-tag">{topic.icon} {topic.title}</span>
                  <p>Which account is this about?</p>
                </div>
                {asking ? (
                  <div className="sc-acct">
                    {email && (
                      <button type="button" className="sc-acct-opt" onClick={() => chooseAcct(email)}>
                        <span className="sc-ti" aria-hidden="true">👤</span>
                        <span><b>This account</b><small>{email}</small></span>
                        <span className="sc-chev" aria-hidden="true">›</span>
                      </button>
                    )}
                    {!other ? (
                      <button type="button" className="sc-acct-opt" onClick={() => setOther(true)}>
                        <span className="sc-ti" aria-hidden="true">✉️</span>
                        <span><b>A different account</b><small>Enter the email on that account</small></span>
                        <span className="sc-chev" aria-hidden="true">›</span>
                      </button>
                    ) : (
                      <form
                        className="sc-acct-form"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const v = otherEmail.trim();
                          if (EMAIL.test(v)) chooseAcct(v.toLowerCase());
                        }}
                      >
                        <label htmlFor="sc-oe">Email on that account</label>
                        <input id="sc-oe" type="email" inputMode="email" autoComplete="email" autoFocus value={otherEmail} onChange={(e) => setOtherEmail(e.target.value)} placeholder="name@example.com" />
                        <button type="submit" className="cm-send" disabled={!EMAIL.test(otherEmail.trim())}>Continue</button>
                      </form>
                    )}
                  </div>
                ) : (
                  <div className="sc-msg me"><p>{acct === email ? "This account" : acct}</p></div>
                )}
                {flow &&
                  path.map((s, i) => {
                    const n = flow[s.node];
                    if (!n) return null;
                    const last = i === path.length - 1;
                    return (
                      <div key={i} className="sc-step">
                        {n.say.map((line, j) => (
                          <div key={j} className="sc-msg sc-botmsg">
                            {j === 0 && <span className="sc-bot">Goozio assistant</span>}
                            <p>{fill(line)}</p>
                          </div>
                        ))}
                        {s.picked && <div className="sc-msg me"><p>{s.picked}</p></div>}
                        {last && "options" in n && (
                          <div className="sc-quick">
                            {n.options.map((o) => (
                              <button key={o.label} type="button" onClick={() => pick(o.label, o.next, o.note)}>{o.label}</button>
                            ))}
                          </div>
                        )}
                        {last && "action" in n && n.action === "done" && (
                          <div className="sc-quick">
                            <button type="button" onClick={() => { reset(); setPicking(true); }}>Ask something else</button>
                            <button type="button" onClick={reset}>Close</button>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </>
            )}
          </>
        )}
        <div ref={end} />
      </div>
      {err && <p className="err sc-err" role="alert">{err}</p>}
      {canWrite && action === "appeal" && (
        <div className="sc-id">
          <label className="sc-idpick">
            <input type="file" accept="image/*" onChange={(e) => { setIdFile(e.target.files?.[0] || null); setErr(""); }} hidden />
            <span className="sc-ti" aria-hidden="true">🪪</span>
            <span><b>{idFile ? "ID photo added" : "Add a photo of your ID"}</b><small>{idFile ? idFile.name : "Driver's license, passport or state ID"}</small></span>
            <span className="sc-chev" aria-hidden="true">{idFile ? "✓" : "+"}</span>
          </label>
        </div>
      )}
      {canWrite && (
        <form className="cm-say sc-say" onSubmit={send}>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(e);
              }
            }}
            rows={1}
            maxLength={2000}
            autoFocus={!!topic}
            placeholder={action === "appeal" ? "Why should we review this?" : "Write your message…"}
            aria-label="Message"
          />
          <button type="submit" className="cm-send" disabled={!text.trim() || sending || (action === "appeal" && !idFile)}>
            {sending ? "Sending…" : "Send"}
          </button>
        </form>
      )}
    </div>
  );
}

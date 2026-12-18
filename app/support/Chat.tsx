"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { browserClient } from "@/lib/supabase/client";
import { TOPICS, topicByTitle, type Topic } from "@/lib/support-topics";

type Msg = { id: string; body: string; from_staff: boolean; created_at: string; topic: string | null; auto?: boolean; about_email?: string | null };

const time = (t: string) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const day = (t: string) => new Date(t).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });

// One support conversation. Members see "Goozio support" on the other side;
// staff (staff=true) see the member. New messages show within a few seconds.
export default function Chat({ userId, me, staff, title, back, email = "" }: { userId: string; me: string; staff: boolean; title: string; back?: string; email?: string }) {
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const count = useRef(0);
  // Members pick what their question is about before writing.
  const [picking, setPicking] = useState(false);
  const [topic, setTopic] = useState<Topic | null>(null);
  // Which account the question is about (asked after the topic, like Meta's help center).
  const [acct, setAcct] = useState<string | null>(null);
  const [other, setOther] = useState(false);
  const [otherEmail, setOtherEmail] = useState("");
  const asking = !staff && !!topic && acct === null;

  const reload = useRef<() => void>(() => {});
  useEffect(() => {
    const sb = browserClient();
    let live = true;
    const load = async () => {
      const { data } = await sb.from("support_messages").select("id, body, from_staff, created_at, topic, auto, about_email").eq("user_id", userId).order("created_at", { ascending: true }).limit(500);
      if (live && data) {
        setMsgs((old) => {
          if (old === null && !staff && data.length === 0) setPicking(true);
          return data as Msg[];
        });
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
    if (msgs && msgs.length !== count.current) {
      count.current = msgs.length;
      end.current?.scrollIntoView({ block: "end" });
    }
  }, [msgs]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setErr("");
    const { data, error } = await browserClient()
      .from("support_messages")
      .insert({ user_id: userId, sender: me, from_staff: staff, body: body.slice(0, 2000), topic: staff ? null : topic?.title ?? null, about_email: staff ? null : acct || null })
      .select("id, body, from_staff, created_at, topic, auto, about_email")
      .single();
    setSending(false);
    if (error || !data) return setErr("Couldn't send. Please try again.");
    setText("");
    setTopic(null);
    setAcct(null);
    setMsgs((m) => [...(m || []), data as Msg]);
    if (!staff) reload.current();
  }

  let lastDay = "";
  return (
    <div className="sc">
      <header className="sc-top">
        {back && <Link href={back} className="sc-back" aria-label="Back">‹</Link>}
        <span className="sc-av" aria-hidden="true">{staff ? title.slice(0, 1).toUpperCase() : "G"}</span>
        <div>
          <b>{title}</b>
          <small>{staff ? "Member" : "We usually reply within a few hours"}</small>
        </div>
        {!staff && !picking && msgs !== null && msgs.length > 0 && (
          <button type="button" className="sc-new" onClick={() => { setPicking(true); setTopic(null); }}>+ New</button>
        )}
      </header>
      <div className="sc-list">
        {picking ? (
          <div className="sc-topics">
            <b className="sc-topics-h">What do you need help with?</b>
            <span className="muted">Pick one, then tell us more.</span>
            <ul>
              {TOPICS.map((t) => (
                <li key={t.title}>
                  <button type="button" onClick={() => { setTopic(t); setAcct(null); setOther(false); setOtherEmail(""); setPicking(false); }}>
                    <span className="sc-ti" aria-hidden="true">{t.icon}</span>
                    <span><b>{t.title}</b><small>{t.sub}</small></span>
                    <span className="sc-chev" aria-hidden="true">›</span>
                  </button>
                </li>
              ))}
            </ul>
            {msgs && msgs.length > 0 && <button type="button" className="sc-cancel" onClick={() => setPicking(false)}>Back to chat</button>}
          </div>
        ) : asking ? (
          <div className="sc-acct">
            <span className="sc-tag">{topic!.icon} {topic!.title}</span>
            <b className="sc-topics-h">Which account is this about?</b>
            <span className="muted">This helps our agent find the right account.</span>
            {email && (
              <button type="button" className="sc-acct-opt" onClick={() => setAcct(email)}>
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
                  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) setAcct(v.toLowerCase());
                }}
              >
                <label htmlFor="sc-oe">Email on that account</label>
                <input id="sc-oe" type="email" inputMode="email" autoComplete="email" autoFocus value={otherEmail} onChange={(e) => setOtherEmail(e.target.value)} placeholder="name@example.com" />
                <button type="submit" className="cm-send" disabled={!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(otherEmail.trim())}>Continue</button>
              </form>
            )}
            <button type="button" className="sc-cancel" onClick={() => { setTopic(null); setPicking(true); }}>Pick a different problem</button>
          </div>
        ) : msgs === null ? (
          <p className="muted sc-empty">Loading…</p>
        ) : msgs.length === 0 ? (
          <div className="sc-empty">
            <b>{staff ? "No messages yet" : topic ? topic.title : "How can we help?"}</b>
            <span className="muted">{staff ? "" : topic ? topic.ask : "Send us a message and our team will answer here."}</span>
          </div>
        ) : (
          msgs.map((m) => {
            const d = day(m.created_at);
            const show = d !== lastDay;
            lastDay = d;
            const mine = m.from_staff === staff;
            return (
              <div key={m.id}>
                {show && <p className="sc-day">{d}</p>}
                <div className={`sc-msg${mine ? " me" : ""}`}>
                  {m.auto && <span className="sc-bot">Goozio assistant</span>}
                  {m.topic && <span className="sc-tag">{topicByTitle(m.topic)?.icon} {m.topic}</span>}
                  {m.about_email && <span className="sc-about">Account: {m.about_email}</span>}
                  <p>{m.body}</p>
                  <small>{time(m.created_at)}</small>
                </div>
              </div>
            );
          })
        )}
        <div ref={end} />
      </div>
      {topic && !picking && !asking && (
        <div className="sc-pick">
          <span className="sc-tag">{topic.icon} {topic.title}</span>
          {acct && <span className="sc-about">{acct}</span>}
          <button type="button" aria-label="Change topic" onClick={() => setPicking(true)}>Change</button>
          {msgs && msgs.length > 0 && <p>{topic.ask}</p>}
          {topic.tip && <p>{topic.tip.text} <Link href={topic.tip.href}>{topic.tip.link}</Link></p>}
        </div>
      )}
      {err && <p className="err sc-err" role="alert">{err}</p>}
      {!picking && !asking && <form className="cm-say sc-say" onSubmit={send}>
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
          placeholder={topic ? "Write your message…" : "Type a message…"}
          autoFocus={!!topic}
          aria-label="Message"
        />
        <button type="submit" className="cm-send" disabled={!text.trim() || sending}>{sending ? "Sending…" : "Send"}</button>
      </form>}
    </div>
  );
}

"use client";
import Link from "next/link";
import { useState } from "react";
import { useBackSteps } from "@/lib/useBackClose";
import { reportContent, type ReportReason } from "@/app/report-actions";

// Bottom sheet for reporting a post, video or shared sound.
// Copyright and trademark reports ask for what a takedown notice needs
// (who you are, the original work, a signature and two statements).
export default function ReportSheet({
  photoId,
  soundId,
  label,
  what = "post",
  loginNext = "/",
  page = false,
  onClose,
}: {
  /** Settings > Report a problem: shown as a page, and asks for the link to the post or clip */
  page?: boolean;
  photoId?: string;
  soundId?: string;
  label?: string;
  what?: "post" | "video" | "sound";
  loginNext?: string;
  onClose: () => void;
}) {
  const [step, setStep] = useState<"why" | "form" | "done" | "login">("why");
  // Phone Back from the form returns to the list of reasons.
  useBackSteps(step === "why" ? 0 : 1, (n) => setStep(n ? "form" : "why"));
  const [reason, setReason] = useState<ReportReason>("copyright");
  const [relation, setRelation] = useState<"owner" | "agent" | "">("");
  const [original, setOriginal] = useState("");
  const [link, setLink] = useState("");
  const [postLink, setPostLink] = useState("");
  const needLink = !photoId && !soundId;
  const [details, setDetails] = useState("");
  const [name, setName] = useState("");
  const [faith, setFaith] = useState(false);
  const [true_, setTrue] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [number, setNumber] = useState("");
  const legal = reason !== "other";
  const right = reason === "trademark" ? "trademark" : "copyright";

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    const r = await reportContent({
      photoId,
      soundId,
      postLink: needLink ? postLink : undefined,
      label,
      reason,
      relation: relation || undefined,
      original,
      originalLink: link,
      details,
      fullName: name,
      sworn: faith && true_,
    }).catch(() => ({ error: "Couldn't send the report. Please try again." }) as { error: string; login?: true });
    setBusy(false);
    if ("login" in r && r.login) return setStep("login");
    if (r.error) return setErr(r.error);
    setNumber(("number" in r && r.number) || "");
    setStep("done");
  }

  const pick = (r: ReportReason) => {
    setReason(r);
    setErr("");
    setStep("form");
  };

  const done = (
    <>
      <span className="rp-ok" aria-hidden="true">✓</span>
      <h3>Report sent</h3>
      {number && <p className="rp-no">Report number <b>{number}</b></p>}
      <p className="sub">Thank you. We&apos;ll review your report and get back to you within 24 to 48 hours. You&apos;ll find our answer in Help &amp; support.</p>
      <button type="button" className="b" onClick={onClose}>OK</button>
    </>
  );

  return (
    <div className={page ? "rp-page" : "pv-sheet-back rp-back"} onClick={(e) => !page && e.target === e.currentTarget && onClose()}>
      <div className={page ? "rp" : "pv-sheet rp"} role={page ? undefined : "dialog"} aria-modal={page ? undefined : true} aria-label={`Report ${what}`}>
        {step === "why" && (
          <>
            {!page && <h3>Report this {what}</h3>}
            <p className="sub">Your report is confidential. The account that posted it won&apos;t see who reported it.</p>
            <button type="button" className="rp-opt" onClick={() => pick("copyright")}>
              <b>Copyright infringement</b>
              <small>It uses my photo, video, music or other creative work without permission</small>
            </button>
            <button type="button" className="rp-opt" onClick={() => pick("trademark")}>
              <b>Trademark infringement</b>
              <small>It uses my brand name or logo in a way that could confuse people</small>
            </button>
            <button type="button" className="rp-opt" onClick={() => pick("other")}>
              <b>Something else</b>
              <small>Spam, scam, harassment, nudity or another violation</small>
            </button>
            <button type="button" className="muted" onClick={onClose}>Cancel</button>
          </>
        )}

        {step === "form" && (
          <form className="rp-form" onSubmit={send}>
            <h3>{reason === "copyright" ? "Copyright report" : reason === "trademark" ? "Trademark report" : "Report a problem"}</h3>
            {needLink && (
              <label className="rp-f">
                <span>{reason === "copyright" ? "Link to the video or post you're reporting" : "Link to the post or clip"} <span className="req">*</span></span>
                <input type="url" inputMode="url" maxLength={500} value={postLink} onChange={(e) => setPostLink(e.target.value)} placeholder="https://goozio.vercel.app/b/…" />
                <small className="rp-hint">On the video or post, tap Share, then Copy link, and paste it here.</small>
              </label>
            )}
            {reason === "copyright" && (
              <label className="rp-f">
                <span>Link to your original <span className="req">*</span></span>
                <input type="url" inputMode="url" maxLength={500} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" />
                <small className="rp-hint">Copy the link where your original was first posted (for example on Goozio, Instagram, TikTok, YouTube or your website) and paste it here.</small>
              </label>
            )}
            {legal ? (
              <>
                <fieldset className="rp-who">
                  <legend>Who are you? <span className="req">*</span></legend>
                  <label><input type="radio" name="rel" checked={relation === "owner"} onChange={() => setRelation("owner")} /> I own the {right}</label>
                  <label><input type="radio" name="rel" checked={relation === "agent"} onChange={() => setRelation("agent")} /> I&apos;m authorized to act for the {right} owner</label>
                </fieldset>
                <label className="rp-f">
                  <span>{reason === "copyright" ? "Describe your original work" : "Your trademark and where it's registered"} <span className="req">*</span></span>
                  <textarea rows={3} maxLength={1000} value={original} onChange={(e) => setOriginal(e.target.value)} placeholder={reason === "copyright" ? "Title, type of work (song, photo, video) and where it was first published" : "Brand name, registration number and country"} />
                </label>
                {reason !== "copyright" && (
                  <label className="rp-f">
                    <span>Link to the original (optional)</span>
                    <input type="url" inputMode="url" maxLength={500} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" />
                  </label>
                )}
                <label className="rp-f">
                  <span>Additional details (optional)</span>
                  <textarea rows={2} maxLength={2000} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Which part of this content uses your work, and how" />
                </label>
                <label className="rp-f">
                  <span>Full legal name (your electronic signature) <span className="req">*</span></span>
                  <input type="text" autoComplete="name" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
                </label>
                <label className="rp-check">
                  <input type="checkbox" checked={faith} onChange={(e) => setFaith(e.target.checked)} />
                  <span>I have a good faith belief that this use is not authorized by the {right} owner, its agent or the law.</span>
                </label>
                <label className="rp-check">
                  <input type="checkbox" checked={true_} onChange={(e) => setTrue(e.target.checked)} />
                  <span>The information in this report is accurate, and under penalty of perjury, I am the owner or authorized to act for the owner.</span>
                </label>
                <p className="rp-note">False reports can have legal consequences. Your name and email may be shared with the account that posted this content if they file a counter-notice. Read our <Link href="/copyright" target="_blank">Copyright policy</Link>.</p>
              </>
            ) : (
              <label className="rp-f">
                <span>What&apos;s wrong with this {what}? <span className="req">*</span></span>
                <textarea rows={4} maxLength={2000} value={details} onChange={(e) => setDetails(e.target.value)} autoFocus />
              </label>
            )}
            {err && <p className="err" role="alert">{err}</p>}
            <div className="btns">
              <button type="submit" className="b" disabled={busy}>{busy ? "Sending…" : "Submit report"}</button>
              <button type="button" className="b ghost" onClick={() => setStep("why")}>Back</button>
            </div>
          </form>
        )}

        {step === "done" && !page && done}

        {step === "done" && page && (
          <div className="pv-sheet-back rp-back rp-pop-back">
            <div className="pv-sheet rp rp-pop" role="alertdialog" aria-modal="true" aria-label="Report sent">{done}</div>
          </div>
        )}

        {step === "login" && (
          <>
            <h3>Log in to report</h3>
            <p className="sub">You need a Goozio account to send a report.</p>
            <Link className="b" href={`/login?who=member&next=${encodeURIComponent(loginNext)}`}>Log in</Link>
            <button type="button" className="muted" onClick={onClose}>Not now</button>
          </>
        )}
      </div>
    </div>
  );
}

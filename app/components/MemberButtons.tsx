"use client";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { shareWithPic, prefetchPic } from "@/lib/sharePic";
import { keepFields } from "@/lib/keepFields";
import { useBackClose } from "@/lib/useBackClose";
import { saveMemberInfo, type MemberState } from "@/app/me/actions";
import { Sheet } from "./ProfileButtons";
import ProfilePicEdit from "./ProfilePicEdit";

export type MemberInfo = { id: string; name: string; bio: string | null; avatar_url: string | null; avatar_focus: string | null };

// Edit profile for a personal account: picture, profile name and bio.
// Address, phone number and the Contact button come with a business account.
function EditForm({ m, onDone }: { m: MemberInfo; onDone: () => void }) {
  const [state, action, pending] = useActionState<MemberState, FormData>(saveMemberInfo, {});
  const [bio, setBio] = useState(m.bio || "");
  const router = useRouter();
  useEffect(() => {
    if (state.ok) {
      router.refresh();
      onDone();
    }
  }, [state.ok, router, onDone]);
  return (
    <form onSubmit={keepFields(action)} className="ef">
      <label className="ff">
        <span>Profile name</span>
        <input name="name" required maxLength={60} defaultValue={m.name} />
      </label>
      <label className="ff">
        <span>Bio <em>{bio.length}/2000</em></span>
        <textarea name="bio" maxLength={2000} rows={4} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell people a little about yourself." />
      </label>
      <p className="note" style={{ margin: "4px 0 0" }}>
        Address, business phone number and the Contact button are available on business accounts. <Link href="/dashboard/new">Switch to business</Link>
      </p>
      {state.error && <p className="err" role="alert">{state.error}</p>}
      <div className="ef-save">
        <button className="b" type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      </div>
    </form>
  );
}

export default function MemberButtons({ m, isOwner, profileUrl, qr }: { m: MemberInfo; isOwner: boolean; profileUrl: string; qr: string }) {
  const [open, setOpen] = useState<"" | "edit" | "share">("");
  const [copied, setCopied] = useState(false);
  const close = () => setOpen("");
  useBackClose(!!open, close);
  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  return (
    <>
      <div className="pbtns">
        {isOwner && <button type="button" className="pb" onClick={() => setOpen("edit")}>Edit profile</button>}
        <button type="button" className={isOwner ? "pb" : "pb pb-main"} onClick={() => { prefetchPic(m.avatar_url, m.name); setOpen("share"); }}>{isOwner ? "Share profile" : "Share"}</button>
        {isOwner && <Link className="pb pb-link" href="/dashboard/new">Switch to business</Link>}
      </div>

      {open === "edit" && (
        <Sheet title="Edit profile" onClose={close}>
          <div className="ef-pics nocover">
            <ProfilePicEdit member businessId="" name={m.name} url={m.avatar_url} focus={m.avatar_focus} />
          </div>
          <EditForm m={m} onDone={close} />
        </Sheet>
      )}

      {open === "share" && (
        <Sheet title="Share profile" onClose={close}>
          <div className="share">
            <p className="sub">Scan this code with a phone camera to open {m.name}&apos;s page.</p>
            <div className="share-qr" dangerouslySetInnerHTML={{ __html: qr }} role="img" aria-label={`QR code for ${m.name}`} />
            <p className="share-name">{m.name}</p>
            <div className="copyrow">
              <input readOnly value={profileUrl} aria-label="Profile link" onFocus={(e) => e.currentTarget.select()} />
              <button
                className="b ghost"
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(profileUrl);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  } catch {}
                }}
              >
                {copied ? "Copied" : "Copy link"}
              </button>
            </div>
            <div className="btns" style={{ marginTop: 12, justifyContent: "center" }}>
              {canShare && (
                <button type="button" className="b" onClick={() => shareWithPic({ title: m.name, url: profileUrl, pic: m.avatar_url }).catch(() => {})}>
                  Send to someone
                </button>
              )}
              <a className="b ghost" download={`${m.name.replace(/[^\w]+/g, "-")}-qr.svg`} href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qr)}`}>
                Save QR code
              </a>
            </div>
          </div>
        </Sheet>
      )}
    </>
  );
}

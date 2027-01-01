"use client";
import { shareWithPic, prefetchPic } from "@/lib/sharePic";
import { useActionState, useEffect, useRef, useState } from "react";
import { keepFields } from "@/lib/keepFields";
import { useRouter } from "next/navigation";
import { BIO_MAX, CATEGORIES, bioLen, clipBio, whereText } from "@/lib/data";
import { saveProfile, type ProfileState } from "@/app/dashboard/actions";
import LocationInput from "./LocationInput";
import ManualAddress from "./ManualAddress";
import SaveBiz from "./SaveBiz";
import { useHashTab, TabIcons, type PTab } from "./ProfileTabs";
import ProfilePicEdit from "./ProfilePicEdit";
import { useBackClose } from "@/lib/useBackClose";

export type ProfileInfo = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  website: string | null;
  phone: string | null;
  contact_email: string | null;
  street: string | null;
  city: string;
  state: string;
  zip: string | null;
  address: string | null;
  country: string | null;
  lat: number | null;
  lng: number | null;
  show_address: boolean;
  logo_url: string | null;
  logo_focus: string | null;
  cover_url: string | null;
  cover_focus: string | null;
};

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    // Escape closes this sheet, unless the photo framing window is open on top of it.
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector(".fe-back, .ppc, .ppe-back") && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return (
    <div className="sh-back" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sh-box">
        <div className="sh-top">
          <button type="button" className="sh-x" onClick={onClose} aria-label="Close">✕</button>
          <h2>{title}</h2>
        </div>
        {children}
      </div>
    </div>
  );
}

// Profile picture, at the top of Edit profile (tap it to change, like Instagram).
function PhotoSection({ p }: { p: ProfileInfo }) {
  return (
    <div className="ef-pics nocover">
      <ProfilePicEdit businessId={p.id} name={p.name} url={p.logo_url} focus={p.logo_focus} />
    </div>
  );
}

function EditForm({ p, onDone }: { p: ProfileInfo; onDone: () => void }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(saveProfile, {});
  const [bio, setBio] = useState(p.description || "");
  const router = useRouter();
  const errRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (state.ok) {
      router.refresh();
      onDone();
    }
  }, [state.ok, router, onDone]);
  // A problem is shown right by the field it's about, and scrolled into view,
  // so a Save that didn't go through never looks like it did nothing.
  const bioErr = state.error && /bio/i.test(state.error) ? state.error : "";
  useEffect(() => {
    if (state.error) errRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [state]);

  return (
    <form onSubmit={keepFields(action)} className="ef">
      <input type="hidden" name="id" value={p.id} />
      <label className="ff">
        <span>Name</span>
        <input name="name" required maxLength={120} defaultValue={p.name} />
      </label>
      <label className="ff">
        <span>Category</span>
        <select name="category" defaultValue={p.category} required>
          {(CATEGORIES.includes(p.category) ? CATEGORIES : [p.category, ...CATEGORIES]).map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="ff">
        <span>Bio <em className={bioLen(bio) > BIO_MAX ? "over" : undefined}>{bioLen(bio)}/{BIO_MAX}</em></span>
        <textarea name="description" maxLength={2000} rows={5} className="ef-bio" value={bio} onChange={(e) => setBio(clipBio(e.target.value, bio))} placeholder="What you do, your prices or deposit, how to book." />
        {bioErr && <small className="err" role="alert" ref={errRef as React.RefObject<HTMLElement>}>{bioErr}</small>}
      </label>
      <label className="ff">
        <span>Website</span>
        <input name="website" inputMode="url" maxLength={300} defaultValue={p.website || ""} placeholder="yourwebsite.com" />
      </label>

      <h3 className="ef-h">Contact options</h3>
      <label className="ff">
        <span>Phone number</span>
        <input name="phone" type="tel" maxLength={30} defaultValue={p.phone || ""} placeholder="Phone number" />
      </label>
      <label className="ff">
        <span>Email (shown on your page)</span>
        <input name="contact_email" type="email" maxLength={200} defaultValue={p.contact_email || ""} placeholder="hello@yourbusiness.com" />
      </label>

      <h3 className="ef-h">Location</h3>
      <div className="ff">
        <span>Your full address</span>
        <LocationInput id="ef-loc" defaultValue={whereText(p, true)} start={p} />
        <small className="muted">Select a suggestion, or enter your address manually below.</small>
      </div>
      <ManualAddress idPrefix="ef" kind="ff" />
      <label className="check">
        <input type="checkbox" name="show_address" defaultChecked={p.show_address} />
        <span>Show my full address on my page<small className="pub-note">Note: This address will be shown in public.</small></span>
      </label>

      {state.error && !bioErr && <p className="err" role="alert" ref={errRef as React.RefObject<HTMLParagraphElement>}>{state.error}</p>}
      <div className="ef-save">
        <button className="b" type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
        <a className="b ghost" href={`/dashboard/${p.id}/edit`}>Hours, services &amp; social links</a>
      </div>
    </form>
  );
}

export default function ProfileButtons({
  info,
  isOwner,
  profileUrl,
  qr,
  saved = null,
  tabs,
}: {
  tabs: PTab[];
  info: ProfileInfo;
  isOwner: boolean;
  saved?: boolean | null;
  profileUrl: string;
  qr: string;
}) {
  const [open, setOpen] = useState<"" | "edit" | "share" | "contact">("");
  const [copied, setCopied] = useState(false);
  const close = () => setOpen("");
  useBackClose(!!open, close);
  const tel = info.phone ? info.phone.replace(/[^\d+]/g, "") : "";
  const where = whereText(info, info.show_address);
  const canShare = typeof navigator !== "undefined" && "share" in navigator;
  const [on, pick] = useHashTab(tabs.map((t) => t.key));

  return (
    <>
      {isOwner && <button type="button" className="mp-pen" aria-label="Edit profile" onClick={() => setOpen("edit")}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></svg></button>}
      <nav className={`mp-row${tabs.length > 4 ? " mp-row-many" : ""}`} role="tablist" aria-label="Business page">
        <button type="button" className="mp-r mp-r-edit" onClick={() => setOpen("contact")}>Contact</button>
        <TabIcons tabs={tabs} on={on} pick={pick} />
        {!isOwner && saved !== null && <SaveBiz businessId={info.id} saved={saved} icon />}
        <button type="button" className="mp-r" aria-label="Share profile" onClick={() => { prefetchPic(info.logo_url, info.name); setOpen("share"); }}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12" /><path d="m7 8 5-5 5 5" /><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg>
        </button>
      </nav>

      {open === "edit" && (
        <Sheet title="Edit profile" onClose={close}>
          <PhotoSection p={info} />
          <a className="ef-colors" href={`/dashboard/${info.id}/colors`}>
            <span className="ef-colors-dot" aria-hidden="true" />
            <span><b>Page colors</b><small>Choose the colors of your page</small></span>
            <span aria-hidden="true">›</span>
          </a>
          <EditForm p={info} onDone={close} />
        </Sheet>
      )}

      {open === "share" && (
        <Sheet title="Share profile" onClose={close}>
          <div className="share">
            <p className="sub">Scan this code with a phone camera to open {info.name}&apos;s page.</p>
            <div className="share-qr" dangerouslySetInnerHTML={{ __html: qr }} role="img" aria-label={`QR code for ${info.name}`} />
            <p className="share-name">{info.name}</p>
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
                <button type="button" className="b" onClick={() => shareWithPic({ title: info.name, url: profileUrl, pic: info.logo_url }).catch(() => {})}>
                  Send to someone
                </button>
              )}
              <a className="b ghost" download={`${info.name.replace(/[^\w]+/g, "-")}-qr.svg`} href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qr)}`}>
                Save QR code
              </a>
            </div>
            {isOwner && (
              <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>
                Want customers to leave a review instead? Use your <a href={`/dashboard/${info.id}/qr`} target="_blank">review QR poster</a>.
              </p>
            )}
          </div>
        </Sheet>
      )}

      {open === "contact" && (
        <Sheet title={`Contact ${info.name}`} onClose={close}>
          <div className="cgrid one">
            {tel ? (
              <>
                <a className="cbtn" href={`tel:${tel}`}>
                  <span className="cic" aria-hidden="true">☎</span>
                  <span><b>Call</b><small className="big">{info.phone}</small></span>
                </a>
                <a className="cbtn" href={`sms:${tel}`}>
                  <span className="cic" aria-hidden="true">✉</span>
                  <span><b>Send a text</b><small>{info.phone}</small></span>
                </a>
              </>
            ) : (
              <p className="muted" style={{ margin: 0 }}>{isOwner ? "Add your phone number in Edit profile so customers can call or text you." : "This business hasn't added a phone number yet."}</p>
            )}
            {info.contact_email && (
              <a className="cbtn" href={`mailto:${info.contact_email}?subject=${encodeURIComponent("Question from Goozio")}`}>
                <span className="cic" aria-hidden="true">@</span>
                <span><b>Email</b><small>{info.contact_email}</small></span>
              </a>
            )}
            {where && (
              <a className="cbtn" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(info.show_address && (info.address || info.street) ? where : `${info.name} ${where}`)}`} target="_blank" rel="noopener">
                <span className="cic" aria-hidden="true">📍</span>
                <span><b>Directions</b><small>{where}</small></span>
              </a>
            )}
            {info.website && (
              <a className="cbtn" href={info.website} target="_blank" rel="noopener nofollow">
                <span className="cic" aria-hidden="true">🔗</span>
                <span><b>Website</b><small>{info.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</small></span>
              </a>
            )}
          </div>
        </Sheet>
      )}
    </>
  );
}

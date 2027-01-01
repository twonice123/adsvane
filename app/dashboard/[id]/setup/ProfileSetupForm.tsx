"use client";
import { useActionState, useState } from "react";
import { keepFields } from "@/lib/keepFields";
import { BIO_MAX, bioLen, clipBio, SOCIAL, socialLink, whereText, type Business } from "@/lib/data";
import LocationInput from "@/app/components/LocationInput";
import ManualAddress from "@/app/components/ManualAddress";
import { saveProfileSetup, type FormState } from "../../actions";

export default function ProfileSetupForm({ biz, hasPics }: { biz: Business; hasPics: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfileSetup, {});
  const [bio, setBio] = useState(biz.description || "");
  return (
    <form onSubmit={keepFields(action)}>
      <input type="hidden" name="id" value={biz.id} />
      <div className="fld">
        <label htmlFor="ps-loc">Where do you work? <span className="muted">(optional)</span></label>
        <LocationInput id="ps-loc" defaultValue={whereText(biz, true)} start={biz} />
        <small className="muted">Select a suggestion, or enter your address manually below. Customers can tap your address for directions.</small>
      </div>
      <ManualAddress idPrefix="ps" />
      <label className="check"><input type="checkbox" name="show_address" defaultChecked={biz.show_address} /><span>Show my full address on my page<small className="pub-note">Note: This address will be shown in public.</small></span></label>
      <div className="fld">
        <label htmlFor="ps-phone">Business phone number</label>
        <input id="ps-phone" name="phone" type="tel" autoComplete="tel" defaultValue={biz.phone || ""} placeholder="So customers can call or text you" />
      </div>
      <div className="fld">
        <label htmlFor="ps-about">Tell customers about your business <span className="muted">{bioLen(bio)}/{BIO_MAX}</span></label>
        <textarea id="ps-about" name="description" maxLength={2000} value={bio} onChange={(e) => setBio(clipBio(e.target.value, bio))} placeholder="What you do, what you're known for, who you serve." />
      </div>

      <h2 className="st-h2">Add your social media</h2>
      {SOCIAL.map((s) => (
        <div key={s.key} className="fld">
          <label htmlFor={`ps-${s.key}`}>{s.label} <span className="muted">(optional)</span></label>
          <input id={`ps-${s.key}`} name={`social_${s.key}`} type="text" autoComplete="off" autoCapitalize="none" defaultValue={socialLink(s.key, biz.social?.[s.key]) || ""} placeholder="@yourpage" />
        </div>
      ))}
      <div className="fld">
        <label htmlFor="ps-web">Website <span className="muted">(optional)</span></label>
        <input id="ps-web" name="website" type="text" inputMode="url" autoComplete="url" autoCapitalize="none" defaultValue={biz.website || ""} placeholder="yourbusiness.com" />
      </div>

      {!hasPics && <p className="note" role="status">Add your profile picture above to continue.</p>}
      {state.error && <p className="err" role="alert">{state.error}</p>}
      <div className="st-btns">
        <button className="b" type="submit" disabled={pending || !hasPics}>{pending ? "Saving…" : "Save and continue"}</button>
      </div>
    </form>
  );
}

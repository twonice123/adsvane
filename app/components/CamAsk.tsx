"use client";
import { useEffect, useState } from "react";

// Goozio asks first, in its own words, before the phone's camera prompt shows.
// "ok" once camera and microphone are already allowed, or after the person taps Allow.
// If the phone already blocked them, we skip the question so the "Allow your camera" steps show.
export function useCamAsk() {
  const [state, setState] = useState<"check" | "ask" | "ok">("check");
  useEffect(() => {
    (async () => {
      try {
        const q = (name: string) => navigator.permissions.query({ name: name as PermissionName });
        const [c, m] = await Promise.all([q("camera"), q("microphone")]);
        if ((c.state === "granted" && m.state === "granted") || c.state === "denied" || m.state === "denied") return setState("ok");
        setState("ask");
      } catch {
        setState("ask");
      }
    })();
  }, []);
  return [state, () => setState("ok")] as const;
}

export default function CamAsk({ live, onAllow, onClose }: { live?: boolean; onAllow: () => void; onClose: () => void }) {
  return (
    <div className="camask" role="dialog" aria-modal="true" aria-label="Allow camera and microphone">
      <div className="camask-card">
        <div className="camask-ic" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="30" height="30"><path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><circle cx="12" cy="13" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
          <svg viewBox="0 0 24 24" width="30" height="30"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </div>
        <h2>Allow Goozio to use your camera and microphone?</h2>
        <p>{live ? "So people can see and hear you when you go live." : "So you can take photos and record videos."} Your phone will ask next. Tap Allow there too.</p>
        <button type="button" className="camask-yes" onClick={onAllow}>Allow</button>
        <button type="button" className="camask-no" onClick={onClose}>Not now</button>
      </div>
    </div>
  );
}

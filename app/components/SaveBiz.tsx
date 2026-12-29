"use client";
import { useState, useTransition } from "react";
import { toggleSaveBusiness } from "@/app/join/actions";

// Save a business page to your favorites (shown on your page under Saved places).
export default function SaveBiz({ businessId, saved: start, icon = false }: { businessId: string; saved: boolean; icon?: boolean }) {
  const [saved, setSaved] = useState(start);
  const [pending, go] = useTransition();
  return (
    <button
      type="button"
      className={icon ? `mp-r${saved ? " on" : ""}` : saved ? "pb pb-saved" : "pb"}
      aria-label={icon ? (saved ? "Saved" : "Save page") : undefined}
      aria-pressed={saved}
      disabled={pending}
      onClick={() =>
        go(async () => {
          const next = !saved;
          setSaved(next);
          const r = await toggleSaveBusiness(businessId, next).catch(() => ({ error: "x" }) as { error: string });
          if ("error" in r && r.error) {
            setSaved(!next);
            if (r.error === "login") window.location.assign(`/join?next=${encodeURIComponent(location.pathname)}`);
          }
        })
      }
    >
      {icon ? (
        <svg viewBox="0 0 24 24" width="20" height="20" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4.5L6 21z" /></svg>
      ) : saved ? "Saved" : "Save"}
    </button>
  );
}

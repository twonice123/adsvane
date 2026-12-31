"use client";

import { useEffect, useState } from "react";
import { browserClient } from "@/lib/supabase/client";

// "Was this helpful?" thumbs. The answer is saved so the team can see which articles need work.
export default function Helpful({ slug }: { slug: string }) {
  const key = `gz_help_${slug}`;
  const [v, setV] = useState<"up" | "down" | null>(null);
  useEffect(() => {
    const s = localStorage.getItem(key);
    if (s === "up" || s === "down") setV(s);
  }, [key]);
  const vote = (x: "up" | "down") => {
    if (v) return;
    setV(x);
    localStorage.setItem(key, x);
    browserClient().from("help_feedback").insert({ slug, helpful: x === "up" }).then(() => {}, () => {});
  };
  return (
    <div className="hc-help">
      {v ? (
        <p>{v === "up" ? "Thanks for your feedback." : "Thanks. Tap Need more help? below and our team will help you."}</p>
      ) : (
        <>
          <b>Was this helpful?</b>
          <span>
            <button type="button" aria-label="Yes, helpful" onClick={() => vote("up")}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true"><path d="M7 10v10H4V10zM7 10l4-7c1.6 0 2.6 1.2 2.3 2.8L12.8 9H19a2 2 0 012 2.3l-1.2 6.8A2 2 0 0117.8 20H7" /></svg>
            </button>
            <button type="button" aria-label="No, not helpful" onClick={() => vote("down")}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true" style={{ transform: "rotate(180deg)" }}><path d="M7 10v10H4V10zM7 10l4-7c1.6 0 2.6 1.2 2.3 2.8L12.8 9H19a2 2 0 012 2.3l-1.2 6.8A2 2 0 0117.8 20H7" /></svg>
            </button>
          </span>
        </>
      )}
    </div>
  );
}

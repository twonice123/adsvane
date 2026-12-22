"use client";
import { useEffect, useState } from "react";
import { askSpot } from "@/app/find/SearchBox";

// Settings > Location: the quiet way to turn location on after "Not now" at sign up.
export default function LocationRow() {
  const [st, setSt] = useState<"" | "on" | "off" | "blocked" | "waiting">("");
  useEffect(() => {
    navigator.permissions
      ?.query({ name: "geolocation" as PermissionName })
      .then((s) => setSt(s.state === "granted" ? "on" : s.state === "denied" ? "blocked" : "off"))
      .catch(() => setSt("off"));
  }, []);
  const note =
    st === "blocked"
      ? "Location is blocked for this site. Allow it in your browser or phone settings."
      : "Shows you shops and posts near you, and shows your posts to people nearby.";
  return (
    <button
      type="button"
      className="sp-row"
      style={{ width: "100%", textAlign: "left", background: "none", border: 0, font: "inherit", color: "inherit", cursor: "pointer" }}
      disabled={st === "on" || st === "waiting"}
      onClick={async () => {
        setSt("waiting");
        setSt((await askSpot()) ? "on" : "blocked");
      }}
    >
      <span className="sp-ic">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="10" r="2.6" /></svg>
      </span>
      <span className="sp-txt"><b>Location</b><small>{note}</small></span>
      <span className={`sp-val ${st === "on" ? "on" : ""}`}>{st === "on" ? "On" : st === "waiting" ? "…" : "Turn on"}</span>
    </button>
  );
}

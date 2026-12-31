"use client";
import { useEffect, useState } from "react";
import { readA11y, saveA11y, type A11y } from "@/lib/prefs";
import { Ic, Switch } from "../security/ui";

const SIZES: { v: A11y["size"]; label: string }[] = [
  { v: "", label: "Default" },
  { v: "lg", label: "Large" },
  { v: "xl", label: "Extra large" },
];

export default function A11yForm() {
  const [a, setA] = useState<A11y>({ size: "", bold: false, still: false, contrast: false });
  useEffect(() => setA(readA11y()), []);
  function set(p: Partial<A11y>) {
    const n = { ...a, ...p };
    setA(n);
    saveA11y(n);
  }
  return (
    <>
      <p className="sp-head">Display</p>
      <div className="sp-list">
        <div className="sp-sw-row" style={{ paddingBottom: 10 }}>
          <span className="sp-ic"><Ic n="text" /></span>
          <span className="sp-txt"><b>Text size</b><small>Makes text and buttons larger across the app.</small></span>
        </div>
        <div className="seg" role="radiogroup" aria-label="Text size">
          {SIZES.map((s) => (
            <button key={s.label} type="button" role="radio" aria-checked={a.size === s.v} className={a.size === s.v ? "on" : ""} onClick={() => set({ size: s.v })}>
              {s.label}
            </button>
          ))}
        </div>
        <div className="sp-sw-row">
          <span className="sp-ic"><Ic n="text" /></span>
          <span className="sp-txt"><b>Bold text</b><small>Makes all text thicker and easier to read.</small></span>
          <Switch on={a.bold} label="Bold text" onClick={() => set({ bold: !a.bold })} />
        </div>
        <div className="sp-sw-row">
          <span className="sp-ic"><Ic n="eye" /></span>
          <span className="sp-txt"><b>Increase contrast</b><small>Makes gray text darker against the background.</small></span>
          <Switch on={a.contrast} label="Increase contrast" onClick={() => set({ contrast: !a.contrast })} />
        </div>
      </div>
      <p className="sp-head">Motion</p>
      <div className="sp-list">
        <div className="sp-sw-row">
          <span className="sp-ic"><Ic n="a11y" /></span>
          <span className="sp-txt"><b>Reduce motion</b><small>Turns off animations and sliding effects between screens.</small></span>
          <Switch on={a.still} label="Reduce motion" onClick={() => set({ still: !a.still })} />
        </div>
      </div>
      <p className="muted" style={{ margin: "12px 4px" }}>These settings apply to this device only.</p>
    </>
  );
}

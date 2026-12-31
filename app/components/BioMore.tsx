"use client";
import { useEffect, useRef, useState } from "react";
import { BIO_MAX, bioLen } from "@/lib/data";

// The bio shows in full (bios are up to 150 characters). Only an older, longer bio
// is cut to 2 lines on phones with "more" to open the rest.
export default function BioMore({ text }: { text: string }) {
  if (bioLen(text) <= BIO_MAX) return <p className="mp-bio full">{text}</p>;
  return <LongBio text={text} />;
}

function LongBio({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (el) setLong(el.scrollHeight > el.clientHeight + 2);
  }, [text]);
  return (
    <div className={`mp-biowrap${open ? " open" : ""}`}>
      <p ref={ref} className="mp-bio">{text}</p>
      {long && !open && (
        <button type="button" className="mp-more" onClick={() => setOpen(true)}>more</button>
      )}
    </div>
  );
}

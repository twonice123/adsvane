import Link from "next/link";
import { Fragment } from "react";

// Turns **bold** and [text](/path) in Help Center text into real markup.
export default function Rich({ t }: { t: string }) {
  const parts = t.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return (
    <>
      {parts.map((x, i) => {
        if (x.startsWith("**")) return <b key={i}>{x.slice(2, -2)}</b>;
        const m = x.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (m) return <Link key={i} href={m[2]}>{m[1]}</Link>;
        return <Fragment key={i}>{x}</Fragment>;
      })}
    </>
  );
}

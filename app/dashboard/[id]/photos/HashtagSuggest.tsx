"use client";
import { useEffect, useMemo, useState } from "react";
import { browserClient } from "@/lib/supabase/client";
import { CATEGORY_TAGS, POPULAR_TAGS, tagAtCursor } from "@/lib/hashtags";

type Row = { tag: string; posts: number; recent: number };

// While a hashtag is being typed, list tags other people used on Goozio
// (trending and most used first), then popular tags for this kind of business.
export default function HashtagSuggest({
  text,
  cursor,
  category,
  onPick,
}: {
  text: string;
  cursor: number;
  category?: string | null;
  onPick: (start: number, end: number, tag: string) => void;
}) {
  const at = tagAtCursor(text, cursor);
  const q = at?.q ?? null;
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    if (q === null) return;
    let live = true;
    const t = setTimeout(() => {
      browserClient()
        .rpc("hashtag_suggestions", { q, lim: 10 })
        .then(({ data }: { data: Row[] | null }) => live && setRows(data || []));
    }, 150);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);

  const list = useMemo(() => {
    if (q === null) return [];
    const used = new Set<string>();
    const out: { tag: string; note: string }[] = [];
    const push = (tag: string, note: string) => {
      if (used.has(tag) || !tag.startsWith(q) || out.length >= 8) return;
      used.add(tag);
      out.push({ tag, note });
    };
    for (const r of rows) {
      const n = Number(r.posts);
      push(r.tag, `${Number(r.recent) > 0 ? "Trending · " : ""}${n} ${n === 1 ? "post" : "posts"}`);
    }
    for (const t of (category && CATEGORY_TAGS[category]) || []) push(t, "Popular");
    for (const t of POPULAR_TAGS) push(t, "Popular");
    return out;
  }, [rows, q, category]);

  if (!at || list.length === 0) return null;
  return (
    <ul className="npw-tags" role="listbox" aria-label="Hashtag suggestions">
      {list.map((s) => (
        <li key={s.tag}>
          <button
            type="button"
            role="option"
            aria-selected="false"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onPick(at.start, cursor, s.tag)}
          >
            <span className="npw-tag-ic" aria-hidden="true">#</span>
            <span className="npw-tag-lbl"><b>#{s.tag}</b><small>{s.note}</small></span>
          </button>
        </li>
      ))}
    </ul>
  );
}

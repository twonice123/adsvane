import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { managed } from "@/lib/access";
import { loadHighlights } from "@/lib/highlights";
import type { Business } from "@/lib/data";
import { whereText } from "@/lib/data";
import { cleanTheme } from "@/lib/theme";
import ColorsEditor from "./ColorsEditor";

export const metadata = { title: "Page colors", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Colors({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const user = await getMe(supabase);
  const biz = (await managed<Business>(supabase, id, user?.id, "full")) as Business | null;
  if (!biz) notFound();
  const hls = (await loadHighlights(supabase, biz.id)).slice(0, 4).map((h) => ({
    title: h.title,
    cover: h.cover_url || h.items[0]?.poster_url || (h.items[0] && !h.items[0].is_video ? h.items[0].url : null) || null,
  }));
  const site = biz.website?.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "") || "";
  return (
    <div className="wrap narrow pc">
      <ColorsEditor
        id={biz.id}
        back={`/dashboard/${biz.id}`}
        initial={cleanTheme(biz.theme)}
        biz={{ name: biz.name, category: biz.category, bio: biz.description || "", logo: biz.logo_url, chip: site || whereText(biz, false) || "", highlights: hls }}
      />
    </div>
  );
}

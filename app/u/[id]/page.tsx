import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { memberName, memberPosts, memberProfile } from "@/lib/member";
import Gallery from "@/app/components/Gallery";
import MemberTop from "@/app/components/MemberTop";
import { TAB_ICONS } from "@/app/components/tabIcons";
import { getMe } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { title: "Not found" };
  const supabase = await createClient();
  const [name, prof] = await Promise.all([memberName(supabase, id), memberProfile(supabase, id)]);
  return {
    title: name,
    robots: { index: false },
    openGraph: { title: name, ...(prof.avatar_url ? { images: [prof.avatar_url] } : {}) },
  };
}

// Someone's public personal page: picture, name, bio and the photos they reposted.
export default async function Member({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const user = await getMe(supabase);
  if (user?.id !== id) {
    const { data: paused } = await supabase.rpc("is_paused", { p_user: id });
    if (paused) notFound();
  }
  const [name, prof, posts] = await Promise.all([memberName(supabase, id), memberProfile(supabase, id), memberPosts(supabase, id, "reposts", user?.id || null)]);
  return (
    <div className="wrap dwrap">
      <div className="dhead">
        <MemberTop
          m={{ id, name, ...prof }}
          isOwner={user?.id === id}
          stats={[{ n: posts.length, label: posts.length === 1 ? "repost" : "reposts", href: "#reposts" }]}
        />
        <nav className="tabs me-tabs2" aria-label="Photos" id="reposts">
          <a className="on" aria-current="page">{TAB_ICONS.reposts}<span>Reposts</span></a>
        </nav>
      </div>
      <Gallery photos={posts} loginNext={`/u/${id}`} empty={<p className="muted me-empty">{name} hasn&apos;t reposted anything yet.</p>} />
    </div>
  );
}

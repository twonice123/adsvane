import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { memberName, memberPosts, memberProfile } from "@/lib/member";
import Gallery from "@/app/components/Gallery";
import MemberTop from "@/app/components/MemberTop";
import Empty from "@/app/components/MemberEmpty";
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
  const count = (t: string, col: string) => supabase.from(t).select(col, { count: "exact", head: true }).eq("user_id", id).then((r) => r.count || 0);
  const [name, prof, posts, nReposts, nLikes, nComments] = await Promise.all([
    memberName(supabase, id),
    memberProfile(supabase, id),
    memberPosts(supabase, id, "reposts", user?.id || null),
    count("photo_reposts", "photo_id"),
    count("photo_likes", "photo_id"),
    count("photo_comments", "id"),
  ]);
  return (
    <div className="wrap dwrap">
      <div className="dhead">
        <MemberTop
          m={{ id, name, ...prof }}
          isOwner={user?.id === id}
          reposts={nReposts}
          stats={[
            { n: nReposts, label: nReposts === 1 ? "Repost" : "Reposts", href: "#reposts" },
            { n: nLikes, label: nLikes === 1 ? "Like" : "Likes", href: "#reposts" },
            { n: nComments, label: nComments === 1 ? "Comment" : "Comments", href: "#reposts" },
          ]}
        />
        <nav className="mp-tabs" aria-label="Photos" id="reposts">
          <a className="on" aria-current="page">{TAB_ICONS.reposts}<span>Reposts</span></a>
        </nav>
      </div>
      <Gallery photos={posts} loginNext={`/u/${id}`} empty={<Empty icon={TAB_ICONS.reposts} title="No reposts yet" text={`${name} hasn't reposted anything yet.`} />} />
    </div>
  );
}

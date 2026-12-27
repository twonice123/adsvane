import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { memberName, memberProfile, personalPage, personalPosts, postStats } from "@/lib/member";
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

// Someone's public personal page: picture, name, bio and what they posted.
export default async function Member({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const user = await getMe(supabase);
  if (user?.id !== id) {
    const { data: paused } = await supabase.rpc("is_paused", { p_user: id });
    if (paused) notFound();
  }
  const page = await personalPage(supabase, id);
  const [name, prof, all] = await Promise.all([memberName(supabase, id), memberProfile(supabase, id), personalPosts(supabase, page, user?.id || null)]);
  const posts = all.filter((p) => !p.hidden);
  const st = postStats(posts);
  return (
    <div className="wrap dwrap">
      <div className="dhead">
        <MemberTop
          m={{ id, name, ...prof }}
          isOwner={user?.id === id}
          stats={[
            { n: st.posts, label: st.posts === 1 ? "Post" : "Posts", href: "#posts" },
            { n: st.likes, label: st.likes === 1 ? "Like" : "Likes", href: "#posts" },
            { n: st.reactions, label: st.reactions === 1 ? "Reaction" : "Reactions", href: "#posts" },
          ]}
        />
        <nav className="mp-tabs" aria-label="Posts" id="posts">
          <a className="on" aria-current="page">{TAB_ICONS.photos}<span>Posts</span></a>
        </nav>
      </div>
      <Gallery photos={posts} loginNext={`/u/${id}`} owner={user?.id === id} empty={<Empty icon={TAB_ICONS.photos} title="No posts yet" text={`${name} hasn't posted anything yet.`} />} />
    </div>
  );
}

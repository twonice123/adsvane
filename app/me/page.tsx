import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { memberName, memberPosts, memberProfile, personalPage, personalPosts, postStats, type Tab } from "@/lib/member";
import Gallery from "@/app/components/Gallery";
import { getMe } from "@/lib/auth";
import { Logo } from "@/app/components/Logo";
import MemberTop from "@/app/components/MemberTop";
import Empty from "@/app/components/MemberEmpty";
import { exploreFeed } from "@/lib/explore-feed";
import { TAB_ICONS, LikeHeart } from "@/app/components/tabIcons";
import { whereText } from "@/lib/data";

export const metadata = { title: "My page", robots: { index: false } };
export const dynamic = "force-dynamic";

type Key = Tab | "places" | "drafts" | "posts";
const TABS: { key: Key; label: string; empty: string }[] = [
  { key: "posts", label: "Posts", empty: "Tap + to share your first photo or video." },
  { key: "likes", label: "Likes", empty: "Photos you like show here." },
  { key: "drafts", label: "Drafts", empty: "Drafts are kept on this phone. Tap + then Drafts to finish one. Only you can see them." },
];
// Saved photos, saved places and reposts open from the ☰ menu (not shown as tabs).
const HIDDEN: { key: Key; label: string; empty: string }[] = [
  { key: "reposts", label: "Reposts", empty: "Photos you repost show here." },
  { key: "saved", label: "Saved", empty: "Tap the bookmark on any photo to save it here. Only you can see your saved photos." },
  { key: "places", label: "Saved places", empty: "" },
];

type Place = { id: string; name: string; slug: string; category: string; city: string; state: string; logo_url: string | null; logo_focus: string | null };

// A personal account's own page: their posts, the likes they gave and drafts,
// without address, phone number or Contact (those come with a business account).
export default async function Me({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const sp = await searchParams;
  const tab: Key = sp.tab === "saved" || sp.tab === "likes" || sp.tab === "places" || sp.tab === "drafts" || sp.tab === "reposts" ? sp.tab : "posts";
  const own = tab === "posts";
  const places = tab === "places";
  const drafts = tab === "drafts";
  const supabase = await createClient();
  const user = await getMe(supabase);
  if (!user) redirect("/login?who=member&next=/me");
  const page = await personalPage(supabase, user.id);
  const [name, prof, mine, other, saves] = await Promise.all([
    memberName(supabase, user.id),
    memberProfile(supabase, user.id),
    personalPosts(supabase, page, user.id),
    places || drafts || own ? Promise.resolve([]) : memberPosts(supabase, user.id, tab as Tab, user.id),
    places ? supabase.from("business_saves").select("business_id, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(200) : Promise.resolve({ data: [] }),
  ]);
  const posts = own ? mine.filter((p) => !p.hidden) : other;
  const st = postStats(mine);
  const order = ((saves.data as { business_id: string }[]) || []).map((r) => r.business_id);
  const { data: bizRows } = order.length
    ? await supabase.from("businesses").select("id, name, slug, category, city, state, address, logo_url, logo_focus").in("id", order)
    : { data: [] };
  const saved = ((bizRows as Place[]) || []).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  // Nothing reposted or liked yet: fill the page with real posts to discover (as in Explore).
  const suggested = (own || tab === "likes") && !posts.length ? (await exploreFeed()).filter((p) => !p.onlyMe).slice(0, 12) : [];
  const t = [...TABS, ...HIDDEN].find((x) => x.key === tab)!;
  const hidden = HIDDEN.some((x) => x.key === tab);

  return (
    <div className="wrap dwrap">
      <div className="dhead">
        <MemberTop
          m={{ id: user.id, name, ...prof }}
          isOwner
          stats={[
            { n: st.posts, label: st.posts === 1 ? "Post" : "Posts", href: "/me" },
            { n: st.likes, label: st.likes === 1 ? "Like" : "Likes", href: "/me" },
            { n: st.reactions, label: st.reactions === 1 ? "Reaction" : "Reactions", href: "/me" },
          ]}
        />
        <nav className="mp-tabs" aria-label="My page">
          {TABS.map((x) => (
            <Link key={x.key} href={`/me?tab=${x.key}`} className={x.key === tab ? "on" : ""} aria-current={x.key === tab ? "page" : undefined}>
              {x.key === "likes" ? <LikeHeart /> : TAB_ICONS[x.key === "posts" ? "photos" : x.key]}
              {x.key === "likes" ? <span className="sr-only">{x.label}</span> : <span>{x.label}</span>}
            </Link>
          ))}
        </nav>
      </div>
      {hidden && <h2 className="me-sub">{t.label}</h2>}
      {drafts ? (
        <Empty icon={TAB_ICONS.drafts} title="No drafts yet" text={t.empty} />
      ) : places ? (
        saved.length ? (
          <ul className="me-places">
            {saved.map((b) => (
              <li key={b.id}>
                <Link href={`/b/${b.slug}`}>
                  <Logo name={b.name} url={b.logo_url} focus={b.logo_focus} />
                  <span><b>{b.name}</b><small>{[b.category, whereText(b, false)].filter(Boolean).join(" · ")}</small></span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted me-empty">Tap Save on any business page to keep it here. <Link href="/find">Find local pros</Link></p>
        )
      ) : (
        suggested.length ? (
          <>
            <p className="mp-hint">{t.empty}</p>
            <h2 className="mp-sug">Suggested for you</h2>
            <Gallery photos={suggested} loginNext={`/me?tab=${tab}`} empty={null} />
          </>
        ) : (
          <Gallery
            photos={posts}
            owner={own}
            loginNext={`/me?tab=${tab}`}
            empty={
              tab === "saved" || tab === "reposts" ? <p className="muted me-empty">{t.empty}</p> : (
                <Empty icon={TAB_ICONS[tab === "likes" ? "likes" : "photos"]} title={tab === "likes" ? "No likes yet" : "No posts yet"} text={t.empty} cta={{ href: "/explore", label: "Explore posts" }} />
              )
            }
          />
        )
      )}
    </div>
  );
}

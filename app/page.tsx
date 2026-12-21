import Link from "next/link";
import { Logo } from "@/app/components/Logo";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import SignInScreen from "./components/SignInScreen";
import { letterIcon, newTypeColor } from "./components/catTiles";
import { newBusinessTypes } from "@/lib/queries";

export const dynamic = "force-dynamic";

// Round icon buttons, like a classifieds home screen. Add more as new features come.
const TI = (d: string) => <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: d }} />;
const TILES: { label: string; href: string; color: string; icon: React.ReactNode }[] = [
  { label: "Find services", href: "/find", color: "#4c3a99", icon: TI('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/>') },
  { label: "Hair & braids", href: "/find?q=braids%20near%20me", color: "#d10869", icon: TI('<path d="M7 21c0-6 2-9 2-13a3 3 0 0 1 6 0c0 4 2 7 2 13"/><path d="M10 12h4M10 16h4"/>') },
  { label: "Barbers", href: "/find?q=barber%20near%20me", color: "#3897f0", icon: TI('<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 7.5 20 18M8.5 16.5 20 6"/>') },
  { label: "Nails & beauty", href: "/find?q=nails%20near%20me", color: "#fd8d32", icon: TI('<path d="M12 3c3 4 4 7 4 10a4 4 0 0 1-8 0c0-3 1-6 4-10z"/><path d="M10 14h4"/>') },
  { label: "Restaurants", href: "/find?q=restaurants%20near%20me", color: "#70c050", icon: TI('<path d="M7 3v8a2 2 0 0 0 2 2v8M7 3v5M11 3v5M17 3c-2 2-2 6 0 8v10"/>') },
  { label: "Moving", href: "/find?q=movers%20near%20me", color: "#0f9d9a", icon: TI('<path d="M2 7h11v9H2zM13 10h4l4 3v3h-8z"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>') },
  { label: "Cleaning", href: "/find?q=cleaning%20near%20me", color: "#26a7de", icon: TI('<path d="M14 3v6M10 9h8l1 12H9z"/><path d="M4 14l2 1M4 18h2M5 10l1.5 1"/>') },
  { label: "Auto repair", href: "/find?q=auto%20repair%20near%20me", color: "#e8a317", icon: TI('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-2.5z"/>') },
  { label: "Tree services", href: "/find?q=tree%20service%20near%20me", color: "#2e8b57", icon: TI('<path d="M12 3 6 11h3l-4 6h14l-4-6h3z"/><path d="M12 17v4"/>') },
  { label: "Medical", href: "/find?q=medical%20near%20me", color: "#e53935", icon: TI('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>') },
  { label: "Electricians", href: "/find?q=electrician%20near%20me", color: "#f4b400", icon: TI('<path d="M13 2 5 14h6l-1 8 8-12h-6z"/>') },
  { label: "Marketing", href: "/find?q=marketing%20near%20me", color: "#8e44ad", icon: TI('<path d="M4 19V9M10 19V5M16 19v-7M3 19h18"/>') },
  { label: "Plumbing", href: "/find?q=plumber%20near%20me", color: "#1e88e5", icon: TI('<path d="M4 6h8v5h6v4h-4v-2H8V9H4z"/><path d="M18 18c0 1.5-1 2.5-2 2.5s-2-1-2-2.5 2-3.5 2-3.5 2 2 2 3.5z"/>') },
  { label: "Lawn care", href: "/find?q=lawn%20care%20near%20me", color: "#43a047", icon: TI('<path d="M3 20h18"/><path d="M6 20c0-4-2-6-2-9M10 20c0-5 1-8 2-11M14 20c0-5-1-8-2-11M18 20c0-4 2-6 2-9"/>') },
  { label: "Photography", href: "/find?q=photographer%20near%20me", color: "#5c6bc0", icon: TI('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>') },
];

export default async function Landing({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const me = await getMe(supabase);
  // You need an account before you can use Goozio: logged-out visitors see the sign-in screen.
  if (!me) return <SignInScreen deleted={!!sp.deleted} />;
  // Logged in: one button back to their own page (their business, or their customer page).
  let mine = "/me";
  let pic: { name: string; url: string | null; focus: string | null } | null = null;
  {
    const { data } = await supabase.from("businesses").select("id, name, logo_url, logo_focus").eq("owner_id", me.id).order("created_at").limit(1).maybeSingle();
    if (data) {
      mine = `/dashboard/${data.id}`;
      pic = { name: data.name, url: data.logo_url, focus: data.logo_focus };
    }
  }

  const extra = await newBusinessTypes(supabase);

  // The home screen is only the logo, Log in / Create account, and the round icons.
  return (
    <div className="home">
      <header className="home-top">
        <Link href="/" className="logo">Goo<span>zio</span></Link>
        <nav className="home-acc">
          <Link href={mine} className={`home-btn solid${pic ? " has-pic" : ""}`}>
            {pic && <Logo name={pic.name} url={pic.url} size="sm" focus={pic.focus} />}
            My account
          </Link>
        </nav>
      </header>
      <nav className="lp-tiles home-tiles" aria-label="Goozio">
        {TILES.map((t) => (
          <Link key={t.label} href={t.href} className="lp-tile">
            <span className="lp-tile-ic" style={{ background: t.color }}>{t.icon}</span>
            <span className="lp-tile-t">{t.label}</span>
          </Link>
        ))}
        {/* New kinds of business people added themselves, each with its own icon. */}
        {extra.map((c) => (
          <Link key={c} href={`/find?q=${encodeURIComponent(`${c} near me`)}`} className="lp-tile">
            <span className="lp-tile-ic" style={{ background: newTypeColor(c) }}>{letterIcon(c)}</span>
            <span className="lp-tile-t">{c}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Round icon buttons, like a classifieds home screen. Add more as new features come.
const TI = (d: string) => <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: d }} />;
const TILES: { label: string; href: string; color: string; icon: React.ReactNode }[] = [
  { label: "Advertise", href: "/signup", color: "#e0245e", icon: TI('<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/>') },
  { label: "Find services", href: "/find", color: "#4c3a99", icon: TI('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/>') },
  { label: "Hair & braids", href: "/find?q=braids%20near%20me", color: "#d10869", icon: TI('<path d="M7 21c0-6 2-9 2-13a3 3 0 0 1 6 0c0 4 2 7 2 13"/><path d="M10 12h4M10 16h4"/>') },
  { label: "Barbers", href: "/find?q=barber%20near%20me", color: "#3897f0", icon: TI('<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 7.5 20 18M8.5 16.5 20 6"/>') },
  { label: "Nails & beauty", href: "/find?q=nails%20near%20me", color: "#fd8d32", icon: TI('<path d="M12 3c3 4 4 7 4 10a4 4 0 0 1-8 0c0-3 1-6 4-10z"/><path d="M10 14h4"/>') },
  { label: "Restaurants", href: "/find?q=restaurants%20near%20me", color: "#70c050", icon: TI('<path d="M7 3v8a2 2 0 0 0 2 2v8M7 3v5M11 3v5M17 3c-2 2-2 6 0 8v10"/>') },
  { label: "Moving", href: "/find?q=movers%20near%20me", color: "#0f9d9a", icon: TI('<path d="M2 7h11v9H2zM13 10h4l4 3v3h-8z"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>') },
  { label: "Cleaning", href: "/find?q=cleaning%20near%20me", color: "#26a7de", icon: TI('<path d="M14 3v6M10 9h8l1 12H9z"/><path d="M4 14l2 1M4 18h2M5 10l1.5 1"/>') },
  { label: "Auto repair", href: "/find?q=auto%20repair%20near%20me", color: "#e8a317", icon: TI('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-2.5z"/>') },
];

export default async function Landing({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const me = await getMe(supabase);
  // Logged in: one button back to their own page (their business, or their customer page).
  let mine = "/me";
  if (me) {
    const { data } = await supabase.from("businesses").select("id").eq("owner_id", me.id).order("created_at").limit(1).maybeSingle();
    if (data) mine = `/dashboard/${data.id}`;
  }

  // The home screen is only the logo, Log in / Create account, and the round icons.
  return (
    <div className="home">
      <header className="home-top">
        <Link href="/" className="logo">Ads<span>Vane</span></Link>
        <nav className="home-acc">
          {me ? (
            <Link href={mine} className="home-btn solid">My account</Link>
          ) : (
            <>
              <Link href="/login" className="home-btn">Log in</Link>
              <Link href="/join" className="home-btn solid">Create account</Link>
            </>
          )}
        </nav>
      </header>
      {sp.deleted && <p className="ok" role="status">Your account was deleted. Thanks for being part of AdsVane.</p>}
      <nav className="lp-tiles home-tiles" aria-label="AdsVane">
        {TILES.map((t) => (
          <Link key={t.label} href={t.href} className="lp-tile">
            <span className="lp-tile-ic" style={{ background: t.color }}>{t.icon}</span>
            <span className="lp-tile-t">{t.label}</span>
            {t.label === "Advertise" && <small>Show your business to clients</small>}
          </Link>
        ))}
      </nav>
    </div>
  );
}

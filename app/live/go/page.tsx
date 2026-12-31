import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { memberName, memberProfile } from "@/lib/member";
import { LIVE_ON } from "@/lib/flags";
import GoLive from "../GoLive";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Go live" };

// Go live from the phone camera. Business accounts go live as their business, personal accounts as themselves.
export default async function GoLivePage({ searchParams }: { searchParams: Promise<{ resume?: string }> }) {
  const resume = (await searchParams).resume;
  const back2 = resume && /^[0-9a-f-]{36}$/i.test(resume) ? resume : null;
  if (!LIVE_ON) notFound();
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect(`/login?next=${encodeURIComponent(back2 ? `/live/go?resume=${back2}` : "/live/go")}`);
  // Came back after the phone closed the page (low memory, a reload): carry on with the live
  // that is still on instead of starting a new one.
  let resumeId = back2;
  if (!resumeId) {
    const since = new Date(Date.now() - 5 * 60_000).toISOString();
    const { data: open } = await supabase.from("lives").select("id").eq("host_id", me.id).eq("status", "live").gt("host_seen_at", since).order("created_at", { ascending: false }).limit(1).maybeSingle();
    resumeId = (open as { id: string } | null)?.id || null;
  }
  const { data: biz } = await supabase.from("businesses").select("id, name, logo_url").eq("owner_id", me.id).order("created_at").limit(1).maybeSingle();
  if (biz) return <GoLive me={me.id} name={biz.name} pic={biz.logo_url} businessId={biz.id} back={`/dashboard/${biz.id}`} resume={resumeId} />;
  const [name, prof] = await Promise.all([memberName(supabase, me.id), memberProfile(supabase, me.id)]);
  return <GoLive me={me.id} name={name} pic={prof.avatar_url} businessId={null} back="/me" resume={resumeId} />;
}

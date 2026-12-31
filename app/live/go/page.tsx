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
  const { data: biz } = await supabase.from("businesses").select("id, name, logo_url").eq("owner_id", me.id).order("created_at").limit(1).maybeSingle();
  if (biz) return <GoLive me={me.id} name={biz.name} pic={biz.logo_url} businessId={biz.id} back={`/dashboard/${biz.id}`} resume={back2} />;
  const [name, prof] = await Promise.all([memberName(supabase, me.id), memberProfile(supabase, me.id)]);
  return <GoLive me={me.id} name={name} pic={prof.avatar_url} businessId={null} back="/me" resume={back2} />;
}

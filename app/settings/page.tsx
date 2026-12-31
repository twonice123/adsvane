import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { langName } from "@/lib/languages";
import SettingsMenu from "./Menu";

export const metadata = { title: "Settings and privacy", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Settings() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings");
  const jar = await cookies();
  const [{ count: biz }, { data: s }] = await Promise.all([
    supabase.from("businesses").select("id", { count: "exact", head: true }).eq("owner_id", me.id).eq("personal", false),
    supabase.from("security_settings").select("phone").eq("user_id", me.id).maybeSingle(),
  ]);
  const ds = jar.get("gz_ds")?.value === "1";
  return <SettingsMenu biz={!!biz} email={me.email || ""} phone={s?.phone || ""} lang={langName(jar.get("gz_lang")?.value)} ds={ds} />;
}

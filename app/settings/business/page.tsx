import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { CATEGORIES } from "@/lib/data";
import { Top } from "../security/ui";
import EditRow from "../EditRow";

export const metadata = { title: "Business details", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function BusinessDetails() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings%2Fbusiness");
  const { data: b } = await supabase
    .from("businesses")
    .select("id,name,category,phone,contact_email,website,address,city,state,country")
    .eq("owner_id", me.id)
    .eq("personal", false)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (!b) redirect("/settings/account");
  const addr = (b.address as string | null) || [b.city, b.state, b.country].filter(Boolean).join(", ");
  const web = ((b.website as string | null) || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
  return (
    <div className="wrap narrow dwrap">
      <Top title="Business details" back="/settings/account" />
      <div className="sp-list" style={{ marginTop: 14 }}>
        <EditRow kind="name" label="Business name" value={b.name || ""} bizId={b.id} />
        <EditRow kind="category" label="Service type" value={b.category || ""} bizId={b.id} options={CATEGORIES} />
        <EditRow kind="phone" label="Business phone" value={b.phone || ""} bizId={b.id} hint="Include your country code, starting with +." />
        <EditRow kind="contact_email" label="Business email" value={b.contact_email || ""} bizId={b.id} />
        <EditRow kind="website" label="Website" value={web} bizId={b.id} />
        <Link className="sp-row ed-row" href={`/dashboard/${b.id}/edit#address`}>
          <span className="sp-txt"><b>Business address</b></span>
          <span className={`ed-val ${addr ? "" : "empty"}`}>{addr || "Add"}</span>
          <span className="sp-chev" aria-hidden="true">›</span>
        </Link>
      </div>
      <p className="sp-foot">Business details are shown on your public profile so customers can find and contact you.</p>
      <div style={{ height: 40 }} />
    </div>
  );
}

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { loadDevices } from "@/lib/security";
import { Top } from "../ui";
import DeviceList from "./DeviceList";

export const metadata = { title: "Your devices", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Devices() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings%2Fsecurity%2Fdevices");
  const devices = await loadDevices(supabase);
  return (
    <div className="wrap narrow dwrap">
      <Top title="Your devices" intro="Everywhere you're logged in to Goozio. If you see a device you don't know, remove it and change your password." />
      <DeviceList devices={devices} />
      <div style={{ height: 40 }} />
    </div>
  );
}

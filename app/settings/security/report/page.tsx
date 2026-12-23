import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { Top } from "../ui";
import ReportPage from "./ReportPage";

export const metadata = { title: "Report a problem", robots: { index: false } };

// Settings > Security and privacy > Report a problem: copyright, trademark or other
// problems with a post or clip, found by its shared link.
export default async function Report() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings%2Fsecurity%2Freport");
  return (
    <div className="wrap narrow dwrap">
      <Top title="Report a problem" back="/settings/security" />
      <ReportPage />
    </div>
  );
}

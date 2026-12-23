"use client";
import { useRouter } from "next/navigation";
import ReportSheet from "@/app/components/ReportSheet";

export default function ReportPage() {
  const router = useRouter();
  return <ReportSheet page what="post" loginNext="/settings/security/report" onClose={() => router.push("/settings/security")} />;
}

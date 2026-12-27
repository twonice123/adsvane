import QRCode from "qrcode";
import { siteUrl } from "@/lib/data";
import MemberCard, { type MemberInfo, type Stat } from "./MemberButtons";

// The top of a personal account's page (centered, like popular social apps).
export default async function MemberTop({ m, isOwner, stats, reposts = 0 }: { m: MemberInfo; isOwner: boolean; stats: Stat[]; reposts?: number }) {
  const profileUrl = `${siteUrl()}/u/${m.id}`;
  const qr = await QRCode.toString(profileUrl, { type: "svg", margin: 1, color: { dark: "#0d0b12", light: "#ffffff" } });
  const steps = isOwner
    ? [
        { done: !!m.avatar_url, label: "Add a profile picture", action: "edit" },
        { done: !!m.bio, label: "Write a short bio", action: "edit" },
        { done: reposts > 0, label: "Repost a photo you love", action: "/explore" },
      ]
    : undefined;
  return <MemberCard m={m} isOwner={isOwner} profileUrl={profileUrl} qr={qr} stats={stats} steps={steps} />;
}

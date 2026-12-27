import QRCode from "qrcode";
import { siteUrl } from "@/lib/data";
import MemberCard, { type MemberInfo, type Stat } from "./MemberButtons";

// The top of a personal account's page (centered, like popular social apps).
// Every account gets the same clean layout, filled in or not.
export default async function MemberTop({ m, isOwner, stats }: { m: MemberInfo; isOwner: boolean; stats: Stat[] ; reposts?: number }) {
  const profileUrl = `${siteUrl()}/u/${m.id}`;
  const qr = await QRCode.toString(profileUrl, { type: "svg", margin: 1, color: { dark: "#0d0b12", light: "#ffffff" } });
  return <MemberCard m={m} isOwner={isOwner} profileUrl={profileUrl} qr={qr} stats={stats} />;
}

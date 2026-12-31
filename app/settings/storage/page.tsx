import { Top } from "../security/ui";
import Space from "./Space";

export const metadata = { title: "Free up space", robots: { index: false } };

export default function StoragePage() {
  return (
    <div className="wrap narrow dwrap">
      <Top title="Free up space" back="/settings" />
      <Space />
      <div style={{ height: 40 }} />
    </div>
  );
}

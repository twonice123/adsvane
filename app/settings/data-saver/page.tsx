import { Top } from "../security/ui";
import SaverSwitch from "./SaverSwitch";

export const metadata = { title: "Data saver", robots: { index: false } };

export default function DataSaverPage() {
  return (
    <div className="wrap narrow dwrap">
      <Top title="Data saver" back="/settings" />
      <div className="sp-list" style={{ marginTop: 14 }}>
        <SaverSwitch />
      </div>
      <p className="muted" style={{ margin: "12px 4px" }}>Applies to this device only. Turn it off on Wi-Fi for the smoothest video playback.</p>
      <div style={{ height: 40 }} />
    </div>
  );
}

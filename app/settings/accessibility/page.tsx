import { Top } from "../security/ui";
import A11yForm from "./A11yForm";

export const metadata = { title: "Accessibility", robots: { index: false } };

export default function AccessibilityPage() {
  return (
    <div className="wrap narrow dwrap">
      <Top title="Accessibility" back="/settings" intro="Adjust how Goozio looks and moves on this device." />
      <A11yForm />
      <div style={{ height: 40 }} />
    </div>
  );
}

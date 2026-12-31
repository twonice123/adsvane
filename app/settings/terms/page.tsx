import { Row, Top } from "../security/ui";

export const metadata = { title: "Terms and policies", robots: { index: false } };

export default function TermsAndPolicies() {
  return (
    <div className="wrap narrow dwrap">
      <Top title="Terms and policies" back="/settings" />
      <div className="sp-list" style={{ marginTop: 14 }}>
        <Row href="/terms" icon="info" title="Terms of Service" />
        <Row href="/privacy" icon="lock" title="Privacy Policy" />
        <Row href="/guidelines" icon="people" title="Community Guidelines" />
        <Row href="/live-policy" icon="eye" title="Live Policy" note="Rules for live video, coming soon" />
        <Row href="/copyright" icon="flag" title="Copyright Policy" />
        <Row href="/data-deletion" icon="trash" title="Data deletion instructions" />
      </div>
      <div style={{ height: 40 }} />
    </div>
  );
}

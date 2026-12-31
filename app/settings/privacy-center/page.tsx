import { Ic, Row, Top } from "../security/ui";

export const metadata = { title: "Privacy center", robots: { index: false } };

const TOPICS: { icon: string; title: string; text: string }[] = [
  { icon: "people", title: "Information we collect", text: "Your account details (name, email address and, if you add it, phone number), the photos, videos and text you post, and activity such as likes, saves and the services you browse." },
  { icon: "contacts", title: "Location and contacts", text: "Your precise location is used only if you allow it, to show nearby businesses and to show your posts to people nearby. Contacts are added only when you choose them, and are stored as secure codes, not names or readable numbers." },
  { icon: "computer", title: "Devices and sign-ins", text: "We record the devices and approximate locations you sign in from to protect your account and alert you to new sign-ins." },
  { icon: "eye", title: "How we use information", text: "To run Goozio, personalize what you see in Explore and Clips, keep accounts secure, and respond to reports and support requests. We do not sell your personal information." },
];

export default function PrivacyCenter() {
  return (
    <div className="wrap narrow dwrap">
      <Top title="Privacy center" back="/settings" />
      <div className="sp-hero">
        <span className="sp-big"><Ic n="lock" /></span>
        <b>Your privacy on Goozio</b>
        <p>Learn what information Goozio uses and choose how it&apos;s used.</p>
      </div>
      <p className="sp-head">How Goozio uses your information</p>
      <div className="sp-list">
        {TOPICS.map((t) => (
          <div key={t.title} className="sp-sw-row">
            <span className="sp-ic"><Ic n={t.icon} /></span>
            <span className="sp-txt"><b>{t.title}</b><small>{t.text}</small></span>
          </div>
        ))}
      </div>
      <p className="sp-head">Your privacy controls</p>
      <div className="sp-list">
        <Row href="/settings/security" icon="shield" title="Security and privacy" note="Devices, two-step verification, who can see your content" />
        <Row href="/settings/contacts" icon="contacts" title="Contacts and location" note="Account suggestions, synced contacts, location" />
        <Row href="/settings/account/data" icon="save" title="Download your data" note="Get a copy of your information" />
        <Row href="/settings/account/delete" icon="warn" title="Deactivate or delete account" />
      </div>
      <p className="sp-head">Learn more</p>
      <div className="sp-list">
        <Row href="/privacy" icon="info" title="Privacy Policy" />
        <Row href="/help/privacy-basics" icon="help" title="Privacy help" />
        <Row href="/support" icon="mail" title="Contact us about privacy" />
      </div>
      <div style={{ height: 40 }} />
    </div>
  );
}

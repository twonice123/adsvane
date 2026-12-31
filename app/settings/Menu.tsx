import { Ic, Row } from "./security/ui";

// Settings and privacy: the main list of rows.
export default function SettingsMenu({ biz, email, phone, lang, ds }: { biz: boolean; email: string; phone: string; lang: string; ds: boolean }) {
  return (
    <div className="wrap narrow dwrap">
      <h1 style={{ marginBottom: 4 }}>Settings and privacy</h1>
      <p className="sp-head">Account</p>
      <div className="sp-list">
        <Row href="/settings/account" icon="app" title="Account" note={biz ? "Business details, personal details, password" : "Personal details, password, account type"} value={biz ? "Business" : "Personal"} />
        {biz ? (
          <Row href="/settings/business" icon="app" title="Business details" />
        ) : (
          <Row href="/settings/profile" icon="mail" title="Personal details" note={phone ? `${email} · ${phone}` : email} />
        )}
        <Row href="/settings/security" icon="shield" title="Security and privacy" />
        <Row href="/settings/connected" icon="share" title="Connected accounts" />
      </div>
      <p className="sp-head">Content and display</p>
      <div className="sp-list">
        <Row href="/settings/language" icon="globe" title="Language" value={lang} keep />
        <Row href="/settings/accessibility" icon="a11y" title="Accessibility" />
        <Row href="/settings/contacts" icon="contacts" title="Contacts and location" />
      </div>
      <p className="sp-head">Storage and data</p>
      <div className="sp-list">
        <Row href="/settings/data-saver" icon="data" title="Data saver" value={ds ? "On" : "Off"} on={ds} />
        <Row href="/settings/storage" icon="trash" title="Free up space" />
      </div>
      <p className="sp-head">Support and about</p>
      <div className="sp-list">
        <Row href="/support" icon="help" title="Help center" />
        <Row href="/settings/privacy-center" icon="lock" title="Privacy center" />
        <Row href="/settings/terms" icon="info" title="Terms and policies" />
      </div>
      <p className="sp-head">Login</p>
      <div className="sp-list">
        <form action="/auth/signout" method="post">
          <button className="sp-row" type="submit" style={{ cursor: "pointer" }}>
            <span className="sp-ic"><Ic n="out" /></span>
            <span className="sp-txt"><b>Log out</b></span>
            <span className="sp-chev" aria-hidden="true">›</span>
          </button>
        </form>
      </div>
      <p className="muted notranslate" translate="no" style={{ textAlign: "center", margin: "18px 0 30px" }}>Goozio</p>
    </div>
  );
}

import Security from "../../Security";
import { Top } from "../ui";

export const metadata = { title: "Password", robots: { index: false } };

export default function PasswordPage() {
  return (
    <div className="wrap narrow dwrap">
      <Top title="Password" intro="Pick a strong password you don't use anywhere else." />
      <Security part="password" />
      <p className="sp-note" style={{ margin: "14px 4px 40px" }}>Forgot your current password? Log out and tap &ldquo;Forgot password?&rdquo; on the Sign in screen.</p>
    </div>
  );
}

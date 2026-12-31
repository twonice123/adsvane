import Security from "../../Security";
import { Top } from "../ui";

export const metadata = { title: "Password", robots: { index: false } };

export default async function PasswordPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { from } = await searchParams;
  return (
    <div className="wrap narrow dwrap">
      <Top title="Password" back={from === "account" ? "/settings/account" : "/settings/security"} intro="Use a strong, unique password of at least 8 characters." />
      <Security part="password" />
      <p className="sp-note" style={{ margin: "14px 4px 40px" }}>Forgot your current password? Sign out and select &ldquo;Forgot password?&rdquo; on the sign-in screen.</p>
    </div>
  );
}

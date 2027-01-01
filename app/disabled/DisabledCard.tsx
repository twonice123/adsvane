import Link from "next/link";
import SignupShell from "@/app/components/SignupShell";
import { MIN_AGE } from "@/lib/birth";

export default function DisabledCard() {
  return (
    <SignupShell>
      <div className="st dis">
        <div className="dis-ic" aria-hidden="true">🔒</div>
        <h1>Your account has been disabled</h1>
        <p className="sub">Your account was disabled for not following our Terms of Service. Goozio is only for people aged {MIN_AGE} and over, and the date of birth on this account shows you are under {MIN_AGE}.</p>
        <p className="sub">Your profile, posts and videos are hidden and can&apos;t be seen by anyone.</p>
        <p className="sub">If you think this is a mistake, you can appeal. We&apos;ll ask for a photo of your government ID showing your date of birth, and our team will review it.</p>
        <div className="st-btns" style={{ flexDirection: "column" }}>
          <Link className="b" href="/support?topic=Account%20disabled">Appeal</Link>
        </div>
        <form action="/auth/signout" method="post" style={{ marginTop: 10 }}>
          <button className="b ghost" type="submit" style={{ width: "100%" }}>Log out</button>
        </form>
        <p className="muted" style={{ marginTop: 14, fontSize: 13 }}>Read our <Link href="/terms">Terms of Service</Link>.</p>
      </div>
    </SignupShell>
  );
}

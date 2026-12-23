import Link from "next/link";
import { COMPANY, CONTACT_EMAIL } from "@/lib/legal";
import ContactLine from "@/app/components/ContactLine";

export const metadata = { title: "Copyright policy", description: "How to report copyright or trademark infringement on Goozio, and how to respond to a report." };

// Copyright and trademark policy, including the information a takedown notice and a
// counter-notice need under the US Digital Millennium Copyright Act (17 U.S.C. 512).
const AGENT = {
  name: process.env.NEXT_PUBLIC_DMCA_AGENT_NAME || "",
  address: process.env.NEXT_PUBLIC_DMCA_AGENT_ADDRESS || "",
  phone: process.env.NEXT_PUBLIC_DMCA_AGENT_PHONE || "",
  email: process.env.NEXT_PUBLIC_DMCA_AGENT_EMAIL || CONTACT_EMAIL,
};
const POLICY_UPDATED = "December 23, 2026";

export default function Copyright() {
  return (
    <article className="wrap narrow legal" style={{ margin: "26px auto 60px" }}>
      <h1>Copyright and trademark policy</h1>
      <p className="muted">Last updated {POLICY_UPDATED}</p>
      <p>{COMPANY} respects the intellectual property rights of others and expects members to do the same. Only post photos, videos, music and other content that you created or have permission to use. We respond to clear notices of alleged infringement and remove or disable access to infringing content.</p>

      <h2>1. Report content in the app</h2>
      <p>The fastest way to report a post or clip is in the app. Go to <b>Settings</b> &gt; <b>Security and privacy</b> &gt; <b>Report a problem</b>, choose <b>Copyright infringement</b> or <b>Trademark infringement</b>, and paste the link to the post or clip (tap <b>Share</b>, then <b>Copy link</b>). To report a shared sound, tap the <b>⚑</b> flag next to it in the sound list. You need a Goozio account to report in the app.</p>

      <h2>2. Send a written notice</h2>
      <p>You can also send a written notice to our designated agent. Your notice must include:</p>
      <ol>
        <li>Your physical or electronic signature, as the owner or a person authorized to act for the owner.</li>
        <li>A description of the copyrighted work you believe was infringed.</li>
        <li>The link (URL) to the content on Goozio that you want removed, so we can find it.</li>
        <li>Your name, address, telephone number and email address.</li>
        <li>A statement that you have a good faith belief that the use is not authorized by the copyright owner, its agent or the law.</li>
        <li>A statement that the information in the notice is accurate and, under penalty of perjury, that you are the owner or authorized to act for the owner.</li>
      </ol>
      <h3>Designated agent</h3>
      {AGENT.name && AGENT.address ? (
        <p>
          {AGENT.name}<br />
          {AGENT.address}<br />
          {AGENT.phone && <>Phone: {AGENT.phone}<br /></>}
          {AGENT.email && <>Email: <a href={`mailto:${AGENT.email}?subject=${encodeURIComponent("Copyright notice")}`}>{AGENT.email}</a></>}
        </p>
      ) : (
        <p>Send notices to {COMPANY}, Attn: Copyright Agent, <ContactLine subject="Copyright notice" />.</p>
      )}
      <p>Notices that do not include this information may not be processed. Knowingly making false claims can make you liable for damages.</p>

      <h2>3. What happens next</h2>
      <p>We review each report. If it is complete and valid, we remove the content or disable access to it, and we notify the account that posted it. The account that posted the content may receive a copy of the report, including the name and contact details of the person who filed it.</p>

      <h2>4. Counter-notice</h2>
      <p>If your content was removed and you believe it was a mistake or misidentification, or you have permission to use the material, you can send a counter-notice through <Link href="/support">Help &amp; support</Link> or to the designated agent above. It must include:</p>
      <ol>
        <li>Your physical or electronic signature.</li>
        <li>A description of the content that was removed and where it appeared before removal.</li>
        <li>A statement under penalty of perjury that you have a good faith belief the content was removed as a result of mistake or misidentification.</li>
        <li>Your name, address and telephone number, and a statement that you consent to the jurisdiction of the federal district court for your address (or, if you are outside the United States, any judicial district in which {COMPANY} may be found), and that you will accept service of process from the person who filed the original notice.</li>
      </ol>
      <p>We send a copy of a valid counter-notice to the person who filed the original report. If they do not tell us within 10 to 14 business days that they have filed a court action, we may restore the content.</p>

      <h2>5. Strikes and repeat infringers</h2>
      <p>Each post, video or sound we remove after a copyright report is one copyright strike on the account that posted it. Strikes expire after 90 days. When an account has 3 active strikes, its page is turned off for others and it can&apos;t post, until a strike expires or an appeal is accepted. Accounts that keep infringing may be permanently disabled.</p>

      <h2>6. Report number and appeals</h2>
      <p>Every report gets a report number (for example GZ-000123). The person who reported it and the account that posted it both receive a message with that number in Help &amp; support. To appeal a removal, open <Link href="/support">Help &amp; support</Link>, choose <b>Copyright appeal</b>, and include the report number. If the appeal is accepted, we restore the content and remove the strike.</p>

      <h2>7. Music and sounds</h2>
      <p>Goozio does not license commercial music. Sounds shared in the sound library are added by members, who confirm they made the sound or have permission to share it. Do not upload or use songs you do not have the rights to.</p>

      <h2>8. Trademarks</h2>
      <p>Do not use another company&apos;s name, logo or brand in a way that could confuse people about who you are or who you work with. Trademark owners can report content using the steps above.</p>

      <h2>9. Open-source software</h2>
      <p>Goozio is built with open-source software, used under its license terms:</p>
      <ul>
        <li>Next.js and React (MIT License)</li>
        <li>Supabase client libraries (MIT License)</li>
        <li>MediaPipe Tasks Vision by Google, used for camera face and background effects (<a href="https://www.apache.org/licenses/LICENSE-2.0" target="_blank" rel="noopener noreferrer">Apache License 2.0</a>)</li>
        <li>lamejs, a JavaScript port of the LAME MP3 encoder, used to prepare sounds (<a href="https://www.gnu.org/licenses/lgpl-3.0.html" target="_blank" rel="noopener noreferrer">GNU LGPL 3.0</a>; source code at <a href="https://www.npmjs.com/package/@breezystack/lamejs" target="_blank" rel="noopener noreferrer">npmjs.com/package/@breezystack/lamejs</a>)</li>
        <li>node-qrcode (MIT License)</li>
        <li>Text fonts from Google Fonts (<a href="https://openfontlicense.org" target="_blank" rel="noopener noreferrer">SIL Open Font License</a>)</li>
      </ul>

      <p className="muted">See also our <Link href="/terms">Terms of Service</Link> and <Link href="/privacy">Privacy Policy</Link>. This policy is not legal advice.</p>
    </article>
  );
}

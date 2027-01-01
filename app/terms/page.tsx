import Link from "next/link";
import { PROMOTIONS_ON } from "@/lib/flags";
import { COMPANY, UPDATED } from "@/lib/legal";
import ContactLine from "@/app/components/ContactLine";

export const metadata = { title: "Terms of Service", description: "The rules for using Goozio." };

export default function Terms() {
  return (
    <article className="wrap narrow legal" style={{ margin: "26px auto 60px" }}>
      <h1>Terms of Service</h1>
      <p className="muted">Last updated {UPDATED}</p>
      <p>These terms are an agreement between you and {COMPANY} (&ldquo;Goozio&rdquo;, &ldquo;we&rdquo;) for using the Goozio website and apps (the &ldquo;Service&rdquo;). By creating an account or using the Service, you agree to them.</p>

      <h2>1. Who can use Goozio</h2>
      <p>Goozio is for adults. You must be at least 18 years old, or the age of majority in your country if it&apos;s higher. You must give your real date of birth when you create your account. We may ask you to confirm your age, for example with an identity document, and we may suspend or close accounts that belong to someone under 18 or that gave a false date of birth. You can&apos;t use Goozio if we have disabled your account before, or if the law doesn&apos;t allow you to.</p>

      <h2>2. Your account</h2>
      <p>Give accurate information, use an email address you control, and keep your password and login codes private. You are responsible for what happens under your account, including actions by people you give delegated access to. Tell us right away if you think someone else is using your account. You can choose a personal account or a business account and switch to business later.</p>

      <h2>3. Business accounts</h2>
      <p>If you create a business profile, you confirm that you own or are allowed to represent that business, that the details you add are true, and that you hold any licenses the law requires for your services. Listings are free.{PROMOTIONS_ON && <> Promotions are optional and are always labeled &ldquo;Sponsored&rdquo;.</>}</p>

      <h2>4. Your content</h2>
      <p>You keep ownership of the photos, videos, Quick posts, captions, sounds, reviews and other content you post. You give Goozio a non-exclusive, worldwide, royalty-free license to host, store, show, adapt (for example resize or compress) and share that content on the Service so it can work, such as showing your posts on your profile, in Explore, Clips and Search, and in link previews. This license ends when you delete the content or your account, except for reposts others already made on Goozio, copies we must keep by law, and routine backups kept for a limited time.</p>
      <p>You are responsible for your content and confirm you have the rights to post it, including the music, sounds and images in it, and the consent of people who appear in it. To report content that infringes your copyright or trademark, or to respond to a report, see our <Link href="/copyright">Copyright Policy</Link>. Accounts that repeatedly infringe may be restricted or disabled.</p>

      <h2>5. Community rules</h2>
      <p>You agree to follow our <Link href="/guidelines">Community Guidelines</Link>, and our <Link href="/live-policy">Live Policy</Link> when using live video once it is available. In short: no illegal, hateful, harassing, sexually explicit, violent, misleading or infringing content, no scams or fake reviews, and respect other people&apos;s privacy.</p>

      <h2>6. Acceptable use</h2>
      <p>Do not misuse the Service: no spam, fake or automated accounts, buying or selling engagement, scraping or collecting other people&apos;s data, trying to access accounts or systems you are not allowed to, uploading malware, or interfering with how the Service runs.</p>

      <h2>7. Connecting Facebook and Instagram</h2>
      <p>When this feature is available, business owners may connect their own Facebook Page and Instagram professional account. When you do, you allow Goozio to publish the posts you choose to those accounts. You can disconnect at any time in Settings. Your use of Facebook and Instagram is also governed by Meta&apos;s terms. We are not responsible for Meta&apos;s services.</p>

      <h2>8. Businesses and customers</h2>
      <p>Goozio helps people find and contact local businesses. We do not provide the services businesses offer and are not part of any agreement, booking or payment between a customer and a business. Check prices, availability and qualifications directly with the business.</p>

      <h2>9. Enforcement and appeals</h2>
      <p>We may remove content, limit features, or suspend or disable accounts that break these terms or our policies, or when we need to protect our users, the public or Goozio, or the law requires it. Where appropriate, we will tell you what happened and why. If you think we made a mistake, you can appeal through the <Link href="/help/account-status">Help Center</Link>.</p>

      <h2>10. Ending your account</h2>
      <p>You can deactivate or permanently delete your account at any time in <b>Settings and privacy</b> &gt; <b>Security and privacy</b> &gt; <b>Deactivate or delete account</b> (see also <Link href="/data-deletion">how to delete your data</Link>). Sections of these terms that by their nature should continue, such as disclaimers and limits, still apply after your account ends.</p>

      <h2>11. Changes to the Service and these terms</h2>
      <p>Goozio is growing and we may add, change or stop features. We may update these terms. If a change is important, we will let you know before it takes effect. If you keep using the Service after that, you accept the updated terms.</p>

      <h2>12. Disclaimers and limits</h2>
      <p>The Service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without warranties of any kind. To the extent the law allows, Goozio is not liable for indirect, incidental or consequential losses, lost profits or data, or for content, services or conduct of users and businesses. Nothing in these terms limits rights you have under consumer laws that can&apos;t be changed by contract.</p>
      <p>To the extent the law allows, you agree to cover Goozio&apos;s reasonable losses and costs arising from your content or your breach of these terms.</p>

      <h2>13. Contact</h2>
      <p>Questions about these terms? Contact us <ContactLine subject="Terms question" />.</p>
      <p className="muted">See also our <Link href="/privacy">Privacy Policy</Link>, <Link href="/guidelines">Community Guidelines</Link> and <Link href="/live-policy">Live Policy</Link>.</p>
    </article>
  );
}

import Link from "next/link";
import { PROMOTIONS_ON } from "@/lib/flags";
import { COMPANY, UPDATED } from "@/lib/legal";
import ContactLine from "@/app/components/ContactLine";

export const metadata = { title: "Privacy Policy", description: "How Goozio collects, uses, shares, keeps and deletes your information, including data from Facebook and Instagram." };

export default function Privacy() {
  return (
    <article className="wrap narrow legal" style={{ margin: "26px auto 60px" }}>
      <h1>Privacy Policy</h1>
      <p className="muted">Last updated {UPDATED}</p>
      <p>
        This Privacy Policy explains how {COMPANY} (&ldquo;Goozio&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) collects, uses, shares, keeps and deletes information when you use the Goozio website at goozio.com and any Goozio app (together, the &ldquo;Service&rdquo;). It applies to everyone who uses the Service, wherever they are. You can also manage your choices in the <Link href="/settings/privacy-center">Privacy center</Link>.
      </p>
      <nav className="legal-toc" aria-label="On this page">
        <a href="#collect">What we collect</a>
        <a href="#meta">Facebook and Instagram data</a>
        <a href="#use">How we use it</a>
        <a href="#share">Who we share it with</a>
        <a href="#keep">How long we keep it</a>
        <a href="#delete">Deleting your data</a>
        <a href="#rights">Your rights</a>
        <a href="#contact">Contact us</a>
      </nav>

      <h2>About the Service</h2>
      <p>Goozio helps people discover local businesses and creators. Anyone can create a free personal account to like, save, repost and comment, and to share their own posts and Quick posts. Business accounts also get a business profile with their service type, contact options and address{PROMOTIONS_ON ? ", and can choose to promote their profile" : ""}.</p>

      <h2 id="collect">1. Information we collect</h2>
      <h3>Information you give us</h3>
      <ul>
        <li><b>Account information:</b> your email address, first and last name, profile name, password and account type (personal or business). Passwords are stored only as a secure, one-way hash by our authentication provider; we cannot see them. If you add one, your phone number.</li>
        <li><b>Profile:</b> your profile picture and bio. Profiles are public.</li>
        <li><b>Business profile:</b> business name, service type, address or service area, phone number, website, social media links, description and other details you add. Business profiles are public.</li>
        <li><b>Content:</b> the photos, videos, Quick posts, captions, hashtags, text, stickers, sounds and voice recordings you add to posts, and the comments and reviews you write.</li>
        <li><b>Support and reports:</b> messages you send to Goozio support, files you attach such as screenshots or a photo of your ID when we need to confirm an account is yours, and the details in copyright, trademark or other reports you submit.</li>
        <li><b>Security and account settings:</b> two-step verification settings (including a secret used to check codes from your authenticator app), trusted contacts, a legacy contact, people you give delegated access to, and your privacy choices.</li>
        <li><b>Contacts, if you choose to sync them:</b> email addresses and phone numbers from the contacts you pick, converted on your device into secure one-way codes (hashes) before they reach us. We use them only to suggest accounts you may know, and you can remove them at any time.</li>
      </ul>
      <h3>Information collected when you use the Service</h3>
      <ul>
        <li><b>Activity:</b> posts you like, save or repost, businesses you save, comments, the posts you open and view counts, and the service types you browse. We use this to run features like Explore and Clips.</li>
        <li><b>Location:</b> if you allow it, your device&apos;s location, used to show businesses and posts near you and to show businesses&apos; posts to people near them. It is kept on your device for about a day and is not stored as a history on our servers. Without permission, we use an approximate area based on your internet address.</li>
        <li><b>Devices and sign-ins:</b> device and browser type, internet address and approximate location for each sign-in, active sessions and security events, so we can protect your account and show you security alerts.</li>
        <li><b>Camera and microphone:</b> used only while you use the camera or record audio in the app. Camera filters and effects, including those that follow your face, run entirely on your device. We do not receive face data or create face recognition templates.</li>
        <li><b>Technical data:</b> pages viewed, error logs and performance data, used to run, fix and secure the Service.</li>
        <li><b>Cookies and local storage:</b> used to keep you signed in and to remember preferences such as language, accessibility, data saver, recent searches and drafts. We do not use advertising or cross-site tracking cookies.</li>
      </ul>

      <h2 id="meta">2. Data we receive from Facebook and Instagram (Meta)</h2>
      <p>Connecting Facebook and Instagram is not available yet. When it is, this section will apply only to business owners who choose to connect a Facebook Page or Instagram professional account in Goozio Settings. No one needs to connect anything to use Goozio.</p>
      <ul>
        <li><b>What we receive:</b> when you tap Connect and approve access on Facebook or Instagram&apos;s own login screen, we receive the name and ID of the Facebook Pages you choose, the username and ID of the linked Instagram professional account, and an access token that lets Goozio publish on those accounts on your behalf.</li>
        <li><b>What we use it for:</b> only to show you which accounts are connected and to publish the photos, videos and captions <i>you</i> choose to share from Goozio to your own Facebook Page and Instagram account. We never post anything without your action.</li>
        <li><b>What we do not do:</b> we do not read your private messages, friends, followers or other personal Facebook or Instagram content. We do not sell, rent or share Meta data with anyone, do not use it for advertising or profiling, and do not combine it with data from other sources.</li>
        <li><b>How it is protected:</b> access tokens are stored encrypted at rest in our database, are never sent to your browser, and can be used only by our server for your own account.</li>
        <li><b>How long we keep it:</b> until you disconnect, delete your account, or remove Goozio from your Facebook settings, whichever comes first. Then the token and account details are deleted.</li>
        <li><b>How to remove access:</b> tap Disconnect in <Link href="/settings">Settings</Link> (deleted immediately), or remove Goozio in Facebook under Settings &amp; privacy → Settings → Apps and websites, or in Instagram under Settings → Website permissions → Apps and websites. See also our <Link href="/data-deletion">data deletion instructions</Link>.</li>
      </ul>
      <p>Our use of information received from Meta follows the Meta Platform Terms and Developer Policies.</p>

      <h2 id="use">3. How we use information</h2>
      <ul>
        <li>To create and run your account, let you log in, and keep your account secure, including security alerts and two-step verification.</li>
        <li>To show profiles, posts, Quick posts, clips and reviews, and to let you like, save, repost and comment.</li>
        <li>To personalize what you see in Explore, Clips and Search, for example showing businesses near you first and showing more of the service types you open. Posts you have already seen are shown further down.</li>
        <li>To publish posts to connected Facebook and Instagram accounts when you ask us to, once that feature is available.</li>
        {PROMOTIONS_ON && <li>To show sponsored listings. Paid placements are always labeled &ldquo;Sponsored&rdquo;.</li>}
        <li>To send service messages, such as password reset links, login codes and important account notices.</li>
        <li>To answer support requests, review reports and appeals, and enforce our <Link href="/terms">Terms</Link> and <Link href="/guidelines">Community Guidelines</Link>.</li>
        <li>To prevent fraud, spam and abuse, to fix problems, and to improve the Service.</li>
        <li>To meet legal obligations.</li>
      </ul>
      <p>We do not sell your personal information, and we do not use it for third-party advertising.</p>

      <h2 id="share">4. Who we share information with</h2>
      <ul>
        <li><b>The public:</b> profiles, posts, Quick posts, clips, reposts, comments and reviews, and business pages, are visible to people using Goozio and may appear when a link is shared.</li>
        <li><b>People you choose:</b> people you give delegated access to can see and manage the parts of your account their role allows. Trusted and legacy contacts are only contacted for account recovery or legacy requests.</li>
        <li><b>Service providers</b> who run the Service for us under contract and only on our instructions: Vercel (website hosting), Supabase (database, file storage and sign-in), and email delivery providers. If you choose a language other than English, the text on the screen is sent to Google&apos;s translation service to translate it.</li>
        <li><b>Meta</b> (Facebook and Instagram), only the posts a business owner chooses to publish to their own connected accounts, once that feature is available.</li>
        <li><b>Legal reasons:</b> when we believe in good faith that the law requires it, or to protect the rights, property and safety of our users, the public or Goozio. Reports of child exploitation are sent to the authorities as the law requires.</li>
        <li><b>Business transfers:</b> if Goozio is merged, acquired or sold, information may transfer under this same policy.</li>
      </ul>
      <p>Our providers may process information in the United States and other countries. When information moves between countries, we use safeguards required by law.</p>

      <h2 id="keep">5. How long we keep information</h2>
      <p>We keep account and profile information while your account is open. Quick posts disappear from view after 24 hours. Security records such as sign-in history are kept for a limited time. Support messages, reports and ID photos are kept only as long as needed to resolve the request and meet legal duties. When you delete your account, we delete your personal information within 30 days, except where we must keep limited records by law. Copies in routine backups are overwritten within 30 more days. Facebook and Instagram connection data is deleted as described in section 2.</p>

      <h2>6. Security</h2>
      <p>We use encrypted connections (HTTPS), hashed passwords, optional two-step verification, sign-in alerts, private storage for support files, and database rules that let each person see and change only their own private information. No method of storage or transfer is completely secure, but we work to protect your information.</p>

      <h2>7. Children</h2>
      <p>The Service is only for people aged 18 and over (or the age of majority in their country, if higher). We ask for your date of birth when you create an account, keep it private, and use it to confirm you are old enough and, in the future, to match it with an identity check. We do not knowingly allow anyone under 18 to use Goozio. If we learn that an account belongs to someone under 18, we suspend it and delete its information. If you believe a minor is using Goozio, contact us.</p>

      <h2 id="delete">8. Deleting your data</h2>
      <p>You can delete your account yourself at any time in <b>Settings and privacy</b> &gt; <b>Security and privacy</b> &gt; <b>Deactivate or delete account</b>. Deactivating hides your page without deleting anything. Deleting removes your profile, business pages, posts, Quick posts, likes, saves, reposts and comments. You can also contact us <ContactLine subject="Delete my account" /> from the email address on your account. More details are on our <Link href="/data-deletion">data deletion page</Link>.</p>

      <h2 id="rights">9. Your rights and choices</h2>
      <ul>
        <li>See and update your information, change your email, phone number or password, and turn on two-step verification in <Link href="/settings">Settings and privacy</Link>.</li>
        <li>Download a copy of your information in <b>Settings and privacy</b> &gt; <b>Account</b> &gt; <b>Download your data</b>.</li>
        <li>Turn location and contact syncing on or off, and remove synced contacts, in <b>Contacts and location</b>.</li>
        <li>Ask us to correct or delete your information, or object to or limit how we use it.</li>
        <li>Depending on where you live (for example the European Economic Area, the United Kingdom, California or other US states), you may have extra rights, such as to know what we collect, to data portability, and to complain to your local data protection authority. Where the law requires a legal basis, we rely on our contract with you, our legitimate interests in running a safe service, your consent (for example location and contacts), and legal obligations. We do not sell or &ldquo;share&rdquo; personal information for cross-context advertising, and we will not treat you differently for using your rights.</li>
      </ul>
      <p>To use any of these rights, contact us <ContactLine subject="Privacy request" /> or through <Link href="/help">Help Center</Link> &gt; Chat with us.</p>

      <h2>10. Changes to this policy</h2>
      <p>We may update this policy. We will change the &ldquo;Last updated&rdquo; date, and for important changes we will let you know on the Service or by email.</p>

      <h2 id="contact">11. Contact us</h2>
      <p>Questions or requests about privacy? Contact {COMPANY} <ContactLine subject="Privacy question" />.</p>
      <p className="muted">See also our <Link href="/terms">Terms of Service</Link> and <Link href="/data-deletion">data deletion instructions</Link>.</p>
    </article>
  );
}

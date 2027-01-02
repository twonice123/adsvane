import Link from "next/link";
import { UPDATED } from "@/lib/legal";
import ContactLine from "@/app/components/ContactLine";

export const metadata = { title: "Live Policy", description: "The rules for hosting and watching live video on Goozio." };

export default function LivePolicy() {
  return (
    <article className="wrap narrow legal" style={{ margin: "26px auto 60px" }}>
      <h1>Live Policy</h1>
      <p className="muted">Last updated {UPDATED}</p>
      <p className="note"><b>Live video is not available on Goozio yet.</b> We are publishing this policy ahead of launch so creators and businesses know the rules. It will apply as soon as live video becomes available.</p>
      <p>&ldquo;Live&rdquo; means video and audio streamed in real time on Goozio, together with the comments, reactions and anything else shown during the stream. This policy adds to our <Link href="/terms">Terms of Service</Link> and <Link href="/guidelines">Community Guidelines</Link>, which apply in full to live video.</p>
      <nav className="legal-toc" aria-label="On this page">
        <a href="#who">Who can go live</a>
        <a href="#rules">Rules for hosts</a>
        <a href="#selling">Selling and promotions</a>
        <a href="#guests">Guests and viewers</a>
        <a href="#tools">Safety tools</a>
        <a href="#data">Recordings and data</a>
        <a href="#enforce">Enforcement</a>
      </nav>

      <h2 id="who">1. Who can go live</h2>
      <ul>
        <li>Hosts must be at least 18 years old. The date of birth on your account must show this before you can go live.</li>
        <li>Children under 18 may appear in a live only while their parent or guardian is there with them. Minors may never host, co-host or join a live as a guest.</li>
        <li>The account must be in good standing, with no recent serious violations of our rules.</li>
        <li>Goozio may add other requirements, such as a verified email or phone number, or a minimum account age, and may change them over time.</li>
        <li>Going live is a privilege. We may limit or remove access to live for any account that breaks this policy.</li>
      </ul>

      <h2 id="rules">2. Rules for hosts</h2>
      <p>You are responsible for everything that appears and is said in your live, including what guests and the people around you do. While live, you must not:</p>
      <ul>
        <li>show or describe anything our Community Guidelines don&apos;t allow, including nudity, sexual content, violence, hate, harassment or dangerous acts;</li>
        <li>go live while driving or operating a vehicle, or in any situation where it puts you or others at risk;</li>
        <li>show anyone under 18 unless a parent or guardian is present and they are dressed and behaving appropriately. Minors may never host, co-host or join a live as a guest;</li>
        <li>stream other people&apos;s content without permission, including TV, films, sports broadcasts, concerts or music you don&apos;t have the rights to;</li>
        <li>film people in private places, such as homes, restrooms, changing rooms or treatment rooms, without their clear consent;</li>
        <li>show private information, such as addresses, ID documents, payment cards or screens with personal data;</li>
        <li>ask viewers for money, gifts or personal information in a misleading way, run fake giveaways, or direct viewers to scams;</li>
        <li>promote gambling, illegal goods, or regulated products you are not licensed to sell;</li>
        <li>pretend that something is happening live when it is pre-recorded, or stream a still image or looped video to collect views.</li>
      </ul>

      <h2 id="selling">3. Selling and promotions on live</h2>
      <ul>
        <li>Businesses may show their services and products on live. Prices, offers and results must be honest and accurate.</li>
        <li>Clearly say when a live is sponsored or when you receive anything for promoting a product or brand.</li>
        <li>Any sale or booking is between the business and the customer. Goozio is not a party to it.</li>
        <li>Paid features such as gifts, tips or paid entry are not offered. If we add them, separate terms will apply.</li>
      </ul>

      <h2 id="guests">4. Guests and viewers</h2>
      <ul>
        <li>Anyone who joins a live as a guest must follow this policy and our Community Guidelines.</li>
        <li>Comments during a live are public and must follow our Community Guidelines. No spam, harassment or hateful comments.</li>
        <li>Don&apos;t record, rebroadcast or share someone else&apos;s live outside Goozio without the host&apos;s permission.</li>
      </ul>

      <h2 id="tools">5. Safety tools</h2>
      <p>Hosts will be able to remove comments, mute or remove viewers, and end the live at any time. Viewers will be able to report a live or a comment while it&apos;s happening. Goozio may use automated tools and human review to monitor live streams for serious violations.</p>

      <h2 id="data">6. Recordings and your data</h2>
      <ul>
        <li>Lives are public. Anyone who can see your profile may be able to watch, and viewers may see your profile name and picture.</li>
        <li>Goozio may keep a copy of a live, its comments and related reports for a limited time, to review reports, protect our community and meet legal duties, even if you don&apos;t save it to your profile.</li>
        <li>How we handle this information is explained in our <Link href="/privacy">Privacy Policy</Link>.</li>
      </ul>

      <h2 id="enforce">7. Enforcement</h2>
      <p>If a live breaks this policy, we may end it immediately, remove the replay, pause the host&apos;s access to live for a period of time, or take action on the account as described in our <Link href="/guidelines">Community Guidelines</Link>. Serious or repeated violations can lead to losing access to live permanently or having the account disabled. You can appeal through <Link href="/help/account-status">Help Center &gt; Your account status</Link>.</p>
      <p>Questions about this policy? Contact us <ContactLine subject="Live policy question" />.</p>
    </article>
  );
}

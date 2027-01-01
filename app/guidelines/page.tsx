import Link from "next/link";
import { UPDATED } from "@/lib/legal";

export const metadata = { title: "Community Guidelines", description: "What's allowed on Goozio, and what happens when the rules are broken." };

export default function Guidelines() {
  return (
    <article className="wrap narrow legal" style={{ margin: "26px auto 60px" }}>
      <h1>Community Guidelines</h1>
      <p className="muted">Last updated {UPDATED}</p>
      <p>Goozio is a place to discover local businesses and creators, share work, and connect with customers. These guidelines explain what is and isn&apos;t allowed. They apply to everything on Goozio: profiles, posts, clips, Quick posts, sounds, captions, comments, reviews, messages to support and, when it launches, live video. They are part of our <Link href="/terms">Terms of Service</Link>.</p>
      <nav className="legal-toc" aria-label="On this page">
        <a href="#safety">Safety</a>
        <a href="#respect">Respect</a>
        <a href="#adult">Adult content</a>
        <a href="#integrity">Integrity</a>
        <a href="#business">Businesses and reviews</a>
        <a href="#goods">Regulated goods</a>
        <a href="#ip">Intellectual property</a>
        <a href="#privacy">Privacy</a>
        <a href="#enforce">Enforcement</a>
        <a href="#report">Reporting</a>
      </nav>

      <h2 id="safety">1. Safety</h2>
      <ul>
        <li><b>Violence and threats:</b> no threats, calls for violence, or content that praises or supports violent acts or violent groups.</li>
        <li><b>Dangerous activities:</b> no content that encourages acts likely to cause serious injury, including dangerous challenges.</li>
        <li><b>Suicide and self-harm:</b> no content that promotes or gives instructions for suicide, self-harm or eating disorders. Sharing a personal experience or recovery is allowed when it doesn&apos;t encourage harm. If someone is in immediate danger, contact local emergency services.</li>
        <li><b>Child safety:</b> we have zero tolerance for content that sexualizes, exploits or endangers anyone under 18. We remove it, disable the account and report it to the authorities where the law requires.</li>
        <li><b>Violent or graphic content:</b> no gory, shocking or extremely violent images or videos.</li>
      </ul>

      <h2 id="respect">2. Respect</h2>
      <ul>
        <li><b>Hate:</b> no attacks on people based on race, ethnicity, national origin, religion, caste, sexual orientation, sex, gender identity, disability, serious illness or age.</li>
        <li><b>Harassment and bullying:</b> no insults, degrading content, unwanted repeated contact, or encouraging others to target someone.</li>
        <li><b>Sharing intimate images without consent</b> is never allowed.</li>
      </ul>

      <h2 id="adult">3. Adult content</h2>
      <p>No nudity, sexual activity or sexually explicit content, and no offers of sexual services. Educational, artistic or health-related content may be allowed if it isn&apos;t sexually explicit. Professional services involving the body, such as hair, nails, tattoos, fitness or massage, may be shown in a non-sexual way.</p>

      <h2 id="integrity">4. Integrity and authenticity</h2>
      <ul>
        <li><b>Real identity:</b> don&apos;t pretend to be another person, business or brand, and don&apos;t create accounts to mislead people or get around a restriction.</li>
        <li><b>Spam and fake engagement:</b> no bulk or repetitive posting, buying or selling likes, follows, views or reviews, or using automated tools to interact.</li>
        <li><b>Scams and fraud:</b> no schemes to trick people out of money or personal information, including fake giveaways and phishing links.</li>
        <li><b>Harmful misinformation:</b> no false claims that could cause real harm, such as dangerous health advice or false information about emergencies.</li>
        <li><b>Edited and AI-generated media:</b> clearly label realistic content that was generated or heavily altered when it could mislead people about real events or people.</li>
      </ul>

      <h2 id="business">5. Businesses and reviews</h2>
      <ul>
        <li>Business profiles must represent a real business or professional that you own or are allowed to represent.</li>
        <li>Business details, prices, photos and before-and-after results must be accurate and show your own work.</li>
        <li>Reviews must be honest and based on a real experience. Don&apos;t review your own business, pay for or exchange reviews, or post reviews to harm a competitor.</li>
        <li>When a post is paid for or sponsored by someone else, say so clearly.</li>
        <li>Licensed services, such as medical, legal or electrical work, must only be offered by people who hold the licenses the law requires.</li>
      </ul>

      <h2 id="goods">6. Regulated and illegal goods and services</h2>
      <p>Don&apos;t use Goozio to buy, sell, promote or arrange: illegal drugs or the misuse of prescription drugs; weapons, ammunition or explosives; counterfeit goods; stolen items; human trafficking or exploitative labor; gambling; or any other product or service that is illegal where you or your customers are. Alcohol, tobacco and similar products may only be shown by licensed businesses, and never to or with people under the legal age.</p>

      <h2 id="ip">7. Intellectual property</h2>
      <p>Only post content you created or have permission to use. This includes photos, videos, music and sounds, logos and brand names. See our <Link href="/copyright">Copyright Policy</Link> to report infringement or appeal a removal.</p>

      <h2 id="privacy">8. Privacy</h2>
      <p>Don&apos;t share other people&apos;s private information, such as home addresses, phone numbers, ID documents, financial details or private messages, without their permission. Don&apos;t film or photograph people in private places without their consent. Customers must agree before you post photos or videos that clearly show them.</p>

      <h2 id="enforce">9. How we enforce these guidelines</h2>
      <p>We use reports from our community, automated tools and human review. Depending on how serious the issue is and whether it has happened before, we may:</p>
      <ul>
        <li>remove the content, or limit who can see it;</li>
        <li>add a warning or label;</li>
        <li>pause features such as posting, commenting or live for a period of time;</li>
        <li>disable the account. Serious violations, such as child exploitation, credible threats or scams, can lead to an account being disabled after one violation;</li>
        <li>work with law enforcement when there is a risk of serious harm or the law requires it.</li>
      </ul>
      <p>Someone who has an account disabled may not create a new one. If you think we made a mistake, you can appeal through <Link href="/help/account-status">Help Center &gt; Your account status</Link>. We review every appeal and restore content or accounts that were removed in error.</p>

      <h2 id="report">10. Reporting</h2>
      <p>If you see something that breaks these guidelines, report it in <b>Settings and privacy</b> &gt; <b>Security and privacy</b> &gt; <b>Report a problem</b>, or see <Link href="/help/report-problem">how to report a problem</Link>. We don&apos;t tell the person you reported who reported them.</p>
      <p className="muted">These guidelines may change as Goozio grows. See also our <Link href="/live-policy">Live Policy</Link> and <Link href="/privacy">Privacy Policy</Link>.</p>
    </article>
  );
}

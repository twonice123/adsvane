// Common questions shown when a member opens Help & support.
// The title is saved with the first message so staff see what it's about.
export type Topic = { title: string; icon: string; sub: string; ask: string; tip?: { text: string; href: string; link: string } };

export const TOPICS: Topic[] = [
  { title: "Account disabled", icon: "🔒", sub: "My account was disabled because of my age", ask: "Tell us why you think this is a mistake." },
  { title: "Page disabled", icon: "🚫", sub: "My page was turned off or I can't find it", ask: "Tell us your business name and what you see when you open your page." },
  { title: "Page restricted", icon: "⚠️", sub: "I can't post, comment or edit my page", ask: "What are you trying to do, and what message do you see?" },
  { title: "Forgot password", icon: "🔑", sub: "I can't remember my password", ask: "Tell us what happens when you try to reset it.", tip: { text: "You can reset it yourself in a minute.", href: "/forgot", link: "Reset password" } },
  { title: "Change email", icon: "✉️", sub: "I want to use a different email", ask: "Tell us the new email you want to use, and why you're changing it." },
  { title: "Lost phone or number", icon: "📱", sub: "I can't get my two-step login code", ask: "Tell us when you lost access to your phone or number." },
  { title: "Account hacked", icon: "🛡️", sub: "Someone else got into my account", ask: "Tell us what changed on your account and when you first noticed it." },
  { title: "Posting problem", icon: "🖼️", sub: "Photos, videos or Quick posts won't upload", ask: "What were you posting, and what happened? Tell us your phone type too." },
  { title: "Business details", icon: "🏪", sub: "Change my name, address, hours or category", ask: "What would you like changed?" },
  { title: "Copyright appeal", icon: "©️", sub: "My post was removed, or my report wasn't accepted", ask: "Tell us the report number and send your proof." },
  { title: "Report a problem", icon: "🚩", sub: "Report a post, a page or something broken", ask: "Tell us what you saw and where (the page or post name helps)." },
  { title: "Something else", icon: "💬", sub: "Ask us anything", ask: "How can we help?" },
];

export const topicByTitle = (t?: string | null) => TOPICS.find((x) => x.title === t);

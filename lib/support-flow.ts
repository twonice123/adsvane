// Goozio assistant: a guided help flow for each support topic, like Meta's help center.
// It answers common questions step by step, asks "Did that help?", and hands the person
// to a live agent (or an appeal with ID) when it can't solve it.
// {email} is replaced with the account the question is about.

export type Opt = { label: string; next: string; note?: string };
export type Node =
  | { say: string[]; options: Opt[] }
  | { say: string[]; action: "agent" | "appeal" | "done" };

export type Flow = Record<string, Node>;

const helped: Opt[] = [
  { label: "Yes, that helped", next: "done" },
  { label: "No, I still need help", next: "further" },
];
const done: Node = { say: ["Glad I could help! If anything else comes up, tap + New."], action: "done" };
const agent: Node = { say: ["Okay. Write your message below and send it. A live agent will join this chat shortly."], action: "agent" };
const secure: Node = {
  say: [
    "This is more than I can do here, so let me connect you with a live agent.",
    "To keep your account safe, the agent will ask for proof that the account is yours before changing anything.",
  ],
  action: "agent",
};
const appeal: Node = {
  say: ["Tell us why you think this was a mistake, and add a photo of your government ID (the original, not a copy of a copy). Our team will check it and get back to you here."],
  action: "appeal",
};

// Shared start for disabled or restricted pages.
const review = (what: string): Flow => ({
  start: {
    say: [`I'm sorry your ${what}. Let me ask a few quick questions so our team can look into it.`, "When did this happen?"],
    options: [
      { label: "Today", next: "rules", note: "When: today" },
      { label: "This week", next: "rules", note: "When: this week" },
      { label: "Earlier than that", next: "rules", note: "When: earlier" },
    ],
  },
  rules: {
    say: ["Do you think anything on your page may have gone against our rules?"],
    options: [
      { label: "No", next: "choose", note: "Broke rules: no" },
      { label: "Maybe", next: "choose", note: "Broke rules: maybe" },
      { label: "Not sure", next: "choose", note: "Broke rules: not sure" },
    ],
  },
  choose: {
    say: ["Thanks. Would you like to send an appeal, or talk to a live agent?"],
    options: [
      { label: "Send an appeal", next: "appeal" },
      { label: "Talk to a live agent", next: "agent" },
    ],
  },
  appeal,
  agent,
});

export const FLOWS: Record<string, Flow> = {
  // Accounts whose date of birth shows the person is under the minimum age (18).
  "Account disabled": {
    start: {
      say: [
        "Your account was disabled because the date of birth on it shows you are under 18. Goozio is only for people aged 18 and over.",
        "If your date of birth was entered by mistake, you can send an appeal. Add a photo of your government ID that shows your real date of birth. Our team will review it and reply here.",
      ],
      options: [
        { label: "Send an appeal", next: "appeal" },
        { label: "Talk to a live agent", next: "agent" },
      ],
    },
    appeal,
    agent,
  },
  "Page disabled": review("page was turned off"),
  "Page restricted": review("page has limits on it"),
  "Forgot password": {
    start: {
      say: [
        "Here's how to change your password:",
        "1. Sign out, then tap \"Forgot password?\" on the sign-in screen.\n2. Enter {email}.\n3. We'll email you a link to change your password. It only works for a short time.\n4. If it runs out, go back and send a new one.",
        "Did that help?",
      ],
      options: helped,
    },
    further: {
      say: ["How can I help you further?"],
      options: [
        { label: "I didn't get the email", next: "secure", note: "No reset email" },
        { label: "I lost access to my email", next: "secure", note: "Lost email access" },
        { label: "Something else", next: "agent" },
      ],
    },
    secure, agent, done,
  },
  "Change email": {
    start: {
      say: [
        "If you can still sign in: open ☰ → Settings, change your email there, then tap the link we send to the new email.",
        "Did that help?",
      ],
      options: helped,
    },
    further: {
      say: ["How can I help you further?"],
      options: [
        { label: "I lost access to my old email", next: "secure", note: "Lost email access" },
        { label: "I didn't get the email", next: "secure", note: "No confirmation email" },
        { label: "Something else", next: "agent" },
      ],
    },
    secure, agent, done,
  },
  "Lost phone or number": {
    start: {
      say: ["If you lost the phone with your two-step login app, I can't turn it off from here. A live agent will need to check that the account is yours."],
      options: [{ label: "Talk to a live agent", next: "secure", note: "Lost two-step phone" }],
    },
    secure,
  },
  "Account hacked": {
    start: {
      say: [
        "Let's lock your account down right away:",
        "1. Open ☰ → Settings and change your password.\n2. Turn on two-step login in Settings.\n3. Check your page for posts or changes you didn't make.",
        "Did that help?",
      ],
      options: helped,
    },
    further: {
      say: ["How can I help you further?"],
      options: [
        { label: "I can't sign in anymore", next: "secure", note: "Locked out" },
        { label: "Someone changed my email", next: "secure", note: "Email changed by someone else" },
        { label: "Something else", next: "agent" },
      ],
    },
    secure, agent, done,
  },
  "Posting problem": {
    start: {
      say: [
        "A few things fix most upload problems:",
        "• Videos can be up to 3 minutes, Quick posts up to 30 seconds.\n• Use a strong Wi-Fi or data connection.\n• Close and reopen the app, then try again.",
        "Did that help?",
      ],
      options: helped,
    },
    further: { say: ["No problem. Tell the live agent what you were posting and what happened."], action: "agent" },
    done,
  },
  "Business details": {
    start: {
      say: ["You can change your name, address, hours and category yourself: open My business → Edit profile.", "Did that help?"],
      options: helped,
    },
    further: agent,
    done,
  },
  "Copyright appeal": {
    start: {
      say: ["I can help you appeal a copyright decision. What happened?"],
      options: [
        { label: "My post or video was removed", next: "removed", note: "Appeal: my content was removed" },
        { label: "My report wasn't accepted", next: "kept", note: "Appeal: second review of my report" },
      ],
    },
    removed: {
      say: [
        "Write the report number from our message, and explain why you have the right to use the content (for example, you created it, or the owner gave you permission). Add a link that shows it if you have one.",
        "Our team will review your appeal within 24 to 48 hours. If it's accepted, we restore your content and remove the strike.",
      ],
      action: "agent",
    },
    kept: {
      say: [
        "Write the report number from our message, the link to your original, and proof that it's yours (for example where and when you first posted it, or a link to the original file).",
        "Our team will take a second look within 24 to 48 hours. If the proof shows the content is yours, we remove it and tell you here.",
      ],
      action: "agent",
    },
  },
  "Report a problem": {
    start: { say: ["Thanks for letting us know. Tell us what you saw and where (the page or post name helps)."], action: "agent" },
  },
  "Something else": {
    start: { say: ["Sure. Tell us how we can help."], action: "agent" },
  },
};

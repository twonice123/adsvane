// Goozio Help Center: topics and articles shown at /help and /help/[slug].
// Text supports **bold** and [link text](/path). Keep every step true to how the app works today.

export type Block = { p: string } | { steps: string[] } | { list: string[] } | { tip: string };
export type Section = { id: string; h: string; body: Block[] };
export type Article = { slug: string; title: string; topic: string; sum: string; sections: Section[]; soon?: boolean };

const SETTINGS = "Tap the **☰ Menu** at the top, then **Settings and privacy**.";

export const ARTICLES: Article[] = [
  // ---------- Account ----------
  {
    slug: "create-account", topic: "account", title: "Create a Goozio account",
    sum: "Sign up with your email, then choose a personal or business account.",
    sections: [
      { id: "steps", h: "How to sign up", body: [
        { steps: [
          "Open [goozio.com](/) and tap **Create account**.",
          "Enter your email address, first name, last name and profile name. Your profile name is the name people see on your page.",
          "Create a password with at least 8 characters.",
          "Choose **Personal** or **Business**. Business accounts also pick the type of service they offer.",
          "Add a profile picture. You can add your location later from Complete your profile.",
        ] },
      ] },
      { id: "who", h: "Who can create an account", body: [
        { p: "Goozio is for adults: you must be at least 18 years old, or the age of majority in your country if it's higher, and give your real date of birth. Use your own email address and keep your login details private." },
      ] },
    ],
  },
  {
    slug: "account-type", topic: "account", title: "Personal and business accounts",
    sum: "What each account type offers and how to switch to business.",
    sections: [
      { id: "diff", h: "What's the difference", body: [
        { list: [
          "**Personal account:** like, save and repost posts, save businesses, comment, and share your own posts and Quick posts.",
          "**Business account:** everything a personal account can do, plus a business profile with your service type, contact options, address and reviews.",
        ] },
      ] },
      { id: "switch", h: "Switch to a business account", body: [
        { steps: [SETTINGS, "Tap **Account**, then **Switch to business account**.", "Choose your service type and follow the steps on screen."] },
        { tip: "Your posts and saved items stay with your account when you switch." },
      ] },
    ],
  },
  {
    slug: "edit-profile", topic: "account", title: "Edit your profile and picture",
    sum: "Change your profile picture, profile name and bio.",
    sections: [
      { id: "edit", h: "Edit your profile", body: [
        { steps: ["Go to your page (the **house** icon in the bottom bar).", "Tap **Edit profile** or the pencil.", "Update your details, then save."] },
      ] },
      { id: "pic", h: "Change your profile picture", body: [
        { steps: ["On Edit profile, tap your picture.", "Choose **New profile picture** and pick a photo from your gallery.", "Drag and pinch to frame it, then tap **Done**."] },
      ] },
      { id: "biz", h: "Business information", body: [
        { p: "Business name, service type, contact options and address are under ☰ Menu > **Settings and privacy** > **Account** > **Business details**." },
      ] },
    ],
  },
  {
    slug: "personal-details", topic: "account", title: "Change your email or phone number",
    sum: "Your email and phone are used to log in and to recover your account.",
    sections: [
      { id: "steps", h: "Update your details", body: [
        { steps: [SETTINGS, "Tap **Account**, then **Personal details**.", "Tap **Email** or **Phone number**, make your change and save."] },
        { p: "Your email and phone number are private. They are used to log in, to reset your password and for two-step verification. They are not shown on your page." },
      ] },
      { id: "phone", h: "Phone number format", body: [
        { p: "Enter your number in international format, starting with your country code (for example +1 or +44)." },
      ] },
    ],
  },
  {
    slug: "account-status", topic: "account", title: "Your account status",
    sum: "What to do if your page is restricted, disabled or a post was removed.",
    sections: [
      { id: "what", h: "Types of account restrictions", body: [
        { p: "If an account or post breaks our [Community Guidelines](/guidelines) or [Terms of Service](/terms), we may limit what it can do. Depending on the issue, this can include:" },
        { list: [
          "**Content removal:** a post, clip, Quick post, sound or comment is taken down.",
          "**Feature limits:** posting, commenting or editing your page is paused for a period of time.",
          "**Page disabled:** your page is turned off and no longer visible to others.",
        ] },
      ] },
      { id: "check", h: "Check or appeal a decision", body: [
        { steps: ["Open the [Help Center](/help) and tap **Chat with us**.", "Choose **Page disabled**, **Page restricted** or **Copyright appeal**.", "Answer the questions. You can send an appeal with a message and, when asked, a photo of your ID to confirm the account is yours."] },
        { p: "Our support team reviews every appeal. If we made a mistake, we restore your content or account." },
      ] },
    ],
  },
  {
    slug: "deactivate-delete", topic: "account", title: "Deactivate or delete your account",
    sum: "Take a break or permanently delete your account and data.",
    sections: [
      { id: "pause", h: "Deactivate (pause) your account", body: [
        { p: "Deactivating hides your page, posts and reposts from other people. Nothing is deleted, and you can turn your account back on at any time." },
        { steps: [SETTINGS, "Tap **Security and privacy**, then **Deactivate or delete account**.", "Turn on **Pause my account** and confirm."] },
      ] },
      { id: "delete", h: "Permanently delete your account", body: [
        { steps: [SETTINGS, "Tap **Security and privacy**, then **Deactivate or delete account**.", "Tap **Delete my account**, confirm, then enter your email and password."] },
        { p: "This removes your profile, business pages, posts, videos, Quick posts, likes, saves, reposts and comments. It can't be undone. Consider [downloading your data](/help/download-data) first." },
      ] },
    ],
  },
  {
    slug: "download-data", topic: "privacy", title: "Download your data",
    sum: "Get a copy of your account information and activity.",
    sections: [
      { id: "steps", h: "How to download", body: [
        { steps: [SETTINGS, "Tap **Account**, then **Download your data**.", "Tap the download button. A file with your information is saved to your device."] },
        { p: "The file includes your account and profile details, your posts and their captions, and your activity such as likes, saves and comments." },
      ] },
    ],
  },
  {
    slug: "account-legacy", topic: "account", title: "Account legacy",
    sum: "Choose a legacy contact and what should happen to your account.",
    sections: [
      { id: "what", h: "Plan ahead", body: [
        { p: "Account legacy lets you name a trusted person and tell us whether you'd like your account memorialized or deleted if you pass away." },
        { steps: [SETTINGS, "Tap **Account**, then **Account legacy**.", "Add your legacy contact and choose your preference, then save."] },
        { tip: "Your legacy contact can't log in to your account. They can contact Goozio support to make a request on your behalf." },
      ] },
    ],
  },

  // ---------- Login and security ----------
  {
    slug: "reset-password", topic: "security", title: "Reset or change your password",
    sum: "Forgot your password, or want a new one? Here's how.",
    sections: [
      { id: "forgot", h: "If you forgot your password", body: [
        { steps: ["On the Sign in screen, tap **Forgot password?**", "Enter the email address on your account.", "Open the email from Goozio and follow the link to choose a new password. The link only works for a short time."] },
        { p: "Didn't get the email? Check your spam folder, then tap **Chat with us** and choose **Forgot password**." },
      ] },
      { id: "change", h: "Change your password", body: [
        { steps: [SETTINGS, "Tap **Security and privacy**, then **Password**.", "Enter your new password, then save."] },
      ] },
      { id: "strong", h: "Tips for a strong password", body: [
        { list: [
          "Use 12 characters or more.",
          "Mix uppercase and lowercase letters, numbers and symbols.",
          "Don't reuse a password from another website or app.",
          "Avoid personal details such as your name, birthday or phone number.",
        ] },
      ] },
    ],
  },
  {
    slug: "account-safety", topic: "security", title: "Keep your account secure",
    sum: "Security status, two-step verification, devices and alerts.",
    sections: [
      { id: "status", h: "Run a security check", body: [
        { p: "Security status shows how well your account is protected and what you can improve." },
        { steps: [SETTINGS, "Tap **Security and privacy**, then **Security status**.", "Follow the suggestions for any item that isn't complete."] },
      ] },
      { id: "steps", h: "Recommended steps", body: [
        { list: [
          "**Add a phone number and email** in Personal details, so you have more than one way to recover your account.",
          "**Use a strong, unique password.** See [Reset or change your password](/help/reset-password).",
          "**Turn on two-factor authentication.** See [Two-factor authentication](/help/two-step).",
          "**Review your active sessions** and sign out of devices you don't recognize. See [Manage your devices](/help/devices).",
          "**Add trusted contacts** who can help confirm your identity if you lose access.",
        ] },
      ] },
      { id: "never", h: "Goozio will never ask for your password", body: [
        { p: "Our team will never ask for your password or a login code in a message, email or phone call. Don't share them with anyone, even if they say they work for Goozio." },
      ] },
    ],
  },
  {
    slug: "two-step", topic: "security", title: "Two-factor authentication (2FA)",
    sum: "Add a second step when you log in, using an authenticator app.",
    sections: [
      { id: "what", h: "How it works", body: [
        { p: "With two-factor authentication on, logging in needs your password and a 6-digit code. Even if someone learns your password, they can't get in without the code." },
      ] },
      { id: "on", h: "Turn it on with an authenticator app", body: [
        { steps: [
          SETTINGS,
          "Tap **Security and privacy**, then **Two-factor authentication (2FA)**.",
          "Choose **Authenticator app**. Scan the QR code, or tap **Copy key** and paste it into your authenticator app.",
          "Enter the 6-digit code the app shows to finish.",
        ] },
        { tip: "Codes by email and text message (SMS) are coming soon. They'll appear on the same screen when they're available." },
      ] },
      { id: "lost", h: "Lost access to your authenticator?", body: [
        { p: "Tap **Chat with us** and choose **Lost phone or number**. We'll ask for proof that the account is yours before we turn off two-factor authentication." },
      ] },
    ],
  },
  {
    slug: "devices", topic: "security", title: "Manage your devices and alerts",
    sum: "See where you're logged in and sign out of devices you don't use.",
    sections: [
      { id: "sessions", h: "Active sessions", body: [
        { steps: [SETTINGS, "Tap **Security and privacy**, then **Active sessions**.", "Review the list. Sign out of any device you don't recognize, then change your password."] },
      ] },
      { id: "alerts", h: "Security alerts", body: [
        { p: "Security alerts lists new logins and important account changes from the last 7 days. Find it under **Security and privacy** > **Security alerts**, or tap the Security alerts card in the [Help Center](/help)." },
      ] },
      { id: "save", h: "Save login info", body: [
        { p: "Under **Security and privacy** you can choose whether this device stays logged in. Turn it off on shared or public devices." },
      ] },
    ],
  },
  {
    slug: "account-recovery", topic: "security", title: "Recover a hacked or lost account",
    sum: "Steps to take if someone else got into your account or you can't log in.",
    sections: [
      { id: "now", h: "If you can still log in", body: [
        { steps: [
          "Change your password right away (**Security and privacy** > **Password**).",
          "Open **Active sessions** and sign out of every device you don't recognize.",
          "Check your email and phone number in **Personal details** and correct anything that was changed.",
          "Turn on [two-factor authentication](/help/two-step).",
        ] },
      ] },
      { id: "locked", h: "If you can't log in", body: [
        { steps: ["Try [resetting your password](/help/reset-password) first.", "If that doesn't work, open the [Help Center](/help) and tap **Chat with us**.", "Choose **Account hacked**, then tell us which email the account used and what changed."] },
        { p: "We'll verify that the account is yours, which may include asking for a photo of your ID, then help you get back in. Your trusted contacts may also help confirm your identity." },
      ] },
    ],
  },

  // ---------- Posting ----------
  {
    slug: "post", topic: "posting", title: "Share a photo or video",
    sum: "Post from your camera or gallery, add a caption, sound and stickers.",
    sections: [
      { id: "new", h: "Create a post", body: [
        { steps: [
          "Tap the **+** in the middle of the bottom bar.",
          "Choose **Camera** to take a photo or record, or **Gallery** to pick from your device.",
          "Edit your post: add text, stickers, a sound or a filter.",
          "Write a caption and add hashtags if you like, then share.",
        ] },
        { list: ["Videos in posts can be up to 3 minutes. Longer videos can be cut in the editor.", "Photos and videos are resized automatically so they load quickly."] },
      ] },
      { id: "camera", h: "Camera access", body: [
        { p: "Goozio needs your permission to use the camera. If you blocked it, allow camera access for goozio.com in your browser or phone settings, then tap **Try again**." },
      ] },
      { id: "manage", h: "Edit, archive or delete a post", body: [
        { steps: ["Open the post on your page, or press and hold it in your grid.", "Tap **⋯** (More options).", "Choose **Edit caption**, **Archive** or **Delete**."] },
        { tip: "Archive hides a post from your page without deleting it. Find archived posts in ☰ Menu > **Archive**." },
      ] },
    ],
  },
  {
    slug: "quick", topic: "posting", title: "Quick",
    sum: "Share a photo or video that disappears after 24 hours.",
    sections: [
      { id: "add", h: "Add to your Quick", body: [
        { steps: ["Go to your page.", "Tap the small **+** on the corner of your profile picture.", "Pick a photo or a video (up to 30 seconds) and share."] },
        { p: "A colored ring appears around your profile picture while your Quick is live. People tap your picture to watch it. Quick posts disappear after 24 hours." },
      ] },
      { id: "post", h: "Add one of your posts to your Quick", body: [
        { steps: ["Open the post on your page.", "Tap **⋯** (More options) or the **Share** button.", "Tap **Add to Quick**. Your Quick opens so you can see it."] },
      ] },
      { id: "delete", h: "Delete a Quick post", body: [
        { steps: ["Tap your profile picture to open your Quick.", "Tap **Delete**."] },
      ] },
    ],
  },
  {
    slug: "clips-explore", topic: "posting", title: "Clips and Explore",
    sum: "How videos and posts from businesses are shown to you.",
    sections: [
      { id: "clips", h: "Clips", body: [
        { p: "Clips is a full-screen feed of short videos from businesses. Swipe up for the next one. Open it with the play icon in the bottom bar." },
      ] },
      { id: "explore", h: "Explore", body: [
        { p: "Explore shows posts from businesses as a grid. Tap a post to open it, or tap the business name to open their page." },
      ] },
      { id: "why", h: "Why you see what you see", body: [
        { list: [
          "Businesses near you are shown first, if you allowed location.",
          "Service types you open more often appear more.",
          "Posts you've already seen move further down.",
        ] },
      ] },
    ],
  },

  // ---------- Business ----------
  {
    slug: "business-profile", topic: "business", title: "Set up your business profile",
    sum: "Make your page easy for customers to find and contact.",
    sections: [
      { id: "complete", h: "Complete your profile", body: [
        { list: [
          "Add a clear profile picture or logo.",
          "Fill in **Business details**: name, service type, contact options and address.",
          "Add **Where do you work?** so customers nearby can find you.",
          "Post photos and short videos of your work regularly.",
        ] },
      ] },
      { id: "found", h: "How customers find you", body: [
        { p: "Customers find businesses through Search, Explore and Clips. Businesses close to the customer are shown first, so an accurate address or service area helps." },
      ] },
      { id: "helpers", h: "Let your team help", body: [
        { p: "Under **Security and privacy** > **Delegated access**, you can invite someone to help manage your account with a set role, without sharing your password. You can remove their access at any time." },
      ] },
    ],
  },

  // ---------- Privacy ----------
  {
    slug: "privacy-basics", topic: "privacy", title: "Who can see your information",
    sum: "What's public on Goozio and what stays private.",
    sections: [
      { id: "public", h: "Visible to others", body: [
        { list: ["Your profile name, profile picture and bio.", "Your posts, Quick posts, clips and reposts.", "Business pages: business name, service type, contact options and address you add.", "Comments and reviews you write."] },
      ] },
      { id: "private", h: "Kept private", body: [
        { list: ["Your email address, phone number and password.", "Your devices, sign-ins and security settings.", "Your saved items and support conversations.", "Your exact location."] },
      ] },
      { id: "controls", h: "Your privacy controls", body: [
        { p: "Find all your privacy choices in ☰ Menu > **Settings and privacy** > **Privacy center**. Read the full [Privacy Policy](/privacy)." },
      ] },
    ],
  },
  {
    slug: "location-contacts", topic: "privacy", title: "Location and contacts",
    sum: "How Goozio uses your location and contacts, and how to turn them off.",
    sections: [
      { id: "loc", h: "Location", body: [
        { p: "If you allow it, Goozio uses your location to show businesses near you and to show business posts to people nearby. Without permission, we use an approximate area based on your internet connection." },
        { steps: [SETTINGS, "Tap **Contacts and location**.", "Tap **Location** to turn it on."] },
        { p: "To turn location off, block location for goozio.com in your browser or phone settings." },
      ] },
      { id: "contacts", h: "Contacts", body: [
        { p: "You can choose contacts to find people you know on Goozio. Contacts are stored as secure codes, not readable names or numbers, and you can remove them at any time in **Contacts and location**." },
      ] },
    ],
  },
  {
    slug: "app-settings", topic: "privacy", title: "Language, accessibility and data",
    sum: "Change the app language, text size, data saver and storage.",
    sections: [
      { id: "lang", h: "Language", body: [
        { p: "☰ Menu > **Settings and privacy** > **Language**. Pick from more than 130 languages. Screens are translated automatically, so some wording may not be perfect." },
      ] },
      { id: "a11y", h: "Accessibility", body: [
        { p: "Under **Accessibility** you can make text larger or bold, increase contrast and reduce motion. These choices are saved on this device." },
      ] },
      { id: "data", h: "Data saver and storage", body: [
        { p: "**Data saver** loads videos only when you play them. **Free up space** clears saved files and drafts stored on this device." },
      ] },
    ],
  },

  // ---------- Safety and reporting ----------
  {
    slug: "report-problem", topic: "safety", title: "Report a problem",
    sum: "Report a post, a page, copyright infringement or a technical issue.",
    sections: [
      { id: "know", h: "Important to know", body: [
        { list: [
          "We don't tell the person you reported who reported them. We may share information when the law requires it.",
          "Only Goozio's support team handles reports. We will never ask for your password.",
          "You may be asked to add screenshots or files, depending on the issue.",
        ] },
      ] },
      { id: "content", h: "Report a post, clip or page", body: [
        { steps: ["Open the post or clip, tap **Share**, then **Copy link**.", SETTINGS, "Tap **Security and privacy**, then **Report a problem**.", "Choose the reason, paste the link, add details and send."] },
        { p: "You'll get a report number. To report a shared sound, tap the **⚑** flag next to it in the sound list." },
      ] },
      { id: "tech", h: "Report a technical problem", body: [
        { steps: ["Open the [Help Center](/help) and tap **Chat with us**.", "Choose **Posting problem** or **Report a problem**.", "Tell us what happened and which phone or browser you use."] },
      ] },
    ],
  },
  {
    slug: "copyright", topic: "safety", title: "Copyright and trademark",
    sum: "Report content that uses your work, or appeal a removal.",
    sections: [
      { id: "report", h: "Report your work", body: [
        { p: "If someone posted your photo, video, music or brand without permission, use **Report a problem** and choose **Copyright infringement** or **Trademark infringement**. Full details are in our [Copyright policy](/copyright)." },
      ] },
      { id: "appeal", h: "If your post was removed", body: [
        { p: "If you believe your post was removed by mistake, tap **Chat with us** and choose **Copyright appeal**. Include the report number and proof that you own the content or have permission to use it." },
      ] },
      { id: "repeat", h: "Repeat infringement", body: [
        { p: "Accounts that repeatedly post content they don't have rights to may be restricted or disabled." },
      ] },
    ],
  },
  {
    slug: "safety-center", topic: "safety", title: "Safety center",
    sum: "Tools and tips to stay safe and respectful on Goozio.",
    sections: [
      { id: "tools", h: "Safety tools", body: [
        { list: [
          "**Report a problem:** tell us about harmful posts, pages or comments.",
          "**Adults only:** every account gives a date of birth, and only people 18 and over can use Goozio.",
          "**Trusted contacts:** people who can help confirm it's you during account recovery.",
          "**Delegated access:** let others help with your account without sharing your password.",
        ] },
      ] },
      { id: "biz", h: "Dealing with businesses", body: [
        { list: [
          "Goozio doesn't provide the services businesses offer. Confirm prices, availability and details directly with the business.",
          "Be careful with requests to pay outside trusted methods, or to send personal or financial information.",
          "Leave honest reviews based on a real experience.",
        ] },
      ] },
      { id: "rules", h: "Our rules", body: [
        { p: "Read our [Community Guidelines](/guidelines) to learn what's allowed on Goozio and what happens when the rules are broken." },
      ] },
    ],
  },
  {
    slug: "live", topic: "live", title: "Going live (coming soon)", soon: true,
    sum: "Live video isn't available yet. Here's what to expect.",
    sections: [
      { id: "soon", h: "Coming soon", body: [
        { p: "Live video is not available on Goozio yet. When it launches, eligible accounts will be able to stream video in real time and chat with viewers." },
      ] },
      { id: "rules", h: "Rules for live video", body: [
        { p: "Everything you show and say on live must follow our [Live Policy](/live-policy) and [Community Guidelines](/guidelines). You can read the Live Policy now, before the feature arrives." },
      ] },
    ],
  },
];

export const TOPICS: { id: string; title: string; icon: string }[] = [
  { id: "account", title: "Account", icon: "people" },
  { id: "security", title: "Login and security", icon: "shield" },
  { id: "posting", title: "Posts, Quick and clips", icon: "app" },
  { id: "business", title: "Business profiles", icon: "contacts" },
  { id: "privacy", title: "Privacy and data", icon: "lock" },
  { id: "safety", title: "Safety and reporting", icon: "flag" },
  { id: "live", title: "Live", icon: "eye" },
];

export const FAQ = ["report-problem", "account-status", "reset-password", "account-safety", "account-recovery", "deactivate-delete"];

export const article = (slug: string) => ARTICLES.find((a) => a.slug === slug);

// Plain text of an article, used by the Help Center search.
export const plain = (a: Article) =>
  [a.title, a.sum, ...a.sections.flatMap((s) => [s.h, ...s.body.flatMap((b) => ("p" in b ? [b.p] : "tip" in b ? [b.tip] : "steps" in b ? b.steps : b.list))])]
    .join(" ")
    .replace(/\*\*|\[|\]\([^)]*\)/g, "");

// Switches for whole features.
// Promotions (Promote page, "Sponsored" labels, paid placement) are hidden for now,
// while Meta reviews the Instagram/Facebook connection. Set to true to bring it all back.
export const PROMOTIONS_ON = false;

// View/play counts on posts: only the business owner sees them for now.
// Set to true to show them to everyone again.
export const VIEWS_PUBLIC = false;

// Owners seeing view/play counts on their own posts. Off for now (Dec 17, user asked); set true to bring back.
export const VIEWS_OWNER = false;

// Live video (Go Live, watching lives, "Live now" in Explore). Off until the owner says yes and the
// video service (Cloudflare Stream) is connected: env CF_ACCOUNT_ID + CF_STREAM_TOKEN on Vercel.
export const LIVE_ON = true;

// Members who joined before dates of birth were asked for must add theirs once
// (a one-time screen, /birthday) before opening their page. Set false to only ask new sign ups.
export const DOB_ASK_EXISTING = true;

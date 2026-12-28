// Icons for the business page tab row (Photos, Contact, Reviews, Reposts, Saved).
const s = { viewBox: "0 0 24 24", width: 18, height: 18, "aria-hidden": true } as const;
const line = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinejoin: "round", strokeLinecap: "round" } as const;

export const TAB_ICONS = {
  photos: <svg {...s} fill="currentColor"><path d="M3 3h5v5H3zM9.5 3h5v5h-5zM16 3h5v5h-5zM3 9.5h5v5H3zM9.5 9.5h5v5h-5zM16 9.5h5v5h-5zM3 16h5v5H3zM9.5 16h5v5h-5zM16 16h5v5h-5z" /></svg>,
  contact: <svg {...s} {...line}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>,
  reviews: <svg {...s} {...line}><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" /></svg>,
  reposts: <svg {...s} {...line}><path d="M4 11V9a3 3 0 0 1 3-3h12" /><path d="m16 3 3 3-3 3" /><path d="M20 13v2a3 3 0 0 1-3 3H5" /><path d="m8 21-3-3 3-3" /></svg>,
  saved: <svg {...s} {...line}><path d="M6 3h12v18l-6-4.5L6 21z" /></svg>,
  likes: <svg {...s} {...line}><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>,
  drafts: <svg {...s} {...line}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /><path d="M9 13h6M9 17h4" /></svg>,
  places: <svg {...s} {...line}><path d="M12 21s-6-5.3-6-11a6 6 0 0 1 12 0c0 5.7-6 11-6 11z" /><circle cx="12" cy="10" r="2.2" /></svg>,
};

export function profileTabs(isOwner: boolean) {
  return [
    { key: "photos", label: "Posts", icon: TAB_ICONS.photos },
    ...(isOwner ? [{ key: "likes", label: "Likes", icon: <LikeHeart /> }] : []),
    { key: "reviews", label: "Reviews", icon: TAB_ICONS.reviews },
    { key: "reposts", label: "Reposts", icon: TAB_ICONS.reposts },
    ...(isOwner ? [{ key: "saved", label: "Saved", icon: TAB_ICONS.saved }] : []),
  ];
}

// The Likes tab: a filled heart in the brand gradient, no word.
export function LikeHeart() {
  return (
    <svg className="mp-heart" width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id="mpHeartGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4c3a99" />
          <stop offset=".55" stopColor="#8a3fb8" />
          <stop offset="1" stopColor="#d0468f" />
        </linearGradient>
      </defs>
      <path d="M12 21.2c-.3 0-.6-.1-.8-.3C8.6 18.8 2.5 14.6 2.5 9.1 2.5 6 4.9 3.6 7.9 3.6c1.7 0 3.2.8 4.1 2.1.9-1.3 2.4-2.1 4.1-2.1 3 0 5.4 2.4 5.4 5.5 0 5.5-6.1 9.7-8.7 11.8-.2.2-.5.3-.8.3z" fill="url(#mpHeartGrad)" />
      <path d="M7.4 6.6c-1.3.2-2.3 1.3-2.4 2.6" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

import QRCode from "qrcode";
import { siteUrl, whereText, type Business } from "@/lib/data";
import ProfileButtons from "./ProfileButtons";
import { profileTabs } from "./tabIcons";

// The top of a business profile, centered like the personal page: picture (with
// stories), name, category, numbers card, bio, website and address, then the buttons.
export default async function ProfileTop({
  biz,
  picture,
  photoCount,
  rating,
  reviewCount,
  isOwner,
  sponsored = false,
  saved = null,
}: {
  biz: Business;
  picture: React.ReactNode;
  photoCount: number;
  rating: number | null;
  reviewCount: number;
  isOwner: boolean;
  sponsored?: boolean;
  saved?: boolean | null;
}) {
  const profileUrl = `${siteUrl()}/b/${biz.slug}`;
  const qr = await QRCode.toString(profileUrl, { type: "svg", margin: 1, color: { dark: "#0d0b12", light: "#ffffff" } });
  // Full address (anywhere in the world) when they chose to show it, else only the town.
  const street = biz.show_address && (biz.address || biz.street) ? true : null;
  const address = whereText(biz, biz.show_address);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(street ? address : `${biz.name} ${address}`)}`;
  const site = biz.website?.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

  const reviewLabel = reviewCount === 1 ? "Review" : "Reviews";
  return (
    <div className="mp mp-biz">
      <div className="mp-glow" aria-hidden="true" />
      <div className="mp-pic">{picture}</div>
      <h1 className="mp-name">
        {biz.name}
        {sponsored && <span className="spon">Sponsored</span>}
      </h1>
      {biz.category && (
        <p className="mp-tag">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M4 9 5.5 4h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6" /></svg>
          {biz.category}
        </p>
      )}
      <ul className="mp-stats">
        <li><a href="#photos"><b>{photoCount}</b><span>{photoCount === 1 ? "Post" : "Posts"}</span></a></li>
        <li><a href="#reviews"><b>{reviewCount}</b><span>{reviewLabel}</span></a></li>
        <li><a href="#reviews"><b>{rating ? <>{rating.toFixed(1)}<i className="igp-star">★</i></> : "–"}</b><span>Rating</span></a></li>
      </ul>
      {biz.description ? (
        <p className="mp-bio">{biz.description}</p>
      ) : (
        isOwner && <p className="mp-bio muted">Add a bio so customers know what you do. Tap Edit profile.</p>
      )}
      {(site || address) && (
        <div className="mp-meta">
          {site && (
            <a className="mp-chip" href={biz.website!} target="_blank" rel="noopener nofollow">
              <span aria-hidden="true">🔗</span> {site}
            </a>
          )}
          {address && (
            <a className="mp-chip" href={mapsUrl} target="_blank" rel="noopener">
              <span aria-hidden="true">📍</span> {address}
              {!street && biz.service_area ? ` · Serves ${biz.service_area}` : ""}
            </a>
          )}
        </div>
      )}
      {!isOwner && !biz.personal && (
        <div className="mp-rev">
          <div className="mp-rev-t">
            <b>Rate and review</b>
            <span>Tap a star to share your experience with {biz.name}.</span>
          </div>
          <div className="mp-rev-stars">
            {[1, 2, 3, 4, 5].map((n) => (
              <a key={n} href={`/b/${biz.slug}/review?stars=${n}`} aria-label={`Rate ${n} star${n > 1 ? "s" : ""}`}>
                <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z" /></svg>
              </a>
            ))}
          </div>
          <a className="mp-rev-b" href={`/b/${biz.slug}/review`}>Write a review</a>
        </div>
      )}
      <ProfileButtons
        tabs={profileTabs(isOwner)}
        isOwner={isOwner}
        saved={saved}
        profileUrl={profileUrl}
        qr={qr}
        info={{
          id: biz.id,
          name: biz.name,
          category: biz.category,
          description: biz.description,
          website: biz.website,
          phone: biz.phone,
          contact_email: biz.contact_email,
          street: biz.street,
          city: biz.city,
          state: biz.state,
          zip: biz.zip,
          address: biz.address ?? null,
          country: biz.country ?? null,
          lat: biz.lat ?? null,
          lng: biz.lng ?? null,
          show_address: biz.show_address,
          logo_url: biz.logo_url,
          logo_focus: biz.logo_focus,
          cover_url: biz.cover_url,
          cover_focus: biz.cover_focus,
        }}
      />
    </div>
  );
}

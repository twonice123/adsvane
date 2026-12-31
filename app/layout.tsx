import type { Metadata, Viewport } from "next";
import { PROMOTIONS_ON } from "@/lib/flags";
import Link from "next/link";
import "./globals.css";
import { siteUrl } from "@/lib/data";
import { Suspense } from "react";
import AccountBar from "./components/AccountBar";
import NavProgress from "./components/NavProgress";
import { PREFS_SCRIPT } from "@/lib/prefs";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Goozio: find local businesses near you", template: "%s · Goozio" },
  description: "Find trusted local businesses, read real reviews from customers, and get featured places near you.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0d0b12" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />
      </head>
      <body>
        <Suspense fallback={null}>
          <NavProgress />
        </Suspense>
        <header className="bar">
          <div className="wrap">
            <Link href="/" className="logo notranslate" translate="no">
              Goo<span>zio</span>
            </Link>
            <AccountBar />
          </div>
        </header>
        <main>{children}</main>
        <footer>
          <div className="wrap">
            Goozio · Free listings for local businesses.{PROMOTIONS_ON && " Paid placements are always labeled Sponsored."} · <a href="/privacy">Privacy</a> · <a href="/copyright">Copyright</a> · <a href="/terms">Terms</a>
          </div>
        </footer>
      </body>
    </html>
  );
}

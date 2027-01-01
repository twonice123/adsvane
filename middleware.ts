import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { KEEP_COOKIE, keepOpts } from "@/lib/supabase/keep";
import { DOB_ASK_EXISTING } from "@/lib/flags";

// Keeps the owner's sign-in fresh and guards the dashboard.
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(toSet) {
          toSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          const keep = request.cookies.get(KEEP_COOKIE)?.value !== "0";
          toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, keepOpts(keep, value, options)));
        },
      },
    }
  );
  // Checks the sign-in token locally when possible (fast), and refreshes it when it has expired.
  const { data } = await supabase.auth.getClaims().catch(() => ({ data: null }));
  const user = data?.claims?.sub ? { id: String(data.claims.sub) } : null;

  const path = request.nextUrl.pathname;
  const guarded = path.startsWith("/dashboard") || path === "/me" || path === "/notifications" || path === "/archive" || path.startsWith("/settings") || path.startsWith("/support") || path.startsWith("/access/");
  // Customers create a free account before they search or open business pages.
  // (Review links from a shop's QR code stay open.)
  const browse = path === "/find" || path === "/explore" || path === "/clips" || (path.startsWith("/b/") && !path.endsWith("/review")) || path.startsWith("/u/");
  if (!user && browse) {
    const url = request.nextUrl.clone();
    url.pathname = "/join";
    url.search = "";
    url.searchParams.set("next", path + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  if (!user && guarded) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    if (path !== "/dashboard" && !path.startsWith("/dashboard/")) url.searchParams.set("who", "member");
    url.searchParams.set("next", path + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  // A device that was removed in Settings > Your devices is logged out right away.
  const sid = data?.claims?.session_id ? String(data.claims.session_id) : "";
  if (user && sid && (guarded || browse)) {
    const { data: gone } = await supabase.from("revoked_sessions").select("session_id").eq("session_id", sid).maybeSingle();
    if (gone) {
      await supabase.auth.signOut({ scope: "local" }).catch(() => null);
      const url = request.nextUrl.clone();
      url.pathname = "/";
      url.search = "";
      const r = NextResponse.redirect(url);
      response.cookies.getAll().forEach((c) => r.cookies.set(c));
      request.cookies.getAll().filter((c) => c.name.startsWith("sb-")).forEach((c) => r.cookies.set(c.name, "", { maxAge: 0, path: "/" }));
      return r;
    }
  }
  // 2-step by email: this login still needs the 6-digit code from the email.
  if (user && sid && (guarded || browse || path === "/")) {
    const { data: waiting } = await supabase.rpc("login_code_pending");
    if (waiting === true) {
      const url = request.nextUrl.clone();
      url.pathname = "/verify-code";
      url.search = "";
      if (path !== "/") url.searchParams.set("next", path + request.nextUrl.search);
      const r = NextResponse.redirect(url);
      response.cookies.getAll().forEach((c) => r.cookies.set(c));
      return r;
    }
  }
  // Two-step login is on: ask for the 6-digit code before anything private.
  if (user && guarded) {
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel().catch(() => ({ data: null }));
    if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
      const url = request.nextUrl.clone();
      url.pathname = "/mfa";
      url.search = "";
      url.searchParams.set("next", path + request.nextUrl.search);
      const r = NextResponse.redirect(url);
      response.cookies.getAll().forEach((c) => r.cookies.set(c));
      return r;
    }
  }
  // Every account needs a date of birth, and Goozio is for adults only.
  // Under 18: the account is disabled (/disabled) and can only reach Help & support to appeal.
  // No date of birth yet (joined before it was asked): add it once (/birthday).
  // The gz_dob cookie (this member's id) skips the check for 12 hours once all is fine.
  if (user && (guarded || browse || path === "/") && !path.startsWith("/support") && request.cookies.get("gz_dob")?.value !== user.id) {
    const [{ data: dob, error: dobErr }, { data: off }] = await Promise.all([
      supabase.from("birthdates").select("user_id").eq("user_id", user.id).maybeSingle(),
      supabase.from("account_disabled").select("user_id").eq("user_id", user.id).is("restored_at", null).maybeSingle(),
    ]);
    const to = off ? "/disabled" : !dob && !dobErr && DOB_ASK_EXISTING ? "/birthday" : "";
    if (to) {
      const url = request.nextUrl.clone();
      url.pathname = to;
      url.search = "";
      if (to === "/birthday" && path !== "/") url.searchParams.set("next", path + request.nextUrl.search);
      const r = NextResponse.redirect(url);
      response.cookies.getAll().forEach((c) => r.cookies.set(c));
      return r;
    }
    if (dob) response.cookies.set("gz_dob", user.id, { path: "/", maxAge: 60 * 60 * 12, sameSite: "lax", httpOnly: true, secure: true });
  }
  // "Add your business" for an owner with one business: go straight to it, skipping a page.
  if (user && path === "/dashboard") {
    const { data: rows } = await supabase.from("businesses").select("id").eq("owner_id", user.id).limit(2);
    if (rows?.length === 1) {
      const url = request.nextUrl.clone();
      url.pathname = `/dashboard/${rows[0].id}`;
      url.search = request.nextUrl.searchParams.get("post") === "1" ? "?post=1" : "";
      const r = NextResponse.redirect(url);
      response.cookies.getAll().forEach((c) => r.cookies.set(c));
      return r;
    }
  }
  return response;
}

export const config = {
  matcher: ["/", "/dashboard/:path*", "/me", "/find", "/explore", "/clips", "/b/:path*", "/u/:path*", "/notifications", "/archive", "/settings", "/settings/:path*", "/access/:path*", "/support/:path*", "/login", "/auth/:path*"],
};

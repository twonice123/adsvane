import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { KEEP_COOKIE, keepOpts } from "./keep";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(toSet) {
          try {
            const keep = cookieStore.get(KEEP_COOKIE)?.value !== "0";
            toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, keepOpts(keep, value, options)));
          } catch {
            // Called from a Server Component: the middleware refreshes the session instead.
          }
        },
      },
    }
  );
}

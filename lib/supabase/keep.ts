// "Save login info" switch. When it's off (cookie gz_keep=0), sign-in cookies are
// kept only until the browser is closed, so the next visit asks to log in again.
export const KEEP_COOKIE = "gz_keep";

type Opts = { maxAge?: number; expires?: Date | string | number } & Record<string, unknown>;

export function keepOpts<T extends Opts | undefined>(keep: boolean, value: string, options: T): T {
  if (keep || !options || !value || options.maxAge === 0) return options;
  const o = { ...options };
  delete o.maxAge;
  delete o.expires;
  return o as T;
}

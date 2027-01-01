// Date of birth: you must be at least this old to have a Goozio account (adults only).
// Change it here AND in the database function public.min_age() (migration birthdates).
export const MIN_AGE = 18;

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// "YYYY-MM-DD" from the three boxes, or "" when the date doesn't exist (e.g. February 30).
export function toIso(y: string | number, m: string | number, d: string | number) {
  const Y = Number(y), M = Number(m), D = Number(d);
  if (!Y || !M || !D) return "";
  const t = new Date(Date.UTC(Y, M - 1, D));
  if (t.getUTCFullYear() !== Y || t.getUTCMonth() !== M - 1 || t.getUTCDate() !== D) return "";
  return `${Y}-${String(M).padStart(2, "0")}-${String(D).padStart(2, "0")}`;
}

export function ageOn(iso: string, now = new Date()) {
  const [Y, M, D] = iso.split("-").map(Number);
  let a = now.getFullYear() - Y;
  if (now.getMonth() + 1 < M || (now.getMonth() + 1 === M && now.getDate() < D)) a--;
  return a;
}

// Is it a real date? Returns an error message, or "".
export function birthFormatError(iso: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "Select your date of birth.";
  const [Y] = iso.split("-").map(Number);
  if (Y < 1900 || iso > new Date().toISOString().slice(0, 10)) return "Enter a valid date of birth.";
  return "";
}

export const tooYoung = (iso: string) => ageOn(iso) < MIN_AGE;
export const TOO_YOUNG_MSG = `Sorry, Goozio is only for adults. You must be at least ${MIN_AGE} years old to create an account.`;

// For new accounts: a real date AND old enough. Returns an error message, or "".
export function birthError(iso: string) {
  return birthFormatError(iso) || (tooYoung(iso) ? TOO_YOUNG_MSG : "");
}

// "March 4, 1995"
export function showBirth(iso: string) {
  const [Y, M, D] = iso.split("-").map(Number);
  return `${MONTHS[M - 1]} ${D}, ${Y}`;
}

export function dbBirthError(msg: string) {
    if (/Already set/.test(msg)) return "Your date of birth is already saved. To correct it, contact Help & support.";
  if (/Invalid/.test(msg)) return "Enter a valid date of birth.";
  return "Couldn't save your date of birth. Please try again.";
}

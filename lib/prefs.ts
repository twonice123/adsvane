// Device settings kept in cookies so they apply before the page shows:
// gz_lang (app language), gz_a11y (accessibility, dot-separated), gz_ds (data saver).
const YEAR = 60 * 60 * 24 * 365;

export function readCookie(name: string): string {
  if (typeof document === "undefined") return "";
  const m = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return m ? decodeURIComponent(m[1]) : "";
}

export function writeCookie(name: string, value: string, maxAge = YEAR) {
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
}

// Translation reads Google's "googtrans" cookie. It may also have been saved on the parent domain.
function clearGoogTrans() {
  const host = location.hostname;
  const parts = host.split(".");
  const domains = ["", host, "." + host];
  if (parts.length > 2) domains.push("." + parts.slice(-2).join("."));
  for (const d of domains) document.cookie = `googtrans=; Path=/; Max-Age=0${d ? `; Domain=${d}` : ""}`;
}

export function setLanguage(code: string) {
  clearGoogTrans();
  if (code === "en") {
    writeCookie("gz_lang", "", 0);
  } else {
    writeCookie("gz_lang", code);
    document.cookie = `googtrans=/en/${code}; Path=/; Max-Age=${YEAR}; SameSite=Lax`;
  }
}

export type A11y = { size: "" | "lg" | "xl"; bold: boolean; still: boolean; contrast: boolean };

export function readA11y(): A11y {
  const set = new Set(readCookie("gz_a11y").split(".").filter(Boolean));
  return { size: set.has("xl") ? "xl" : set.has("lg") ? "lg" : "", bold: set.has("bold"), still: set.has("still"), contrast: set.has("contrast") };
}

export function saveA11y(a: A11y) {
  const list = [a.size, a.bold && "bold", a.still && "still", a.contrast && "contrast"].filter(Boolean) as string[];
  const h = document.documentElement;
  for (const c of ["lg", "xl", "bold", "still", "contrast"]) h.classList.toggle(`a-${c}`, list.includes(c));
  writeCookie("gz_a11y", list.join("."), list.length ? YEAR : 0);
}

export function dataSaverOn() {
  return typeof document !== "undefined" && document.documentElement.classList.contains("ds");
}

export function setDataSaver(on: boolean) {
  document.documentElement.classList.toggle("ds", on);
  writeCookie("gz_ds", on ? "1" : "", on ? YEAR : 0);
}

// Runs in <head> before the page shows: applies the saved settings and, for a language
// other than English, loads automatic translation for every screen.
export const PREFS_SCRIPT = `(function(){try{
var c=document.cookie,h=document.documentElement;
function g(n){var m=c.match(new RegExp('(?:^|;\\\\s*)'+n+'=([^;]*)'));return m?decodeURIComponent(m[1]):''}
g('gz_a11y').split('.').forEach(function(x){if(x)h.classList.add('a-'+x)});
if(g('gz_ds')==='1')h.classList.add('ds');
var l=g('gz_lang');
if(!l||l==='en')return;
h.classList.add('tr');
if(g('googtrans')!=='/en/'+l)document.cookie='googtrans=/en/'+l+'; Path=/; Max-Age=31536000; SameSite=Lax';
var rc=Node.prototype.removeChild;Node.prototype.removeChild=function(n){if(n.parentNode!==this)return n;return rc.apply(this,arguments)};
var ib=Node.prototype.insertBefore;Node.prototype.insertBefore=function(n,r){if(r&&r.parentNode!==this)return ib.call(this,n,null);return ib.apply(this,arguments)};
window.gzTr=function(){new google.translate.TranslateElement({pageLanguage:'en',autoDisplay:false},'gz_tr')};
window.addEventListener('load',function(){var d=document.createElement('div');d.id='gz_tr';d.style.display='none';document.body.appendChild(d);var s=document.createElement('script');s.src='https://translate.googleapis.com/translate_a/element.js?cb=gzTr';s.async=true;document.body.appendChild(s)});
}catch(e){}})();`;

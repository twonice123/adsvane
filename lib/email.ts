// Sending email from Goozio (login codes, and more later).
// Works once an email provider is connected: set RESEND_API_KEY and EMAIL_FROM
// (for example "Goozio <no-reply@goozio.com>") in Vercel.
export function emailReady() {
  return !!process.env.RESEND_API_KEY && !!process.env.EMAIL_FROM;
}

export async function sendEmail(to: string, subject: string, html: string, text: string): Promise<boolean> {
  if (!emailReady()) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, html, text }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

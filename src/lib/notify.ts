import { getSiteContent } from "./content";

/**
 * Emails the site owner when someone uses the contact form, through Resend's
 * free tier (RESEND_API_KEY). Without a key nothing is sent and the message is
 * still in Admin → Messages. A failure here never fails the visitor's send.
 *
 * On the free tier without a verified domain, Resend only delivers to the
 * address the Resend account was created with, so sign up with the inbox that
 * should receive messages (or set CONTACT_TO_EMAIL to that address).
 */
export async function notifyOwner(m: { name: string; email: string; subject: string; message: string }): Promise<boolean> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return false;
  try {
    const to = process.env.CONTACT_TO_EMAIL?.trim() || (await getSiteContent()).socials.email;
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        // Resend's shared sender; works without owning a domain.
        from: "Portfolio contact form <onboarding@resend.dev>",
        to: [to],
        // Replying in the mail app answers the visitor, not Resend.
        reply_to: m.email,
        subject: `New message from ${m.name}${m.subject ? `: ${m.subject}` : ""}`.slice(0, 200),
        text: `${m.message}\n\n— ${m.name} <${m.email}>\nSent from the contact form on your portfolio. It is also saved in Admin → Messages.`,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error("[contact] notification email was refused:", res.status, (await res.text()).slice(0, 300));
      return false;
    }
    return true;
  } catch (err) {
    console.error("[contact] notification email failed:", err);
    return false;
  }
}

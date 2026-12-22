"use server";

import { headers } from "next/headers";
import { and, eq, gt, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, hasDatabase } from "@/db";
import { contactMessages } from "@/db/schema";
import { clientIp } from "@/lib/auth/rate-limit";
import { notifyOwner } from "@/lib/notify";

/**
 * The public contact form. Anyone can call this, so it validates everything,
 * limits how many messages one address (and the site as a whole) can send, and
 * only ever inserts a row; reading and deleting need the admin login.
 */

const PER_IP_PER_HOUR = 4;
const SITE_PER_DAY = 150;

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80, "Name is too long"),
  email: z.string().trim().email("Enter a valid email address").max(200),
  subject: z.string().trim().max(140, "Subject is too long"),
  message: z.string().trim().min(10, "Write a few words about what you need").max(3000, "Message is too long (3,000 characters at most)"),
});

export type ContactState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Partial<Record<"name" | "email" | "subject" | "message", string>>;
  /** What was typed, sent back on an error so the form is not emptied. */
  values?: Record<"name" | "email" | "subject" | "message", string>;
};

export async function sendMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  // Spam trap: a hidden checkbox people never see. Bots that tick every box get
  // a quiet "sent". (It is a checkbox, not a text field, because browsers
  // auto-fill hidden text fields and that silently dropped real messages.)
  if (formData.get("skip_check")) return { ok: true };

  const text = (key: string) => String(formData.get(key) ?? "").slice(0, 4000);
  const values = { name: text("name"), email: text("email"), subject: text("subject"), message: text("message") };
  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: ContactState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof NonNullable<ContactState["fieldErrors"]>;
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { error: "Please check the highlighted fields.", fieldErrors, values };
  }

  if (!hasDatabase()) return { error: "The form is not available right now. Please email me directly.", values };

  try {
    const db = getDb();
    const ip = clientIp(await headers());
    const hourAgo = new Date(Date.now() - 3_600_000);
    const dayAgo = new Date(Date.now() - 86_400_000);
    const count = sql<number>`count(*)::int`;
    const [[fromIp], [today]] = await Promise.all([
      db.select({ n: count }).from(contactMessages).where(and(eq(contactMessages.ip, ip), gt(contactMessages.createdAt, hourAgo))),
      db.select({ n: count }).from(contactMessages).where(gt(contactMessages.createdAt, dayAgo)),
    ]);
    if ((fromIp?.n ?? 0) >= PER_IP_PER_HOUR || (today?.n ?? 0) >= SITE_PER_DAY) {
      return { error: "Too many messages were sent recently. Please email me directly instead.", values };
    }

    const { name, email, subject, message } = parsed.data;
    await db.insert(contactMessages).values({ name, email, subject, body: message, ip });
    // The message is safely stored; the email is a notification on top of that.
    await notifyOwner({ name, email, subject, message });
    return { ok: true };
  } catch (err) {
    console.error("[contact] could not save message:", err);
    return { error: "Your message could not be sent. Please try again, or email me directly.", values };
  }
}

"use server";

import { desc, eq, sql } from "drizzle-orm";
import { getDb, hasDatabase } from "@/db";
import { contactMessages } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export type Message = {
  id: number;
  name: string;
  email: string;
  subject: string;
  body: string;
  read: boolean;
  createdAt: string;
};

type Result = { ok: true } | { ok: false; error: string };

/** Newest first. Returns an error text if the inbox cannot be read. */
export async function listMessages(): Promise<{ messages: Message[]; problem: string | null }> {
  await requireAdmin();
  if (!hasDatabase()) return { messages: [], problem: "DATABASE_URL is not set, so messages cannot be stored." };
  try {
    const rows = await getDb().select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(200);
    return {
      messages: rows.map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        subject: r.subject,
        body: r.body,
        read: r.read,
        createdAt: r.createdAt.toISOString(),
      })),
      problem: null,
    };
  } catch (err) {
    console.error("[admin] could not load messages:", err);
    return { messages: [], problem: "Could not read the messages. If the contact form was just added, run `npm run db:migrate`." };
  }
}

export async function setMessageRead(id: number, read: boolean): Promise<Result> {
  await requireAdmin();
  if (!Number.isInteger(id) || id <= 0 || typeof read !== "boolean") return { ok: false, error: "Invalid request" };
  try {
    await getDb().update(contactMessages).set({ read }).where(eq(contactMessages.id, id));
    return { ok: true };
  } catch (err) {
    console.error("[admin] could not update message:", err);
    return { ok: false, error: "Could not update the message." };
  }
}

export async function deleteMessage(id: number): Promise<Result> {
  await requireAdmin();
  if (!Number.isInteger(id) || id <= 0) return { ok: false, error: "Invalid request" };
  try {
    await getDb().delete(contactMessages).where(eq(contactMessages.id, id));
    return { ok: true };
  } catch (err) {
    console.error("[admin] could not delete message:", err);
    return { ok: false, error: "Could not delete the message." };
  }
}

/** How many messages are unread (0 if the inbox cannot be read). */
export async function countUnreadMessages(): Promise<number> {
  await requireAdmin();
  if (!hasDatabase()) return 0;
  try {
    const [row] = await getDb().select({ n: sql<number>`count(*)::int` }).from(contactMessages).where(eq(contactMessages.read, false));
    return row?.n ?? 0;
  } catch {
    return 0;
  }
}

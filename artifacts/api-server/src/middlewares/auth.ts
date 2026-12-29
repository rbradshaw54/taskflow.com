import { clerkClient, getAuth } from "@clerk/express";
import { eq, sql } from "drizzle-orm";
import type { NextFunction, Request, Response } from "express";
import { db, usersTable } from "@workspace/db";

export type AppUser = typeof usersTable.$inferSelect;

/** Serializes changes to who is an admin. */
export const ROLE_LOCK = sql`SELECT pg_advisory_xact_lock(727001)`;

async function createUser(id: string): Promise<AppUser> {
  const profile = await clerkClient.users.getUser(id);
  const primary = profile.emailAddresses.find((e) => e.id === profile.primaryEmailAddressId);
  const email = primary?.emailAddress ?? "";
  const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ");
  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  return db.transaction(async (tx) => {
    await tx.execute(ROLE_LOCK);
    const [existing] = await tx.select().from(usersTable).where(eq(usersTable.id, id));
    if (existing) return existing;
    // With ADMIN_EMAILS set, only those verified addresses start as admin.
    // Otherwise the very first account to sign up becomes the admin.
    const isAdmin = adminEmails.length
      ? primary?.verification?.status === "verified" && adminEmails.includes(email.toLowerCase())
      : (await tx.select({ id: usersTable.id }).from(usersTable).limit(1)).length === 0;
    const [created] = await tx
      .insert(usersTable)
      .values({ id, email, name, role: isAdmin ? "admin" : "user" })
      .returning();
    return created!;
  });
}

export async function requireUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  const auth = getAuth(req);
  const id = (auth?.sessionClaims?.userId as string | undefined) || auth?.userId;
  if (!id) {
    res.status(401).json({ error: "Please sign in." });
    return;
  }
  let [user] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  user ??= await createUser(id);
  if (user.disabled) {
    res.status(403).json({ error: "Your access has been turned off. Contact the administrator." });
    return;
  }
  if (Date.now() - user.lastSeenAt.getTime() > 5 * 60 * 1000) {
    await db.update(usersTable).set({ lastSeenAt: new Date() }).where(eq(usersTable.id, id));
  }
  res.locals.user = user;
  next();
}

export function requireAdmin(_req: Request, res: Response, next: NextFunction): void {
  if ((res.locals.user as AppUser).role !== "admin") {
    res.status(403).json({ error: "Admins only." });
    return;
  }
  next();
}

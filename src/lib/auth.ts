import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db, getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";

export async function getSessionUser() {
  const { userId } = await auth();
  if (!userId || !db) return null;

  const clerkUser = await currentUser();
  if (!clerkUser) return null;
  const displayName =
    clerkUser.fullName ||
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
    clerkUser.primaryEmailAddress?.emailAddress ||
    clerkUser.primaryPhoneNumber?.phoneNumber ||
    "Naie customer";
  const [user] = await getDb()
    .insert(users)
    .values({
      clerkId: userId,
      displayName,
      email: clerkUser.primaryEmailAddress?.emailAddress ?? null,
      phone: clerkUser.primaryPhoneNumber?.phoneNumber ?? null,
    })
    .onConflictDoUpdate({
      target: users.clerkId,
      set: {
        displayName,
        email: clerkUser.primaryEmailAddress?.emailAddress ?? null,
        phone: clerkUser.primaryPhoneNumber?.phoneNumber ?? null,
      },
    })
    .returning();
  return user ?? null;
}

export async function findSalonMembership(userId: string) {
  const database = getDb();
  const memberships = await database.query.memberships.findMany({
    where: (membership, { eq: equals }) => equals(membership.userId, userId),
    with: { salon: true },
  });
  return memberships.find((membership) => membership.salon.status === "active") ?? null;
}

export async function isSuperAdmin(userId: string) {
  const [user] = await getDb()
    .select({ isSuperAdmin: users.isSuperAdmin })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return user?.isSuperAdmin ?? false;
}

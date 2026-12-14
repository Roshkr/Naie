import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { eq } from "drizzle-orm";
import { db, getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";

export async function getSessionUser() {
  const session = await getServerSession(authOptions) as { user?: { email?: string } } | null;
  if (!session?.user?.email || !db) return null;

  const [user] = await getDb()
    .select()
    .from(users)
    .where(eq(users.email, session.user.email))
    .limit(1);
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

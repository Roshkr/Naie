import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { eq } from "drizzle-orm";
import { db, getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";

export async function getSessionUser() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email || !db) return null;

    const [user] = await getDb()
      .select()
      .from(users)
      .where(eq(users.email, session.user.email.toLowerCase()))
      .limit(1);
    return user ?? null;
  } catch {
    return null;
  }
}

export async function findSalonMembership(userId: string) {
  try {
    const database = getDb();
    const memberships = await database.query.memberships.findMany({
      where: (membership, { eq: equals }) => equals(membership.userId, userId),
      with: { salon: true },
    });
    return memberships.find((membership) => membership.salon.status === "active") ?? null;
  } catch {
    return null;
  }
}

export async function isSuperAdmin(userId: string) {
  try {
    const [user] = await getDb()
      .select({ isSuperAdmin: users.isSuperAdmin })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    return user?.isSuperAdmin ?? false;
  } catch {
    return false;
  }
}

import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { NextResponse } from "next/server";
import { getSessionUser, isSuperAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { auditLogs, memberships, salons, users } from "@/lib/db/schema";

export async function GET() {
  const actor = await getSessionUser();
  if (!actor || !(await isSuperAdmin(actor.id))) {
    return NextResponse.json({ error: "Super-admin access required." }, { status: 403 });
  }
  const accountRows = await getDb().select({
    id: users.id,
    displayName: users.displayName,
    email: users.email,
    phone: users.phone,
    isSuperAdmin: users.isSuperAdmin,
    createdAt: users.createdAt,
    salonName: salons.name,
    salonId: salons.id,
    salonRole: memberships.role,
  }).from(users)
    .leftJoin(memberships, eq(memberships.userId, users.id))
    .leftJoin(salons, eq(salons.id, memberships.salonId))
    .orderBy(asc(users.displayName));
  return NextResponse.json({ users: accountRows });
}

export async function PATCH(request: Request) {
  const actor = await getSessionUser();
  if (!actor || !(await isSuperAdmin(actor.id))) {
    return NextResponse.json({ error: "Super-admin access required." }, { status: 403 });
  }
  const parsed = z.object({ userId: z.string().uuid(), isSuperAdmin: z.boolean() })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid user update." }, { status: 400 });
  if (parsed.data.userId === actor.id && !parsed.data.isSuperAdmin) {
    return NextResponse.json({ error: "You cannot revoke your own admin access." }, { status: 409 });
  }
  const [updated] = await getDb().transaction(async (tx) => {
    const [row] = await tx.update(users).set({ isSuperAdmin: parsed.data.isSuperAdmin })
      .where(eq(users.id, parsed.data.userId)).returning();
    if (!row) return [];
    await tx.insert(auditLogs).values({
      actorId: actor.id,
      action: parsed.data.isSuperAdmin ? "user.super_admin.granted" : "user.super_admin.revoked",
      targetType: "user",
      targetId: row.id,
    });
    return [row];
  });
  if (!updated) return NextResponse.json({ error: "User not found." }, { status: 404 });
  return NextResponse.json({ user: {
    id: updated.id, displayName: updated.displayName, email: updated.email,
    isSuperAdmin: updated.isSuperAdmin,
  } });
}

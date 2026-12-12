import { and, asc, count, eq, ilike, sql } from "drizzle-orm";
import { z } from "zod";
import { NextResponse } from "next/server";
import { findSalonMembership, getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { auditLogs, memberships, plans, salons, users } from "@/lib/db/schema";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  const membership = await findSalonMembership(user.id);
  if (!membership) return NextResponse.json({ error: "Salon access required." }, { status: 403 });
  const staff = await getDb().select({
    id: users.id,
    displayName: users.displayName,
    email: users.email,
    role: memberships.role,
  }).from(memberships)
    .innerJoin(users, eq(users.id, memberships.userId))
    .where(eq(memberships.salonId, membership.salonId))
    .orderBy(asc(users.displayName));
  return NextResponse.json({ staff });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  const membership = await findSalonMembership(user.id);
  if (!membership || membership.role !== "owner") {
    return NextResponse.json({ error: "Salon owner access required." }, { status: 403 });
  }
  const input = z.object({ email: z.string().trim().email().max(254) })
    .safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Enter a valid team member email." }, { status: 400 });
  const [existingUser] = await getDb().select().from(users)
    .where(ilike(users.email, input.data.email)).limit(1);
  if (!existingUser) {
    return NextResponse.json({ error: "Ask your team member to create a Naie account first." }, { status: 404 });
  }
  if (existingUser.id === user.id) {
    return NextResponse.json({ error: "You are already the salon owner." }, { status: 409 });
  }
  const existingMembership = await getDb().query.memberships.findFirst({
    where: (row, { eq: equals }) => equals(row.userId, existingUser.id),
  });
  if (existingMembership) {
    return NextResponse.json({
      error: existingMembership.salonId === membership.salonId
        ? "This team member is already added."
        : "This account already belongs to another salon team.",
    }, { status: 409 });
  }
  const [salon] = await getDb().select({ planCode: salons.planCode }).from(salons)
    .where(eq(salons.id, membership.salonId)).limit(1);
  const [plan] = salon
    ? await getDb().select({ maxStaff: plans.maxStaff }).from(plans)
      .where(eq(plans.code, salon.planCode)).limit(1)
    : [];
  try {
    const created = await getDb().transaction(async (tx) => {
      await tx.execute(sql`select id from salons where id = ${membership.salonId} for update`);
      const [{ value: staffCount }] = await tx.select({ value: count() }).from(memberships)
        .where(and(
          eq(memberships.salonId, membership.salonId),
          eq(memberships.role, "staff"),
        ));
      if (plan && staffCount >= plan.maxStaff) throw new Error("TEAM_LIMIT_REACHED");
      const [row] = await tx.insert(memberships).values({
        salonId: membership.salonId,
        userId: existingUser.id,
        role: "staff",
      }).returning();
      await tx.insert(auditLogs).values({
        actorId: user.id,
        salonId: membership.salonId,
        action: "staff.added",
        targetType: "user",
        targetId: existingUser.id,
      });
      return row;
    });
    return NextResponse.json({
      staff: { ...created, displayName: existingUser.displayName, email: existingUser.email },
    }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "TEAM_LIMIT_REACHED") {
      return NextResponse.json({ error: "Your salon has reached its team limit. Contact your Naie administrator." }, { status: 409 });
    }
    return NextResponse.json({ error: "This account could not be added to your team." }, { status: 409 });
  }
}

export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  const membership = await findSalonMembership(user.id);
  if (!membership || membership.role !== "owner") {
    return NextResponse.json({ error: "Salon owner access required." }, { status: 403 });
  }
  const input = z.object({ userId: z.string().uuid() })
    .safeParse(await request.json().catch(() => null));
  if (!input.success || input.data.userId === user.id) {
    return NextResponse.json({ error: "Invalid team member." }, { status: 400 });
  }
  const [removed] = await getDb().transaction(async (tx) => {
    const [existing] = await tx.delete(memberships).where(and(
      eq(memberships.salonId, membership.salonId),
      eq(memberships.userId, input.data.userId),
      eq(memberships.role, "staff"),
    )).returning();
    if (!existing) return [];
    await tx.insert(auditLogs).values({
      actorId: user.id,
      salonId: membership.salonId,
      action: "staff.removed",
      targetType: "user",
      targetId: existing.userId,
    });
    return [existing];
  });
  if (!removed) return NextResponse.json({ error: "Team member not found." }, { status: 404 });
  return NextResponse.json({ removed: true });
}

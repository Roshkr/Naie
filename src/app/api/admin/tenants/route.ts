import { asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { NextResponse } from "next/server";
import { getSessionUser, isSuperAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { auditLogs, plans, salons } from "@/lib/db/schema";

export async function GET() {
  const user = await getSessionUser();
  if (!user || !(await isSuperAdmin(user.id))) {
    return NextResponse.json({ error: "Super-admin access required." }, { status: 403 });
  }
  const tenantRows = await getDb().select({
    id: salons.id,
    name: salons.name,
    slug: salons.slug,
    city: salons.city,
    status: salons.status,
    planCode: salons.planCode,
    createdAt: salons.createdAt,
    ownerName: sql<string | null>`(
      select u.display_name from memberships m
      inner join users u on u.id = m.user_id
      where m.salon_id = ${salons.id} and m.role = 'owner'
      limit 1
    )`,
    ownerEmail: sql<string | null>`(
      select u.email from memberships m
      inner join users u on u.id = m.user_id
      where m.salon_id = ${salons.id} and m.role = 'owner'
      limit 1
    )`,
    memberCount: sql<number>`(
      select count(*)::int from memberships m where m.salon_id = ${salons.id}
    )`,
  }).from(salons)
    .orderBy(asc(salons.name));
  const catalog = await getDb().select().from(plans).orderBy(asc(plans.code));
  return NextResponse.json({ tenants: tenantRows, plans: catalog });
}

const tenantChange = z.object({
  salonId: z.string().uuid(),
  status: z.enum(["active", "suspended"]).optional(),
  planCode: z.string().min(1).max(32).optional(),
}).refine((value) => value.status || value.planCode);

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user || !(await isSuperAdmin(user.id))) {
    return NextResponse.json({ error: "Super-admin access required." }, { status: 403 });
  }
  const parsed = tenantChange.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid tenant update." }, { status: 400 });
  const { salonId, status, planCode } = parsed.data;
  if (planCode) {
    const [plan] = await getDb().select({ code: plans.code }).from(plans)
      .where(eq(plans.code, planCode)).limit(1);
    if (!plan) return NextResponse.json({ error: "Plan does not exist." }, { status: 400 });
  }
  const [updated] = await getDb().transaction(async (tx) => {
    const [salon] = await tx.update(salons).set({
      ...(status ? { status } : {}),
      ...(planCode ? { planCode } : {}),
    }).where(eq(salons.id, salonId)).returning();
    if (!salon) return [];
    await tx.insert(auditLogs).values({
      actorId: user.id,
      salonId,
      action: status ? `tenant.status.${status}` : "tenant.plan.changed",
      targetType: "salon",
      targetId: salonId,
      metadata: { ...(status ? { status } : {}), ...(planCode ? { planCode } : {}) },
    });
    return [salon];
  });
  if (!updated) return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
  return NextResponse.json({ tenant: updated });
}

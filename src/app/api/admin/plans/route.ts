import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { NextResponse } from "next/server";
import { getSessionUser, isSuperAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { auditLogs, plans } from "@/lib/db/schema";

export async function GET() {
  const actor = await getSessionUser();
  if (!actor || !(await isSuperAdmin(actor.id))) {
    return NextResponse.json({ error: "Super-admin access required." }, { status: 403 });
  }
  return NextResponse.json({
    plans: await getDb().select().from(plans).orderBy(asc(plans.code)),
  });
}

export async function PATCH(request: Request) {
  const actor = await getSessionUser();
  if (!actor || !(await isSuperAdmin(actor.id))) {
    return NextResponse.json({ error: "Super-admin access required." }, { status: 403 });
  }
  const input = z.object({
    code: z.string().min(1).max(32),
    name: z.string().trim().min(2).max(60),
    description: z.string().trim().max(240),
    maxStaff: z.number().int().min(1).max(500),
  }).safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Invalid plan update." }, { status: 400 });
  const [updated] = await getDb().transaction(async (tx) => {
    const [plan] = await tx.update(plans).set({
      name: input.data.name,
      description: input.data.description,
      maxStaff: input.data.maxStaff,
    }).where(eq(plans.code, input.data.code)).returning();
    if (!plan) return [];
    await tx.insert(auditLogs).values({
      actorId: actor.id,
      action: "plan.updated",
      targetType: "plan",
      targetId: plan.code,
      metadata: { name: plan.name, maxStaff: plan.maxStaff },
    });
    return [plan];
  });
  if (!updated) return NextResponse.json({ error: "Plan not found." }, { status: 404 });
  return NextResponse.json({ plan: updated });
}

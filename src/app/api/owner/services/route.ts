import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { NextResponse } from "next/server";
import { findSalonMembership, getSessionUser } from "@/lib/auth";
import { db, getDb } from "@/lib/db";
import { auditLogs, services } from "@/lib/db/schema";

const serviceInput = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(240).default(""),
  durationMinutes: z.number().int().min(10).max(480),
  priceRupees: z.number().int().min(0).max(100000),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  const membership = await findSalonMembership(user.id);
  if (!membership) return NextResponse.json({ error: "Salon access required." }, { status: 403 });
  const rows = await getDb().select().from(services)
    .where(eq(services.salonId, membership.salonId)).orderBy(desc(services.createdAt));
  return NextResponse.json({ services: rows });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  const membership = await findSalonMembership(user.id);
  if (!membership) return NextResponse.json({ error: "Salon access required." }, { status: 403 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const parsed = serviceInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check service name, duration and price." }, { status: 400 });
  const [service] = await getDb().transaction(async (tx) => {
    const [created] = await tx.insert(services).values({
      salonId: membership.salonId,
      name: parsed.data.name,
      description: parsed.data.description,
      durationMinutes: parsed.data.durationMinutes,
      pricePaise: parsed.data.priceRupees * 100,
    }).returning();
    await tx.insert(auditLogs).values({
      actorId: user.id,
      salonId: membership.salonId,
      action: "service.created",
      targetType: "service",
      targetId: created.id,
    });
    return [created];
  });
  return NextResponse.json({ service }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  const membership = await findSalonMembership(user.id);
  if (!membership || membership.role !== "owner") {
    return NextResponse.json({ error: "Salon owner access required." }, { status: 403 });
  }
  const input = z.object({
    id: z.string().uuid(),
    isActive: z.boolean().optional(),
    name: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(240).optional(),
    durationMinutes: z.number().int().min(10).max(480).optional(),
    priceRupees: z.number().int().min(0).max(100000).optional(),
  }).refine((value) =>
    value.isActive !== undefined ||
    value.name !== undefined ||
    value.description !== undefined ||
    value.durationMinutes !== undefined ||
    value.priceRupees !== undefined,
  )
    .safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Invalid service update." }, { status: 400 });
  const [updated] = await getDb().update(services).set({
    ...(input.data.isActive !== undefined ? { isActive: input.data.isActive } : {}),
    ...(input.data.name !== undefined ? { name: input.data.name } : {}),
    ...(input.data.description !== undefined ? { description: input.data.description } : {}),
    ...(input.data.durationMinutes !== undefined ? { durationMinutes: input.data.durationMinutes } : {}),
    ...(input.data.priceRupees !== undefined ? { pricePaise: input.data.priceRupees * 100 } : {}),
  })
    .where(and(eq(services.id, input.data.id), eq(services.salonId, membership.salonId)))
    .returning();
  if (!updated || updated.salonId !== membership.salonId) {
    return NextResponse.json({ error: "Service not found." }, { status: 404 });
  }
  await getDb().insert(auditLogs).values({
    actorId: user.id,
    salonId: membership.salonId,
    action: input.data.isActive === undefined ? "service.updated" : input.data.isActive ? "service.activated" : "service.paused",
    targetType: "service",
    targetId: updated.id,
  });
  return NextResponse.json({ service: updated });
}

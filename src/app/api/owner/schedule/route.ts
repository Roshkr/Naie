import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { NextResponse } from "next/server";
import { findSalonMembership, getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { auditLogs, schedules } from "@/lib/db/schema";

const scheduleInput = z.array(z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  opensAt: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
  closesAt: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
  isClosed: z.boolean(),
})).length(7).refine((rows) => new Set(rows.map((row) => row.dayOfWeek)).size === 7);

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  const membership = await findSalonMembership(user.id);
  if (!membership) return NextResponse.json({ error: "Salon access required." }, { status: 403 });
  const rows = await getDb().select().from(schedules)
    .where(eq(schedules.salonId, membership.salonId))
    .orderBy(asc(schedules.dayOfWeek));
  return NextResponse.json({ schedule: rows });
}

export async function PUT(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  const membership = await findSalonMembership(user.id);
  if (!membership || membership.role !== "owner") {
    return NextResponse.json({ error: "Salon owner access required." }, { status: 403 });
  }
  const parsed = scheduleInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success || parsed.data.some((row) => !row.isClosed && row.closesAt <= row.opensAt)) {
    return NextResponse.json({ error: "Set valid opening times for all seven days." }, { status: 400 });
  }
  await getDb().transaction(async (tx) => {
    for (const day of parsed.data) {
      await tx.insert(schedules).values({
        salonId: membership.salonId,
        ...day,
      }).onConflictDoUpdate({
        target: [schedules.salonId, schedules.dayOfWeek],
        set: { opensAt: day.opensAt, closesAt: day.closesAt, isClosed: day.isClosed },
      });
    }
    await tx.insert(auditLogs).values({
      actorId: user.id,
      salonId: membership.salonId,
      action: "schedule.updated",
      targetType: "schedule",
      targetId: membership.salonId,
    });
  });
  return NextResponse.json({ schedule: parsed.data });
}

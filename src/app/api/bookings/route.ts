import { and, asc, eq, gt, inArray, isNull, lt, ne, or } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { NextResponse } from "next/server";
import { findSalonMembership, getSessionUser } from "@/lib/auth";
import { getWeekdayInTimezone, isWithinOpeningHours, localDateTimeToDate, makeBookingRange } from "@/lib/booking-rules";
import { db, getDb } from "@/lib/db";
import { auditLogs, bookings, memberships, salons, schedules, services, users } from "@/lib/db/schema";
import { notifyUser } from "@/lib/push";

const createBooking = z.object({
  salonId: z.string().uuid(),
  serviceId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
});

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  const membership = await findSalonMembership(user.id);
  const salonScope = new URL(request.url).searchParams.get("scope") === "salon";
  if (salonScope && !membership) {
    return NextResponse.json({ error: "Salon access required." }, { status: 403 });
  }
  const filters = salonScope && membership
    ? eq(bookings.salonId, membership.salonId)
    : eq(bookings.customerId, user.id);
  const rows = await getDb().select({
    id: bookings.id,
    salonId: bookings.salonId,
    salonName: salons.name,
    salonCity: salons.city,
    serviceName: bookings.serviceName,
    pricePaise: bookings.pricePaise,
    durationMinutes: bookings.durationMinutes,
    startsAt: bookings.startsAt,
    endsAt: bookings.endsAt,
    status: bookings.status,
    customerId: bookings.customerId,
    customerName: users.displayName,
    staffUserId: bookings.staffUserId,
  }).from(bookings)
    .innerJoin(salons, eq(salons.id, bookings.salonId))
    .innerJoin(users, eq(users.id, bookings.customerId))
    .where(filters)
    .orderBy(asc(bookings.startsAt));
  return NextResponse.json({ bookings: rows });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to book an appointment." }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const parsed = createBooking.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the appointment details." }, { status: 400 });
  try {
    const created = await getDb().transaction(async (tx) => {
      await tx.execute(sql`select id from salons where id = ${parsed.data.salonId} for update`);
      const [salon] = await tx.select().from(salons).where(and(
        eq(salons.id, parsed.data.salonId),
        eq(salons.status, "active"),
      )).limit(1);
      if (!salon) throw new Error("SALON_UNAVAILABLE");
      const [service] = await tx.select().from(services).where(and(
        eq(services.id, parsed.data.serviceId),
        eq(services.salonId, salon.id),
        eq(services.isActive, true),
      )).limit(1);
      if (!service) throw new Error("SERVICE_UNAVAILABLE");

      const startsAt = localDateTimeToDate(parsed.data.date, parsed.data.time, salon.timezone);
      if (startsAt <= new Date()) throw new Error("INVALID_TIME");
      const dayOfWeek = getWeekdayInTimezone(startsAt, salon.timezone);
      const [schedule] = await tx.select().from(schedules).where(and(
        eq(schedules.salonId, salon.id),
        eq(schedules.dayOfWeek, dayOfWeek),
      )).limit(1);
      const range = makeBookingRange(startsAt, service.durationMinutes);
      if (!schedule || schedule.isClosed || !isWithinOpeningHours(
        startsAt, range.endsAt, schedule.opensAt, schedule.closesAt, salon.timezone,
      )) throw new Error("OUTSIDE_HOURS");

      const team = await tx.select({ userId: memberships.userId }).from(memberships)
        .where(eq(memberships.salonId, salon.id));
      const staffIds = team.map((member) => member.userId);
      const conflicts = await tx.select({
        staffUserId: bookings.staffUserId,
        customerId: bookings.customerId,
      }).from(bookings).where(and(
        eq(bookings.salonId, salon.id),
        eq(bookings.status, "confirmed"),
        staffIds.length
          ? or(inArray(bookings.staffUserId, staffIds), isNull(bookings.staffUserId))
          : undefined,
        lt(bookings.startsAt, range.endsAt),
        gt(bookings.endsAt, range.startsAt),
      ));
      if (conflicts.some((booking) => booking.customerId === user.id)) throw new Error("CUSTOMER_CONFLICT");
      const busyStaff = new Set(conflicts.map((booking) => booking.staffUserId));
      const staffUserId = staffIds.length
        ? busyStaff.has(null) ? undefined : staffIds.find((candidate) => !busyStaff.has(candidate))
        : conflicts.length ? undefined : null;
      if (staffUserId === undefined) throw new Error("SLOT_TAKEN");

      const [booking] = await tx.insert(bookings).values({
        salonId: salon.id,
        customerId: user.id,
        serviceId: service.id,
        staffUserId,
        serviceName: service.name,
        pricePaise: service.pricePaise,
        durationMinutes: service.durationMinutes,
        startsAt: range.startsAt,
        endsAt: range.endsAt,
      }).returning();
      await tx.insert(auditLogs).values({
        actorId: user.id,
        salonId: salon.id,
        action: "booking.created",
        targetType: "booking",
        targetId: booking.id,
      });
      return booking;
    });
    await notifyUser(user.id, {
      title: "Appointment confirmed",
      body: `Your ${created.serviceName} appointment is booked.`,
      url: "/app/customer",
    });
    return NextResponse.json({ booking: created }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const messages: Record<string, string> = {
      SALON_UNAVAILABLE: "This salon is not accepting bookings.",
      SERVICE_UNAVAILABLE: "This service is no longer available.",
      INVALID_TIME: "Choose a future date and time.",
      OUTSIDE_HOURS: "That time is outside the salon's opening hours.",
      NO_STAFF: "The salon has not set up a team yet.",
      CUSTOMER_CONFLICT: "You already have an appointment at that time.",
      SLOT_TAKEN: "That appointment time was just booked. Choose another slot.",
    };
    return NextResponse.json({ error: messages[code] ?? "We couldn't create that booking." }, {
      status: code === "SLOT_TAKEN" || code === "CUSTOMER_CONFLICT" ? 409 : 400,
    });
  }
}

const updateBooking = z.discriminatedUnion("action", [
  z.object({ id: z.string().uuid(), action: z.literal("cancel") }),
  z.object({
    id: z.string().uuid(),
    action: z.literal("reschedule"),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
  }),
]);

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const parsed = updateBooking.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid booking update." }, { status: 400 });
  const actorMembership = await findSalonMembership(user.id);
  try {
    const result = await getDb().transaction(async (tx) => {
      const [current] = await tx.select().from(bookings).where(eq(bookings.id, parsed.data.id)).limit(1);
      if (!current) throw new Error("BOOKING_NOT_FOUND");
      const allowed = current.customerId === user.id || actorMembership?.salonId === current.salonId;
      if (!allowed) throw new Error("FORBIDDEN");
      if (current.status !== "confirmed" || current.startsAt <= new Date()) throw new Error("BOOKING_CLOSED");
      await tx.execute(sql`select id from salons where id = ${current.salonId} for update`);

      if (parsed.data.action === "cancel") {
        const [updated] = await tx.update(bookings).set({
          status: "cancelled",
          updatedAt: new Date(),
        }).where(eq(bookings.id, current.id)).returning();
        await tx.insert(auditLogs).values({
          actorId: user.id,
          salonId: current.salonId,
          action: "booking.cancelled",
          targetType: "booking",
          targetId: current.id,
        });
        return updated;
      }

      const startsAt = localDateTimeToDate(parsed.data.date, parsed.data.time, (await tx.select().from(salons)
        .where(eq(salons.id, current.salonId)).limit(1))[0]?.timezone ?? "Asia/Kolkata");
      if (startsAt <= new Date()) throw new Error("INVALID_TIME");
      const [salon] = await tx.select().from(salons).where(and(
        eq(salons.id, current.salonId),
        eq(salons.status, "active"),
      )).limit(1);
      if (!salon) throw new Error("SALON_UNAVAILABLE");
      const range = makeBookingRange(startsAt, current.durationMinutes);
      const weekday = getWeekdayInTimezone(startsAt, salon.timezone);
      const [schedule] = await tx.select().from(schedules).where(and(
        eq(schedules.salonId, current.salonId),
        eq(schedules.dayOfWeek, weekday),
      )).limit(1);
      if (!schedule || schedule.isClosed || !isWithinOpeningHours(
        startsAt, range.endsAt, schedule.opensAt, schedule.closesAt, salon.timezone,
      )) throw new Error("OUTSIDE_HOURS");
      const conflicts = await tx.select({ id: bookings.id }).from(bookings).where(and(
        eq(bookings.salonId, current.salonId),
        eq(bookings.status, "confirmed"),
        current.staffUserId ? or(
          eq(bookings.customerId, current.customerId),
          eq(bookings.staffUserId, current.staffUserId),
          isNull(bookings.staffUserId),
        ) : undefined,
        ne(bookings.id, current.id),
        lt(bookings.startsAt, range.endsAt),
        gt(bookings.endsAt, range.startsAt),
      ));
      if (conflicts.length) throw new Error("SLOT_TAKEN");
      const [updated] = await tx.update(bookings).set({
        startsAt: range.startsAt,
        endsAt: range.endsAt,
        updatedAt: new Date(),
      }).where(eq(bookings.id, current.id)).returning();
      await tx.insert(auditLogs).values({
        actorId: user.id,
        salonId: current.salonId,
        action: "booking.rescheduled",
        targetType: "booking",
        targetId: current.id,
      });
      return updated;
    });
    await notifyUser(result.customerId, {
      title: parsed.data.action === "cancel" ? "Appointment cancelled" : "Appointment updated",
      body: parsed.data.action === "cancel"
        ? "Your appointment has been cancelled."
        : "Your appointment has a new time.",
      url: "/app/customer",
    });
    return NextResponse.json({ booking: result });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "FORBIDDEN" ? 403 : code === "BOOKING_NOT_FOUND" ? 404 : code === "SLOT_TAKEN" ? 409 : 400;
    const messages: Record<string, string> = {
      FORBIDDEN: "You can't update this booking.",
      BOOKING_NOT_FOUND: "Booking not found.",
      BOOKING_CLOSED: "This booking can no longer be changed.",
      SLOT_TAKEN: "That time is unavailable. Choose another slot.",
      OUTSIDE_HOURS: "That time is outside the salon's opening hours.",
      INVALID_TIME: "Choose a future date and time.",
      SALON_UNAVAILABLE: "This salon is not accepting bookings.",
    };
    return NextResponse.json({ error: messages[code] ?? "We couldn't update that booking." }, { status });
  }
}

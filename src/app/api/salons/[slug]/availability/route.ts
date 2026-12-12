import { and, eq, lt, gt } from "drizzle-orm";
import { NextResponse } from "next/server";
import { isWithinOpeningHours, localDateTimeToDate, makeBookingRange } from "@/lib/booking-rules";
import { getDb } from "@/lib/db";
import { bookings, memberships, schedules, salons, services } from "@/lib/db/schema";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const query = new URL(request.url).searchParams;
  const serviceId = query.get("serviceId");
  const date = query.get("date");
  if (!serviceId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Choose a service and date." }, { status: 400 });
  }
  const [salon] = await getDb().select().from(salons)
    .where(and(eq(salons.slug, slug), eq(salons.status, "active"))).limit(1);
  if (!salon) return NextResponse.json({ error: "Salon not found." }, { status: 404 });
  try {
    localDateTimeToDate(date, "12:00", salon.timezone);
  } catch {
    return NextResponse.json({ error: "Choose a valid date." }, { status: 400 });
  }
  const [service] = await getDb().select().from(services).where(and(
    eq(services.id, serviceId),
    eq(services.salonId, salon.id),
    eq(services.isActive, true),
  )).limit(1);
  if (!service) return NextResponse.json({ error: "Service not found." }, { status: 404 });

  const dayOfWeek = weekdayFromDate(date);
  const [schedule] = await getDb().select().from(schedules).where(and(
    eq(schedules.salonId, salon.id),
    eq(schedules.dayOfWeek, dayOfWeek),
  )).limit(1);
  if (!schedule || schedule.isClosed) return NextResponse.json({ slots: [] });
  const staff = await getDb().select({ userId: memberships.userId })
    .from(memberships).where(eq(memberships.salonId, salon.id));
  const staffIds = staff.map((entry) => entry.userId);
  const opensAt = localDateTimeToDate(date, schedule.opensAt, salon.timezone);
  const closesAt = localDateTimeToDate(date, schedule.closesAt, salon.timezone);
  const existingBookings = await getDb().select({
    startsAt: bookings.startsAt,
    endsAt: bookings.endsAt,
    staffUserId: bookings.staffUserId,
  }).from(bookings).where(and(
    eq(bookings.salonId, salon.id),
    eq(bookings.status, "confirmed"),
    lt(bookings.startsAt, closesAt),
    gt(bookings.endsAt, opensAt),
  ));

  const [openHour, openMinute] = schedule.opensAt.split(":").map(Number);
  const [closeHour, closeMinute] = schedule.closesAt.split(":").map(Number);
  const open = openHour * 60 + openMinute;
  const close = closeHour * 60 + closeMinute;
  const slots: string[] = [];
  for (let minute = open; minute + service.durationMinutes <= close; minute += 30) {
    const time = `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
    const start = localDateTimeToDate(date, time, salon.timezone);
    const range = makeBookingRange(start, service.durationMinutes);
    if (start <= new Date() || !isWithinOpeningHours(start, range.endsAt, schedule.opensAt, schedule.closesAt, salon.timezone)) continue;
    const overlaps = existingBookings.some((booking) =>
      booking.startsAt < range.endsAt &&
      booking.endsAt > range.startsAt &&
      (!staffIds.length || booking.staffUserId === null || staffIds.includes(booking.staffUserId)),
    );
    if (!overlaps) slots.push(time);
  }
  return NextResponse.json({ slots });
}

function weekdayFromDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

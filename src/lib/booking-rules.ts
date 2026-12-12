export type TimeRange = {
  startsAt: Date;
  endsAt: Date;
};

export function hasTimeConflict(
  candidate: TimeRange,
  existing: TimeRange[],
): boolean {
  return existing.some(
    (slot) => candidate.startsAt < slot.endsAt && candidate.endsAt > slot.startsAt,
  );
}

export function makeBookingRange(startsAt: Date, durationMinutes: number): TimeRange {
  if (!Number.isFinite(startsAt.getTime())) {
    throw new Error("Choose a valid date and time.");
  }
  if (!Number.isInteger(durationMinutes) || durationMinutes < 10 || durationMinutes > 480) {
    throw new Error("Service duration must be between 10 minutes and 8 hours.");
  }
  const endsAt = new Date(startsAt.getTime() + durationMinutes * 60_000);
  return { startsAt, endsAt };
}

export function isWithinOpeningHours(
  startsAt: Date,
  endsAt: Date,
  opensAt: string,
  closesAt: string,
  timezone = "Asia/Kolkata",
): boolean {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const start = Object.fromEntries(
    parts.formatToParts(startsAt).map(({ type, value }) => [type, value]),
  );
  const end = Object.fromEntries(
    parts.formatToParts(endsAt).map(({ type, value }) => [type, value]),
  );
  if (start.weekday !== end.weekday) return false;
  const toMinutes = (hour: string, minute: string) => Number(hour) * 60 + Number(minute);
  const startMinutes = toMinutes(start.hour, start.minute);
  const endMinutes = toMinutes(end.hour, end.minute);
  const openMinutes = parseClock(opensAt);
  const closeMinutes = parseClock(closesAt);
  return (
    Number.isFinite(openMinutes) &&
    Number.isFinite(closeMinutes) &&
    startMinutes >= openMinutes &&
    endMinutes <= closeMinutes
  );
}

export function getWeekdayInTimezone(date: Date, timezone: string): number {
  const weekday = new Intl.DateTimeFormat("en-US", { timeZone: timezone, weekday: "short" })
    .format(date);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekday);
}

export function localDateTimeToDate(date: string, time: string, timezone: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new Error("Choose a valid date and time.");
  }
  const wallTimeAsUtc = new Date(`${date}T${time}:00.000Z`);
  const formattedParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(wallTimeAsUtc);
  const parts = Object.fromEntries(formattedParts.map(({ type, value }) => [type, value]));
  const formattedAsUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  const result = new Date(wallTimeAsUtc.getTime() - (formattedAsUtc - wallTimeAsUtc.getTime()));
  const check = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(result);
  const resolved = Object.fromEntries(check.map(({ type, value }) => [type, value]));
  const resolvedDate = `${resolved.year}-${resolved.month}-${resolved.day}`;
  if (resolvedDate !== date || `${resolved.hour}:${resolved.minute}` !== time) {
    throw new Error("Choose a valid local date and time.");
  }
  return result;
}

function parseClock(value: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  return match ? Number(match[1]) * 60 + Number(match[2]) : Number.NaN;
}

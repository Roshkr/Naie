import { describe, expect, it } from "vitest";
import {
  hasTimeConflict,
  isWithinOpeningHours,
  makeBookingRange,
} from "./booking-rules";

describe("booking time rules", () => {
  it("allows back-to-back bookings but rejects overlapping ranges", () => {
    const existing = [{ startsAt: new Date("2026-12-15T10:00:00Z"), endsAt: new Date("2026-12-15T10:30:00Z") }];
    expect(
      hasTimeConflict(
        { startsAt: new Date("2026-12-15T10:30:00Z"), endsAt: new Date("2026-12-15T11:00:00Z") },
        existing,
      ),
    ).toBe(false);
    expect(
      hasTimeConflict(
        { startsAt: new Date("2026-12-15T10:20:00Z"), endsAt: new Date("2026-12-15T10:50:00Z") },
        existing,
      ),
    ).toBe(true);
  });

  it("validates duration before computing an end time", () => {
    expect(makeBookingRange(new Date("2026-12-15T10:00:00Z"), 45).endsAt.toISOString()).toBe(
      "2026-12-15T10:45:00.000Z",
    );
    expect(() => makeBookingRange(new Date(), 0)).toThrow(/duration/i);
  });

  it("checks the salon's local opening hours", () => {
    expect(
      isWithinOpeningHours(
        new Date("2026-12-15T05:00:00Z"),
        new Date("2026-12-15T05:45:00Z"),
        "09:00",
        "18:00",
      ),
    ).toBe(true);
    expect(
      isWithinOpeningHours(
        new Date("2026-12-15T12:45:00Z"),
        new Date("2026-12-15T13:30:00Z"),
        "09:00",
        "18:00",
      ),
    ).toBe(false);
  });

  it("converts salon wall time to the correct India instant and rejects impossible dates", async () => {
    const { localDateTimeToDate } = await import("./booking-rules");
    expect(localDateTimeToDate("2026-12-15", "09:00", "Asia/Kolkata").toISOString()).toBe(
      "2026-12-15T03:30:00.000Z",
    );
    expect(() => localDateTimeToDate("2026-02-31", "09:00", "Asia/Kolkata")).toThrow(/valid/i);
  });
});

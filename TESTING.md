# Testing

## Local checks

```sh
npm run typecheck
npm test
npm run lint
npm run build
```

`src/lib/booking-rules.test.ts` exercises the booking invariants that can be tested without external services:

- adjacent time ranges do not conflict; overlapping appointments do
- service duration is bounded and end times are correct
- opening hours are interpreted in the salon timezone
- local India appointment times convert to the expected UTC instant; impossible dates are rejected

## Integration smoke checks

Against a non-production Neon branch and Clerk test instance:

1. Run migrations and the clearly labelled demo seed. Confirm `/api/salons` returns demo salons and INR prices render correctly.
2. Create a verified Clerk customer; create an owner account and salon; add a service and weekly schedule.
3. Book two overlapping requests for the same salon/time concurrently. Only one should be confirmed; verify adjacent appointments remain valid.
4. Confirm customers can only read their own bookings across salons; owner/staff can only read and update their salon’s appointments.
5. Confirm customer cancellation/rescheduling is future-only and hours/availability are checked server-side.
6. Confirm a second tenant cannot read or update the first tenant’s services, team, hours or bookings.
7. Bootstrap a test super-admin out-of-band. Verify tenant suspension, plan-limit edits, access changes and audit events.
8. Install the PWA, load the discovery listing and customer history, then disable network. Cached data should remain read-only; booking changes must fail clearly.
9. With VAPID configured, allow push and verify booking confirmation/change notifications. Without keys, verify booking remains unaffected.

Do not use production customer information in automated tests. No production deployment or external billing test is part of this release task.

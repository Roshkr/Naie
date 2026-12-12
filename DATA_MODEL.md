# Data model

All primary IDs are UUIDs. Timestamps are PostgreSQL `timestamptz`; salon-local schedule values are 24-hour `HH:mm` strings. INR amounts are integers in paise.

| Table | Purpose and key relationships |
| --- | --- |
| `users` | Clerk identity (`clerk_id` unique), display/contact fields and protected `is_super_admin` flag. One customer can have bookings at multiple salons. |
| `salons` | Tenant profile, unique public slug, city, IANA timezone, `active`/`suspended` status and operational `plan_code`. |
| `memberships` | User-to-salon relation, unique per user and per pair; `owner` or `staff`. An owner/staff account can only belong to one salon in the current release. |
| `plans` | Non-billing plan catalog: label, description and maximum team-member count. No price, subscription or payment state. |
| `services` | Salon-owned active/inactive menu items, duration and price in paise. Referenced services cannot be deleted while historical bookings use them. |
| `schedules` | One weekly opening-hours row per salon/day (`0` Sunday … `6` Saturday); closed days are explicit. |
| `bookings` | Customer, salon, service, optional staff member, immutable service name/price/duration snapshot, time range and `confirmed`/`cancelled`/`completed` status. |
| `audit_logs` | Actor, action, target, optional tenant, timestamp and bounded JSON metadata for administrative and operational changes. |
| `push_subscriptions` | User-owned browser push endpoint and encryption keys. Endpoints are accepted only from known HTTPS push-provider domains and removed when expired. |

## Tenant rules

- Every salon-owned row includes a `salon_id` foreign key.
- Owner/staff APIs resolve the tenant from `memberships`; clients cannot choose another tenant by changing request parameters.
- Customer booking rows remain associated with the customer’s global user id so history spans salons.
- A new or demo salon without staff records has one salon-level, unassigned booking capacity. Adding team members makes future appointments staff-assigned; overlapping salon-level reservations block team availability.
- Suspending a salon removes it from public search and blocks new bookings and owner access.
- Plan changes only adjust operational staff limits. They do not charge, renew, or create a subscription.

## Migrations and sample data

`src/lib/db/schema.ts` is the source schema. Generate migration SQL after schema edits with `npm run db:generate`; apply committed migrations with `npm run db:migrate`. `npm run db:seed` upserts three fictional, explicitly demo-labelled salon listings, schedules, services, and plan catalog rows. No user, authentication, booking, or payment records are fabricated.

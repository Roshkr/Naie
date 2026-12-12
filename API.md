# API reference

All APIs are same-origin JSON Route Handlers. Private endpoints require a valid Clerk session. Mutations validate input; authorization failures return JSON `{ "error": "..." }`. No API accepts a tenant id as proof of salon access.

## Public

| Method and path | Behavior |
| --- | --- |
| `GET /api/salons?q=...` | Search active listings by salon name/city. Returns service menu summaries. |
| `GET /api/salons/{slug}/availability?serviceId=...&date=YYYY-MM-DD` | Returns available local `HH:mm` appointment starts for the selected active service. |

## Signed-in customer and salon

| Method and path | Behavior |
| --- | --- |
| `POST /api/salons/register` | Create the current user’s salon and owner membership. |
| `GET /api/bookings` | Return the current customer’s bookings across salons. |
| `GET /api/bookings?scope=salon` | Return the current member’s salon bookings; membership is required. |
| `POST /api/bookings` | Create a confirmed booking from `{ salonId, serviceId, date, time }`. Server checks tenant, service, timezone, opening hours and conflicts. |
| `PATCH /api/bookings` | Cancel `{ id, action: "cancel" }` or reschedule `{ id, action: "reschedule", date, time }` an upcoming booking. |
| `GET /api/owner/services` | Read the current salon service menu. |
| `POST /api/owner/services` | Add `{ name, description, durationMinutes, priceRupees }`. |
| `PATCH /api/owner/services` | Owner-only active/inactive change `{ id, isActive }`. |
| `GET /api/owner/staff` | Read current salon members. |
| `POST /api/owner/staff` | Owner-only add of an existing Naie account by `{ email }`. |
| `DELETE /api/owner/staff` | Owner-only remove `{ userId }` staff membership. |
| `GET /api/owner/schedule` | Read weekly salon hours. |
| `PUT /api/owner/schedule` | Owner-only replace all seven `{ dayOfWeek, opensAt, closesAt, isClosed }` rows. |
| `POST /api/push-subscriptions` | Save the current user’s verified-provider browser subscription when server VAPID settings exist. |
| `DELETE /api/push-subscriptions` | Remove the current user’s subscription. |

## Super-admin

Each route requires `users.is_super_admin = true`.

| Method and path | Behavior |
| --- | --- |
| `GET /api/admin/tenants` | List tenants and operational plan catalog. |
| `PATCH /api/admin/tenants` | Change `{ salonId, status }` or assign `{ salonId, planCode }`. |
| `GET /api/admin/users` | List accounts and salon memberships. |
| `PATCH /api/admin/users` | Grant/revoke `{ userId, isSuperAdmin }`; self-revocation is blocked. |
| `GET /api/admin/plans` | Read operational plan limits. |
| `PATCH /api/admin/plans` | Update a plan’s `{ code, name, description, maxStaff }`. |
| `GET /api/admin/audit` | Read the latest 200 audit events. |

## Response and status conventions

- `400`: malformed or out-of-range data; `401`: missing Clerk session; `403`: wrong role/tenant; `404`: missing resource; `409`: booking conflict or already-existing relation; `503`: required database/push configuration unavailable.
- Booking appointment `date` and `time` are interpreted in the selected salon’s timezone. `priceRupees` is converted to integer paise on the server.
- Push failures are best effort and do not roll back an appointment.
- No payment or subscription endpoints exist.

# Release status

## First release

The Naie salon-booking PWA is being implemented against the approved plan in `.azure/project-plan.md`. It uses real Clerk sessions and Neon-backed APIs; salon discovery and booking state are not mocked in application code. The seeded listings are clearly marked demo records.

### Implemented scope

- Mobile-first salon discovery and customer booking flow
- Tenant-scoped salon owner/staff dashboard for services, team, hours, and bookings
- Customer booking history, cancellation/rescheduling and offline read-only cache
- Super-admin tenant, user, plan-limit and audit controls
- PWA shell, offline state and optional VAPID web push
- Markdown setup, architecture, data, API, security, billing, deployment and testing guides

### Before launch

- Configure Clerk OTP methods and allowed redirect/origin URLs.
- Run the Neon migrations and explicitly labelled demo seed.
- Bootstrap the first trusted super-admin account out-of-band; see `SECURITY.md`.
- Add VAPID keys to enable web push; the PWA remains usable without them.
- Complete production security, accessibility, and cross-browser review.

### Deferred

- Stripe/subscription checkout and automated billing: blocked by the currently available US/CA USD/CAD test environment; no payment code or billing simulation is included.
- Production deployment: not performed by this implementation task.

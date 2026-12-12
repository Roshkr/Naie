# Super-admin guide

Super-admin access is provisioned out-of-band only; see [`SECURITY.md`](SECURITY.md). After signing in, `/app` opens the Naie control room.

## Salons

Review tenants, their owner, team size, operational plan and status. Assign a configured operational plan, or suspend/reactivate a tenant. Suspension hides the salon and blocks owner operations/new bookings.

## People

Review verified accounts and their salon memberships. Grant or revoke super-admin access only for trusted platform operators. The current account cannot revoke its own access. Access changes are audited.

## Plans

Edit plan descriptions and maximum team sizes. Plans are non-billing operational configuration; there are no prices, subscriptions or payment controls.

## Audit trail

Review recent recorded salon and admin actions. The API returns at most 200 newest events. Avoid copying customer contact details into comments or audit metadata.

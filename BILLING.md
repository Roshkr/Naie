# Billing status — deferred

## Current release

Naie does **not** process payments, sell subscriptions, store payment methods, collect taxes, or model invoices. Stripe checkout, webhooks, billing portal, subscription state and payment UI are intentionally absent.

The merchant country is India and customer-facing currency is INR. The Marketplace Stripe setup offered for this project only exposed a US/Canada sandbox configured for USD/CAD. That is incompatible with the approved launch, so no Stripe resource was provisioned and no fake Stripe checkout or local billing simulation was added.

## Operational plans are not billing

The `plans` catalog and each salon’s `plan_code` currently control only a descriptive platform tier and a maximum staff count. A super-admin can edit those operational limits and assign a tenant tier. There is no plan price, checkout, subscription, renewal, entitlement grace period or revenue reporting.

Do not charge or represent a salon as paid. When India/INR payment setup becomes available, select a supported payment provider, obtain explicit product and tax requirements, and design billing as a separate approved project.

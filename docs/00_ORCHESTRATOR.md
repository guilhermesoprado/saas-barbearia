# Barber OS — Orchestrator Baseline

## 1. Product Summary

**Barber OS** is a SaaS for barbershops with two frontends:
- **App do Cliente** — client-facing booking, subscription status, and history.
- **Sistema Interno** — internal management: schedule, finances, commissions, dashboard.

## 2. Architecture Decisions (ADR Log)

| # | Decision | Rationale | Date |
|---|----------|-----------|------|
| ADR-001 | Next.js (App Router) monorepo for web | SSR for client app SEO, shared code between client & internal | 2026-02-28 |
| ADR-002 | Supabase (Postgres + Auth + RLS) | Built-in multi-tenant RLS, auth, real-time; fast MVP delivery | 2026-02-28 |
| ADR-003 | Multi-tenant via `tenant_id` FK + RLS policies | Simplest isolation that scales; no schema-per-tenant overhead | 2026-02-28 |
| ADR-004 | Vertical slices delivery order | Foundation → Tenant/Auth → Services → Schedule → Subscriptions → Financial → Dashboard | 2026-02-28 |
| ADR-005 | Styling: Tailwind CSS + shadcn/ui | Rapid, consistent UI; accessible components out of the box | 2026-02-28 |

## 3. Scope Boundaries (MVP)

### In Scope
- Multi-tenant (user can belong to multiple barbershops, one "active")
- Service management (CRUD, fixed duration, commission %)
- Schedule (time slots, multi-service booking / combos)
- Subscriptions (1 active per barbershop, configurable plans with service benefits)
- Financial control (revenue + expenses, expense attribution to barber)
- Commission calculation (fixed % per service)
- Dashboard (financial + operational metrics)

### Out of Scope (Extensibility Only)
- Online payment integration (prepare contract/interface only)
- Notifications (push, email, SMS)
- Mobile native apps

## 4. Delivery Slices (Ordered)

| Slice | Name | Key Deliverables |
|-------|------|-----------------|
| S0 | Project Foundation | Repo setup, DB schema, auth, RLS, design system |
| S1 | Tenant & User Management | Tenant CRUD, user↔tenant association, active tenant switch |
| S2 | Service Catalog | Service CRUD (name, duration, price, commission %) |
| S3 | Schedule & Booking | Availability grid, multi-service booking, status flow |
| S4 | Subscriptions | Plan CRUD, client subscription, benefit enforcement |
| S5 | Financial Control | Revenue (auto from bookings), expenses CRUD, barber attribution |
| S6 | Commissions | Commission calc engine, barber commission report |
| S7 | Dashboard | Financial KPIs, operational metrics, date filters |

## 5. Change Request Log

| # | Description | Impact | Status | Date |
|---|-------------|--------|--------|------|
| — | (none yet) | — | — | — |

# Assured — Compliance Platform

A Compliance Lite configurable web app for Australian ECEC services under the National Quality Framework (NQF). Monitors educator ratios, policy currency, incident obligations (Reg 176), mandated records, QIP progress, and approval workflows — with a full immutable audit log.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/assured run dev` — run the frontend (port 24691, proxied at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run typecheck:libs` — rebuild lib declarations (run this after schema changes before server typecheck)
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 18 + Vite, Wouter (routing), TanStack Query, Tailwind CSS, shadcn/ui, Recharts, Lucide
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for API contract
- `lib/db/src/schema/` — all Drizzle table definitions (obligations, policies, incidents, ratios, records, qip, approvals, audit-log)
- `lib/db/src/schema/index.ts` — barrel export for all tables
- `artifacts/api-server/src/routes/` — Express route handlers per domain
- `artifacts/api-server/src/lib/audit.ts` — shared audit log helper
- `artifacts/assured/src/pages/` — React page components (dashboard, ratios, policies, incidents, records, qip, approvals, audit-log)
- `artifacts/assured/src/App.tsx` — app shell, sidebar nav, routing

## Architecture decisions

- Contract-first: OpenAPI spec → Orval codegen → typed React Query hooks + Zod schemas used in both client and server
- All audit-able writes call `logAction()` from `artifacts/api-server/src/lib/audit.ts` — immutable append-only ledger
- Date fields in DB stored as `text` (ISO string); Zod parses them as `Date` objects — routes must call `String(date)` before DB insert/update
- `pnpm run typecheck:libs` must be run after any `lib/db` schema change before `api-server` typecheck will pass (stale declarations)
- Seed data covers realistic ECEC scenarios: ratio breaches, Reg 176 deadlines, missing WWCC, policy review overdue

## Product

- **Readiness Cockpit** — live system posture with NQS quality area progress bars and recent activity feed
- **Ratios & Quals** — real-time educator-to-child ratio snapshots per room, educator WWCC/first-aid expiry tracking
- **Policy Currency** — policy register with review cadence and superseded-policy flagging
- **Incidents** — Reg 176 incident register with real-time countdown timers for notification deadlines
- **Mandated Records** — records readiness score by category (enrolment, WWCC, staff, medical, attendance)
- **Quality Improvement** — QIP item tracking with Recharts coverage chart across all 7 NQS quality areas
- **Approvals** — human-gated approval queue with risk-tier badges and Approve/Reject actions
- **Audit Log** — immutable chronological ledger of all compliance actions

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm run typecheck:libs` before `pnpm --filter @workspace/api-server run typecheck` after any DB schema change
- Date fields (expiryDate, targetDate, notificationDeadline) stored as text in DB — convert with `String()` before insert
- Wouter `<Link>` renders as `<a>` — do not nest an `<a>` inside it (use className prop on Link directly)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details

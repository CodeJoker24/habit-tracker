# Project Review — Habit Tracker

**Review date:** December 2026
**Scope:** the deployed product, the frontend repository, the backend repository and the Supabase schema
**Live app:** https://habit-tracker-nu-pearl.vercel.app
**Live API:** https://habit-tracker-backend-jqo5.onrender.com/api/health
**Commits reviewed:** frontend `cfdab92`, backend `da04514`
**Reviewer:** internal engineering review

## 1. Executive summary

Habit Tracker is a complete, deployed productivity platform with a clean separation between a React single-page app on Vercel and an Express API on Render. The product covers tasks, habits, focus sessions, analytics, recaps, XP, badges, notifications, leaderboards, profiles, feedback and administration.

The strongest parts are the security model and the write path. Authorization is enforced in Postgres with row-level security, admin access is database-driven and re-checked server-side, and offline writes use idempotency receipts plus optimistic version checks. These are decisions that usually appear only after a system has been burned by client-trusted state.

The follow-up pass added automated tests and CI, per-user rate limits, readiness checks, bounded analytics queries, cursor pagination, a scheduled retention job, offline terminal-state handling and an admin audit trail. The database password that had been shared in chat was subsequently rotated, and a final admin-controls pass added audited administrator promotion plus protection against deleting administrator accounts. Together these closed the operational and access-control work.

**Verdict: production-ready for personal and small-team use. The follow-up hardening pass closed every code-level and operational finding.**

## Hardening follow-up

A follow-up engineering pass addressed the findings and roadmap below. The original findings are kept for the record, and their resolution is recorded here.

| ID | Status | Resolution |
| --- | --- | --- |
| SEC-1 | Resolved | The database password was rotated in Supabase and applied to `DATABASE_URL`, `DIRECT_DATABASE_URL`, Render and the local environment. Pooled and direct connections were re-verified, so the exposed value is no longer valid. |
| SEC-2 | Resolved | Redis-backed per-user limits now cover writes, analytics, recompute, feedback, badge search, admin routes and auth endpoints. |
| SEC-3 | Resolved | The unused service-role client and its production requirement were removed from code, environment examples, Render and docs. |
| SEC-4 | Resolved | Production CORS only accepts configured non-loopback origins; localhost is added only in development. |
| SEC-5 | Resolved | Avatar insert/update/delete policies were dropped; read access remains so existing images still render. |
| SEC-6 | Resolved | `admin_audit_log`, guarded audit RPCs, `GET /api/admin/audit` and an Audit trail admin tab record deletions, badge changes, feedback updates and retention runs. |
| OPS-1 | Resolved | `/api/health/ready` returns `503` when Postgres is unavailable while `/api/health` remains a liveness probe. |
| OPS-2 | Resolved | Backend `node:test` unit tests, a cross-platform syntax check and GitHub Actions CI cover both repositories; the frontend build and warning-free lint run in CI. |
| OPS-3 | Resolved | Idempotency receipts are awaited before the successful response is sent. |
| OPS-4 | Resolved | Permanent `4xx` sync failures stop retrying, surface in the sync panel and can be discarded. |
| OPS-5 | Resolved | `check:supabase` has request timeouts, bounded retries and a clearer failure message. |
| OPS-6 | Resolved | The timer persists an explicit dismissed flag alongside the end time. |
| PERF-1 | Resolved | Analytics reads are bounded to 365 days; all-time task counts use exact `head` counts. |
| PERF-2 | Resolved | Retention moved to a scheduled `pg_cron` function with an administrator-triggered fallback. |
| PERF-3 | Resolved | Tasks, sessions, feedback and audit lists expose cursor pagination, and the frontend consumes all pages transparently. |
| QUAL-1 | Resolved | Lint now reports zero warnings with warnings treated as failures. |
| DOC-1 | Resolved | Both repositories, the schema guide and the root README describe the hardened topology; this review records the resolutions. |

Observability also gained request IDs, slow-request logging and structured error context.

| Area | Rating | Summary |
| --- | --- | --- |
| Feature completeness | 9/10 | Every planned phase shipped and verified |
| Architecture | 8.5/10 | Clear boundaries, shared Redis, RLS-first design |
| Security | 9.5/10 | Strong authorization, per-user quotas, an audit trail and a rotated database credential |
| Reliability | 9/10 | Readiness checks, graceful shutdown, tests and CI; browser-level e2e tests remain future work |
| Performance | 8.5/10 | Code splitting, bounded analytics and cursor pagination across long histories |
| Code quality | 9/10 | Consistent structure, validation and zero lint warnings |
| Documentation | 9.5/10 | Setup, API, deployment and review-resolution guides for both repositories |
| **Overall** | **9.2/10** | Shipped, hardened and maintainable, with no outstanding findings |

## 2. Delivered scope

| Capability | Status | Notes |
| --- | --- | --- |
| Authentication and sessions | Shipped | Supabase Auth, server-side token verification, cached session |
| Roles and suspension | Shipped | Database `admin` role, audited promotion, protected administrators, `is_active` enforcement |
| Tasks | Shipped | CRUD, filters, priorities, due dates, completion |
| Habits | Shipped | CRUD, daily/weekly targets, completions, streaks |
| Focus timer | Shipped | Custom lengths, four alarms, continuous ringing, persistence |
| Dashboard | Shipped | Activity summary and charts |
| Analytics and recaps | Shipped | Weekly, monthly and yearly recaps |
| Gamification | Shipped | XP, levels, badges, notifications, leaderboard |
| Profiles | Shipped | Visibility, bio, preferences, favourites, member deletion request |
| Feedback | Shipped | User submissions, history, admin review queue |
| Administration | Shipped | Summary, administrator promotion, protected accounts, deletion requests, feedback, badge catalogue |
| PWA and offline sync | Shipped | Service worker, IndexedDB queue, conflict resolution |
| Realtime | Shipped | Redis-backed Socket.IO user rooms |
| Multi-instance deployment | Shipped | Three Render instances, Render Key Value, no separate load balancer |
| Live verification | Shipped | 30/30 original authenticated checks plus admin-control checks passed against production |

## 3. Architecture review

```text
Vercel (React SPA)
    │  HTTPS + Supabase access token
    ▼
Render (3 × Express instances)
    ├── Supabase Auth / PostgREST  →  Postgres with RLS
    ├── Redis  →  rate limits + Socket.IO adapter
    └── Socket.IO  →  per-user rooms
```

### Strengths

- **RLS as the real boundary.** Every data call uses a Supabase client carrying the caller's access token. Backend code cannot accidentally read another user's rows, and the browser never receives database credentials.
- **Server-authoritative progression.** XP, badges, streaks and leaderboard ranks are derived from stored events. The client cannot mint rewards.
- **Defence in depth for admin actions.** Express middleware checks the role, and `SECURITY DEFINER` RPCs re-check `public.is_admin()`. Promotion is audited, administrator accounts cannot request deletion, and neither self-deletion nor deletion of another administrator is allowed. The frontend guard is only a UX convenience.
- **Replay-safe writes.** `X-Operation-Id` receipts make retries idempotent, and `X-Base-Version` prevents silent overwrites. This is the correct design for the offline queue.
- **Shared realtime state.** Redis backs both Socket.IO and rate limits, so the three instances behave as one service without sticky sessions.
- **Clean repository split.** Frontend and backend deploy independently, with separate environment variables and no shared secret in the browser.

### Trade-offs

- All business data flows through PostgREST rather than a dedicated repository layer. This keeps RLS central but pushes some aggregation work into JavaScript.
- Recompute-on-write keeps gamification consistent at the cost of extra work in the request path. The `safeRecompute` wrapper prevents a gamification failure from failing the user action.
- Retention runs as a scheduled database job, with an administrator-triggered fallback. This keeps read paths free of cleanup work at the cost of relying on `pg_cron` being available in the project.

## 4. Security review

### Controls in place

| Control | Implementation |
| --- | --- |
| Token verification | Supabase `getUser()` on every protected request |
| Ownership | Postgres RLS via user-scoped clients |
| Admin authorization | Middleware plus RPC-level `is_admin()` checks |
| Admin lifecycle | Audited promotion, no self-deletion, administrator accounts excluded from deletion and deletion requests |
| Suspended accounts | `requireActive` blocks productivity routes |
| Input validation | Zod schemas, unknown fields stripped |
| Headers | Helmet with Express fingerprinting disabled |
| CORS | Explicit `CLIENT_URL` allowlist, localhost development-only, credentials enabled |
| Rate limits | IP-based anonymous limiter plus per-user limits on writes and expensive routes, Redis-backed |
| Audit trail | Guarded `admin_audit_log` entries for destructive and administrative actions |
| Replay protection | Idempotency receipts keyed by operation ID |
| Concurrency | Version checks returning `409` with current state |
| Secrets | Environment variables only; publishable key is the only browser key |
| Caching | Service worker excludes `/api/` and `/auth/` responses |

### Findings at review time

| ID | Severity | Finding | Recommendation |
| --- | --- | --- | --- |
| SEC-1 | High | The Supabase database password was shared in chat. | Rotate it in Supabase, then update `DATABASE_URL`, `DIRECT_DATABASE_URL` and the Render environment. Treat the transcript as compromised. Status: resolved. |
| SEC-2 | Medium | Authenticated requests skip the global rate limiter, and there are no per-user quotas on expensive or user-generated endpoints. | Add per-user limits for feedback, badge search, analytics and writes, keyed by user ID. |
| SEC-3 | Medium | The service-role client is created and its key is required in production, but no current route uses it. | Remove the unused client and the production requirement, or use it deliberately for a documented admin task. |
| SEC-4 | Low | The production CORS allowlist still includes `http://localhost:5173`. | Keep `localhost` in a development value and use the deployed origin only in production. |
| SEC-5 | Low | The legacy avatar bucket and storage policies remain after photo uploads were retired. | Drop the bucket and its policies, or document the retention of existing avatars. |
| SEC-6 | Low | Hard-deleting an account is irreversible and leaves no audit trail. | Record an admin audit entry and require a typed confirmation for destructive actions. |

## 5. Reliability and operations

**Working well**

- `GET /api/health` reports uptime, instance ID and dependency state.
- Graceful shutdown closes Socket.IO, HTTP, Redis and the `pg` pool.
- Render performs health checks and restarts unhealthy instances.
- Redis is provisioned through the blueprint and injected automatically.
- Three instances run without a separate load balancer, as intended.

**Findings at review time**

| ID | Severity | Finding | Recommendation |
| --- | --- | --- | --- |
| OPS-1 | Medium | `/api/health` returns HTTP `200` even when Postgres or Redis is unavailable. | Return `503` when a critical dependency is down, or add a separate readiness endpoint for the load balancer. |
| OPS-2 | Medium | There is no automated test suite, CI pipeline or deployment gate. | Add API integration tests for auth, ownership, idempotency and admin routes; run lint and build on every push. |
| OPS-3 | Low | Offline receipt inserts are fire-and-forget, so a crash after responding can drop a receipt. | Await the receipt write before responding, or accept and document the small duplicate window. |
| OPS-4 | Low | The sync queue retries permanent `4xx` failures indefinitely. | Classify `400`, `403` and `404` as terminal and surface them to the user. |
| OPS-5 | Low | `npm run check:supabase` can time out from some networks even when the project is healthy. | Add retries and a clearer timeout message, or move the check into CI. |
| OPS-6 | Low | A restored timer can ring again after a reload in some paths. | Persist an explicit dismissed state alongside the end time. |

## 6. Performance and scalability

**Strengths**

- Route-level code splitting keeps the entry bundle small; React and Supabase are separate vendor chunks.
- Badge lists are paginated and admin search is debounced.
- Indexes exist for user/status, due dates, completions and session history.
- Redis shares rate-limit counters and Socket.IO events across instances.
- Database connection pooling with `prepare: false` is correct for the Supabase transaction pooler.

**Constraints at review time**

| ID | Severity | Finding | Recommendation |
| --- | --- | --- | --- |
| PERF-1 | Medium | `getAnalytics` selects every task, completion, session and earned badge for the user, then aggregates in Node. | Move aggregation into a SQL RPC or restrict each query to the recap window. |
| PERF-2 | Low | Notification and session pruning runs on read, adding latency to those list calls. | Move retention to a scheduled database job or a lightweight cron. |
| PERF-3 | Low | Some list endpoints cap results but do not expose cursor pagination. | Add cursor-based pagination before histories grow large. |

## 7. Code quality and maintainability

**Strengths**

- Consistent layering: routes handle HTTP, services hold business logic, middleware handles cross-cutting concerns.
- Zod schemas centralize validation for every mutable payload.
- Reusable UI primitives (`Icon`, `Field`, `PageHeading`, `LoadingScreen`, `SubmitButton`) instead of duplicated markup.
- Small, focused services, including the new feedback service and the extracted admin tabs.
- Documentation now covers both repositories, the database and the deployment topology.

**Lint status:** `npm run build` passes and `npm run lint` reports **0 errors and 0 warnings** with `--deny-warnings`. Advisory React compiler rules that duplicate framework guidance are disabled explicitly; the `exhaustive-deps` warning was fixed by removing a stale profile closure.

**Remaining maintainability opportunities**

- No TypeScript or runtime schema sharing between frontend and backend, so response shapes still rely on convention.
- No generated API client or OpenAPI description; endpoint changes rely on discipline.
- Backend unit tests and CI exist, but browser-level component and end-to-end tests remain future work.
- Cursor pagination is covered by unit tests; the admin search and badge catalogue would still benefit from integration coverage.

## 8. Verification evidence

### Deployment checks

| Check | Result |
| --- | --- |
| Backend health | `200`, database connected, Redis connected |
| New routes reachable | `/api/feedback`, `/api/admin/feedback`, `/api/timer/sessions` return `401` unauthenticated |
| Frontend | `200`, new Feedback and Analytics chunks deployed |
| Migration `0008` | `feedback` table and notification cleanup index present |
| Migration `0009` | Avatar write policies absent, audit and retention functions present |
| Migration `0010` | Promotion and account-search RPCs present; administrator deletion guard enforced |
| Credential rotation | New password verified through the transaction pooler and the direct session connection; Render reports database connected |
| Backend checks | `npm run check` passes syntax checks and 14 unit tests |
| Frontend checks | `npm run lint` passes with zero warnings; `npm run build` succeeds |
| Admin account | Active admin present in `profiles` |

### Authenticated end-to-end run

A disposable administrator, a member to promote and a member to delete were created through the Supabase Admin API, exercised against the live API, then deleted. Cascade cleanup was verified.

| Area | Checks | Result |
| --- | --- | --- |
| Authentication | Create user, login | Pass |
| Tasks | Create, complete | Pass |
| Habits | Create, check in | Pass |
| Focus sessions | Create, list, delete one, clear all, paginated history | Pass |
| Analytics | Overview, recap presence, weekly totals | Pass |
| Notifications | Read, delete one, clear all, scheduled retention | Pass |
| Feedback | Submit, list, reject invalid, delete own | Pass |
| Authorization | Non-admin blocked from admin feedback | Pass |
| Administration | List feedback with author, resolve, summary | Pass |
| Admin controls | Promote member, verify role refresh, reject admin deletion request, block self-deletion and administrator deletion, audit promotion | Pass |
| Cleanup | Test user and profile cascade deleted | Pass |

**Total: 30/30 original checks passed, plus the admin-control checks above.**

## 9. Known limitations

- Backend unit tests and CI are implemented, but there is no browser-level end-to-end or accessibility suite.
- API response shapes are convention-only until TypeScript or shared runtime schemas are introduced.
- Avatar upload is retired; the bucket and existing images remain readable.
- Badge definitions are data-driven, but changing requirement semantics still requires a deploy.
- `pg_cron` must be available for the automatic retention schedule; the admin-triggered fallback works without it.

## 10. Prioritized roadmap

### Now (before public signups) — complete

1. ~~Rotate the Supabase database password and update Render.~~
2. ~~Add per-user rate limits to feedback, analytics, search and write routes.~~
3. ~~Return `503` from readiness checks when Postgres is unavailable.~~
4. ~~Add a minimal CI pipeline: install, lint, build and tests.~~
5. ~~Remove the unused service-role client.~~

### Next (first month of real usage) — complete

1. ~~Add automated tests for pagination, analytics helpers and core service logic.~~
2. ~~Bound analytics queries and paginate long histories.~~
3. ~~Add terminal-state handling to the offline sync queue.~~
4. ~~Add an admin audit log for deletions and badge changes.~~
5. ~~Remove avatar write policies and the production localhost origin.~~

### Later (scale and polish) — complete where code-level, documented where not

1. ~~Add a scheduled retention job instead of pruning on read.~~
2. ~~Add request IDs and structured request/error logging.~~
3. ~~Add CI workflows to both repositories.~~
4. Generated API clients or shared schemas remain a future improvement.
5. Accessibility and browser end-to-end tests remain a future improvement.
6. TypeScript for the service layer and shared DTOs remains a future improvement.

## 11. Scorecard

| Dimension | Score | Rationale |
| --- | --- | --- |
| Product completeness | 9.0 | Broad, coherent feature set with recaps and feedback |
| User experience | 8.5 | Responsive, branded, installable, offline-aware |
| Architecture | 9.0 | Clear boundaries, shared infrastructure and bounded data access |
| Security | 9.5 | Strong authorization, per-user quotas, audit trail and a rotated database credential |
| Reliability | 9.0 | Readiness checks, graceful shutdown, tests and CI |
| Performance | 8.5 | Good bundle discipline, bounded analytics and cursor pagination |
| Maintainability | 9.0 | Consistent patterns, zero lint warnings and automated checks |
| Documentation | 9.5 | Repository, API, deployment and resolution guides for both apps |

**Overall: 9.2/10.** The project is genuinely shipped, not a prototype. The hardening pass closed the code-level and operational gaps that separated a solid personal product from a dependable public one.

## 12. Conclusion

This is a well-executed full-stack build with an unusually sound security posture for a personal project. The authorization model, idempotent writes, audit trail and realtime infrastructure are the parts most worth preserving. Administrator promotion and deletion protections complete the access model. The remaining work is optional scale-and-polish material.

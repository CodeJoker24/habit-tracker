# Habit Tracker — Frontend

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-offline%20ready-5A0FC8?logo=pwa&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)
![Live](https://img.shields.io/website?url=https%3A%2F%2Fhabit-tracker-nu-pearl.vercel.app&label=app)

A dark, responsive productivity app for planning tasks, building habits and running focus sessions. Progress turns into XP, levels, badges and leaderboards, with weekly, monthly and yearly recaps to show the trend.

- **Live app:** https://habit-tracker-nu-pearl.vercel.app
- **Backend API:** https://habit-tracker-backend-jqo5.onrender.com/api/health
- **Backend repository:** https://github.com/CodeJoker24/habit-tracker-backend
- **Project review:** [`PROJECT_REVIEW.md`](PROJECT_REVIEW.md)
- **Status:** Deployed and production-ready; every finding in the project review is resolved.

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Routes](#routes)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [PWA and offline behaviour](#pwa-and-offline-behaviour)
- [Design system](#design-system)
- [Scripts](#scripts)
- [Deployment](#deployment)

## Features

### Productivity

- **Tasks:** create, edit, filter and complete tasks with priorities, categories and due dates.
- **Habits:** daily or weekly targets, completion history and streak tracking.
- **Focus timer:** persistent countdown with custom lengths, four alarm sounds, volume control and a test alarm. The alarm rings until dismissed and survives navigation.
- **Dashboard:** today at a glance, task and habit charts, recent focus sessions and quick links.
- **Analytics:** activity series plus weekly, monthly and yearly recaps for completed tasks, habit check-ins, focus minutes, sessions and badges earned.

### Progression

- XP, levels and streaks calculated by the backend from real activity.
- A database-driven badge catalogue with rarities, categories, progress and hidden badges.
- Rewards inbox with unread state, mark one or all as read, delete one and clear all.
- Leaderboard of active members.
- Realtime refresh of XP, badges and notifications through authenticated Socket.IO rooms.

### Account and administration

- Supabase Auth with register, login, forgot password and reset password flows.
- Cached session/profile so protected routes do not flash on every visit.
- Profile page with visibility, bio, location, date of birth, favourite badges and account deletion requests for non-administrator accounts.
- Feedback page for suggestions and bug reports with submission history.
- Single admin area with overview, administrator promotion, protected administrator accounts, member deletion requests, feedback review, badge catalogue management, an audit trail and retention controls.
- Avatar display for existing profiles; photo uploads are retired.

### Experience

- Installable PWA with a versioned service worker, update banner and offline fallback page.
- IndexedDB cache and sync queue for task, habit and timer changes.
- Optimistic UI with operation IDs, retry backoff, explicit conflict choices and terminal handling for rejected writes.
- Cursor pagination is consumed transparently so long task, session, feedback and audit histories stay complete.
- Route-level code splitting, skeleton and loading states.
- Responsive sidebar shell with a keyboard-accessible mobile drawer.
- Custom modal confirmations, inline validation and accessible form controls.

## Tech stack

| Area | Choice |
| --- | --- |
| UI | React 19, React Router 7 |
| Build | Vite 8 with the React plugin |
| Styling | Tailwind CSS 4 with a custom Egyptian Blue / slate / scarlet palette |
| Charts | Recharts 3 |
| HTTP | Axios with interceptors |
| Auth | Supabase JS (`sb_publishable_` key in the browser) |
| Realtime | Socket.IO client over WebSocket |
| Notifications | SweetAlert2 |
| Offline | Service worker, Cache Storage and IndexedDB |
| Linting | Oxlint |
| Deployment | Vercel with SPA rewrites |

## Routes

| Path | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Landing page |
| `/login`, `/register` | Public | Authentication |
| `/forgot-password`, `/reset-password` | Public | Password recovery |
| `/dashboard` | Signed in | Overview, charts and recent activity |
| `/tasks` | Signed in | Task management |
| `/habits` | Signed in | Habit tracking and streaks |
| `/timer` | Signed in | Focus timer and session history |
| `/analytics` | Signed in | Activity charts and recaps |
| `/rewards` | Signed in | XP, badges, notifications and leaderboard |
| `/feedback` | Signed in | Submit and review feedback |
| `/profile` | Signed in | Profile, preferences and account actions |
| `/admin` | Admin | Overview, feedback, badges, audit trail and retention |
| `*` | Public | Branded not-found page |

## Architecture

```text
React app
├── AuthContext        session, profile and role, cached locally
├── TimerContext       persistent countdown, alarm loop and session save
├── services/          Axios API modules, Supabase, realtime, offline queue
├── routes/            lazy-loaded route tree with guards
└── pages/             feature screens and the admin tabs
```

Data flow:

1. The app authenticates directly with Supabase Auth and stores the session.
2. API calls go to the Render backend with `Authorization: Bearer <access-token>`.
3. The backend validates the token and applies Postgres RLS through a user-scoped Supabase client, so the browser never needs database credentials.
4. Mutations may be queued in IndexedDB with an operation ID and base version. On reconnect, the sync service replays them; the backend deduplicates them and returns `409` for stale updates.
5. Socket.IO connects with the same access token and joins a user room for live XP, badge and notification updates.

The service worker caches only the app shell and static assets. It never caches `/api/` or `/auth/` responses, so private data and tokens stay out of Cache Storage.

## Project structure

```text
public/
├── manifest.webmanifest   installable app metadata
├── sw.js                  versioned shell cache, offline fallback, sync trigger
├── offline.html           fallback when navigation is unavailable
└── icons/                 brand icon
src/
├── assets/                hero artwork and design assets
├── components/            layout, forms, icons, status and update UI
├── context/               AuthContext and TimerContext
├── hooks/                 useAuth, useTimer, useHealth
├── layouts/               authenticated app shell
├── pages/                 dashboard, tasks, habits, timer, analytics,
│                          rewards, feedback, profile, auth and admin
├── routes/                lazy routes and route guards
├── services/              API, auth token, Supabase, realtime, PWA,
│                          offline store and sync queue, alarms
└── utils/                 shared helpers
```

## Getting started

Prerequisites: Node.js 20+ and npm, plus a running backend or the public API.

```bash
git clone https://github.com/CodeJoker24/habit-tracker.git
cd habit-tracker
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env`.

Vite prints the local URL, usually `http://localhost:5173`. With `VITE_API_BASE_URL=/api`, the dev server proxies `/api` to `http://localhost:5000`, so run the backend locally as well.

To work against the deployed API instead, set:

```bash
VITE_API_BASE_URL=https://habit-tracker-backend-jqo5.onrender.com/api
```

The backend adds `http://localhost:5173` to its CORS allowlist in development. Production only accepts the deployed Vercel origin.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Backend base path. Use `/api` locally with the Vite proxy, or the full Render URL plus `/api` |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Publishable/anon key. This key is public by design and protected by RLS |

Only `VITE_` variables reach the browser bundle. Never put the Supabase secret key, database URL or Redis URL in this project. `.env.production` holds the deployed Supabase URL and publishable key; values set in the Vercel dashboard override it.

## PWA and offline behaviour

- `registerPWA()` registers `/sw.js` at the root scope. New workers wait until the user accepts the update banner, then the page reloads once.
- The worker precaches the app shell, serves an offline page for failed navigations and uses cache-first for hashed assets.
- The API is intentionally excluded from the cache. Live data comes from the backend or the IndexedDB snapshot.
- Queued mutations are scoped by user ID and replayed on `online`, on tab visibility and through Background Sync where supported.
- Conflicts surface a choice between keeping the server version or retrying the local edit.
- Permanent `4xx` failures stop retrying and appear in the sync panel so they can be reviewed and discarded.
- The focus timer stores its end time and dismissal state, so a reload restores the countdown without re-ringing an alarm that was already dismissed.
- Users can delete notifications, feedback, tasks, habits and focus sessions. The backend prunes read notifications after 30 days and focus sessions after one year on a daily schedule.

## Design system

- **Egyptian Blue** `#1034A6` anchors the sidebar, hero and brand surfaces.
- **Slate** neutrals provide the dark app background and text hierarchy.
- **Scarlet** `#E5484D` / `#C62F3C` marks primary actions, active navigation, charts and destructive actions.
- Public pages use a full-width hero; signed-in pages use a fixed sidebar with a mobile drawer.
- Shared primitives live in `components/` rather than page-local copies, and route-level lazy loading keeps the initial bundle small.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server with API proxy |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run Oxlint with warnings treated as failures |

The build splits vendor code into React and Supabase chunks and lazy-loads each page, keeping the entry bundle small. GitHub Actions runs `npm ci`, `npm run lint` and `npm run build` on every push and pull request.

## Deployment

Deploy on Vercel with the repository root as the project directory.

| Setting | Value |
| --- | --- |
| Framework preset | Vite |
| Build command | `npm run build` |
| Output directory | `dist` |
| Environment variables | `VITE_API_BASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` |

`vercel.json` rewrites every path to `index.html` so client-side routes resolve on refresh. After deploying, add the Vercel origin to the backend `CLIENT_URL` and to the Supabase Auth redirect allowlist for password recovery.

## Related

- Backend API and repository: https://github.com/CodeJoker24/habit-tracker-backend
- Live backend health: https://habit-tracker-backend-jqo5.onrender.com/api/health
- Project review: [`PROJECT_REVIEW.md`](PROJECT_REVIEW.md)

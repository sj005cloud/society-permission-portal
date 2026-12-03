# Society Permission Portal

Campus society permission workflow for three kinds of users:

| Who | What they can do |
|---|---|
| **Student** (society member) | See their societies, team, upcoming (approved) events and approved permissions. |
| **General Secretary** (per society) | Create events and permissions (room booking, night intime extension, PR desk, flex/hoarding, …), submit them for approval, fix flagged ones, re-create rejected ones, add members. |
| **Faculty** – 3 approval levels | **Faculty President → ADOSA → DOSA.** Each level can **Approve**, **Flag** (must say what is wrong) or **Reject** (must give a reason). |

```
GS submits ─▶ Faculty President ─▶ ADOSA ─▶ DOSA ─▶ CONFIRMED
                  │                  │        │
                  ├─ Flag   → back to the GS with a note; GS edits and resubmits (starts again at level 1)
                  └─ Reject → final. GS creates a NEW permission (one click, pre-filled from the rejected one)
```

## Repo layout

```
src/            React frontend (TanStack Start) – the original UI, now talking to the API
backend/        Express + PostgreSQL API  (see backend/src/workflow.js for the approval rules)
render.yaml     One-click Render deployment (database + API + website, no Docker)
```

## Run locally

```bash
# 1. database
createdb society_portal

# 2. API  (http://localhost:3001) – creates tables and demo data on first start
cd backend && cp .env.example .env     # edit DATABASE_URL / JWT_SECRET if needed
npm install && npm start

# 3. website  (http://localhost:3000)
cd .. && cp .env.example .env          # VITE_API_URL=http://localhost:3001
npm install && npm run dev
```

Demo logins (password = `SEED_PASSWORD`, default `User@123`):
`member@thapar.edu` (student) · `soc@thapar.edu` (General Secretary of GDG & CCS) ·
`faculty@thapar.edu` (Faculty President) · `adosa@thapar.edu` · `dosa@thapar.edu` · `admin@thapar.edu`

Backend tests (need a Postgres; they wipe the `DATABASE_URL` schema, so point it at a scratch DB):

```bash
cd backend && DATABASE_URL=postgres://postgres:postgres@localhost:5432/society_portal_test npm test
```

## Deploy on Render (no Dockerfile)

1. Push this repo to GitHub (`sj005cloud/...`).
2. Render dashboard → **New → Blueprint** → select the repo. Render reads `render.yaml` and creates:
   Postgres `society-portal-db`, API `society-portal-api`, website `society-portal-web`.
3. When prompted, set `SEED_PASSWORD` (demo accounts' password). Optionally `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
4. Check the API's public URL. If it is **not** `https://society-portal-api.onrender.com` (name was taken),
   edit `VITE_API_URL` on the website service to the real URL and redeploy it.

Notes
- Free Render services sleep when idle; the first request after a pause can take ~50 s (the app waits for it).
- Free Render Postgres expires after 30 days – upgrade the plan or export the data before then.
- After the first boot set `SEED_DEMO=false` and create real users/societies (see below).
- The old `Dockerfile` in the repo root is a dev-only leftover and is **not** used by Render.

## Managing data

Admin (`ADMIN_EMAIL` account) endpoints: `POST /admin/users`, `POST /admin/societies`
(with `facultyPresidentId`), `POST /admin/societies/:id/members` (assign `GENERAL_SECRETARY`, `HEAD`, …),
`GET /admin/stats`. General Secretaries add/remove their own members (UI: *Team Info → Add Member*).

## API summary (all JSON, `Authorization: Bearer <token>`)

| | |
|---|---|
| `POST /auth/login` · `GET /auth/me` · `PATCH /auth/profile` · `PATCH /auth/change-password` · `POST /auth/register` | auth |
| `GET /societies` · `GET /societies/:id` · `POST /societies/:id/join` · `DELETE /societies/:id/leave` · `POST/DELETE /societies/:id/members` | societies |
| `GET/POST /events` · `GET/PATCH /events/:id` · `POST /events/:id/submit` · `POST /events/:id/recreate` | events (each has an approval request) |
| `GET/POST /permissions` · `GET/PATCH /permissions/:id` · `POST /permissions/:id/submit` · `POST /permissions/:id/approval` `{toStatus, comment}` · `POST /permissions/:id/recreate` · `GET /permissions/meta` | permissions |
| `POST /permissions/:id/objections` · `POST /objections/:id/cede` | objections / comments |
| `GET /rooms` · `GET/POST /room-bookings` | rooms (double-booking returns 409) |
| `POST /files` · `GET /files/:id` | document uploads (stored in Postgres) |

### Adding a new kind of permission later
Add it to `PERMISSION_TYPES` in `backend/src/workflow.js` (no DB migration – extra fields go in `details`),
then add a form for it in `src/components/dashboard/permissions-tab.tsx`. It automatically gets the same 3-level approval.

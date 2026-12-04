# Repository Comparison and Backend Compatibility Map

**Survey date:** 2026-12-04  
**Current repository:** `atpugvaraa/student-permissions`, local branch `main` at `b96f3ef` during initial inspection  
**Reference repository:** `/Users/aaravgupta/Downloads/society-permission-portal`  
**Purpose:** record the differences and compatibility questions before implementing the combined product. The Downloads repo is a behavior/schema/UI reference, not a replacement repo or deployment target.

## Decisions and scope

- Keep the existing TanStack Start/Router + React + TypeScript application as the source of truth for the final app.
- The intended backend target is TanStack Start server endpoints/functions in this same repository, deployed with the app on Vercel. The downloaded Express/PostgreSQL implementation is the reference for behavior and schema, not a reason to deploy to Render.
- Keep the current UI and behavior intact while reconciling APIs. Use the supplied Figma PNGs as the current visual reference for matching portal screens, while adopting newer workflow/integration pieces selectively rather than choosing either repository wholesale.
- Preserve the existing PostgreSQL provider, data, and schema compatibility. The downloaded SQL schema has **not** been verified against the live database; do not run its migration, seed, or integration tests against production.
- No application source files were changed during this survey. `AGENTS.md`, `PROJECT_CONTEXT.md`, and Graphify output were already created as local, untracked context artifacts. The current app's `npm run build` passed during the initial inspection.

## Quick structural diff

### Broadly identical

- `api_new/`, `hooks/`, and `public/` are effectively identical between the two repos (ignoring `.DS_Store`). The API docs are shared references, not evidence that every documented endpoint is implemented in the downloaded server.
- The route set and most UI foundation are shared. `routeTree.gen.ts` differs in generated/formatting content, but the route paths are not meaningfully different.
- The checked deployment files `vercel.json`, `nitro.config.ts`, `tsconfig.json`, and `Dockerfile` match. The current `vite.config.ts` pins the Vercel preset; the Downloads version allows a `NITRO_PRESET` override for Render.

### Downloads-only root/backend additions

- `backend/` (Express API, PostgreSQL schema, tests, seed/migrate utilities)
- `render.yaml`, `.env.example`, `.npmrc`, `package-lock.json`
- The downloaded package pins Nitro to `3.0.1-alpha.2` and adds/pins some TanStack dependencies. The current app already builds for Vercel; do not copy dependency/deployment configuration wholesale without a tested reason.

### Frontend changes in Downloads

Added:
- `src/data/api.ts` — API calls plus adapters from backend response models to the existing dashboard view models
- `src/components/dashboard/faculty-dashboard.tsx`
- `src/components/dashboard/permission-detail.tsx`

Changed:
- `src/components/dashboard/gs-events.tsx`
- `src/components/dashboard/gs-team-info.tsx`
- `src/components/dashboard/member-overview.tsx`
- `src/components/dashboard/permissions-tab.tsx`
- `src/data/auth.ts`, `src/data/mock-data.ts`, `src/data/types.ts`
- `src/lib/utils.ts`
- `src/routes/index.tsx`, `src/routes/login.tsx`, `src/routes/signup.tsx`
- `src/services/api.client.ts`
- generated `src/routeTree.gen.ts` (no meaningful route additions found)

The downloaded UI changes connect event/permission, faculty approval, society membership, room, and file flows to live Express API calls, while the current repo has API-backed auth/event/admin services and mock/static data in some dashboard areas. This indicates newer integration/workflow coverage, but is not by itself proof of a newer visual design. The supplied PNGs have now been reviewed; the visual inventory and provisional page mapping are below. No application UI changes have been made.

## Figma PNG visual inventory and provisional page mapping

All 26 PNG exports in `/Users/aaravgupta/Downloads/Society Permission/` were reviewed. Per the project owner's direction, this audit uses the images and does not rely on the PDF. The PNG set mixes Society Permission portal views with a separate classes/course-calendar UI; do not apply every image to the portal.

The portal designs share a pale neutral canvas, maroon accents, rounded navigation and content surfaces, and desktop-oriented frames around 1440px wide. The supplied frames do not establish responsive/mobile behavior, so responsive adaptations must be designed and tested rather than inferred as exact Figma requirements. Duplicate/variant frames are listed together where they appear to show the same workflow.

| PNG export(s) | Design area / likely screen | Current app mapping | Adoption notes |
|---|---|---|---|
| `Gen-Sec-POV.png` | General Secretary dashboard / overview | `/` in `src/routes/index.tsx` → `GSOverviewTab` (`src/components/dashboard/gs-overview.tsx`), shared shell/sidebar in `index.tsx` | Direct portal match; update presentation while keeping current dashboard navigation and data behavior. |
| `Gen-Sec-Team-Info.png` | Society team / leadership | `/` → `TeamInfoTab` (`src/components/dashboard/gs-team-info.tsx`) | Direct portal match. |
| `Gen-Sec-Event-Ongoing.png`, `Gen-Sec-Event-Future.png` | General Secretary event lists/status groups | `/` → `GSEventsTab` (`src/components/dashboard/gs-events.tsx`) | Direct portal match; event state/status semantics must be resolved with the backend contract before changing labels or actions. |
| `Gen-Sec-Event-Create-Event.png`, `Gen-Sec-Event-Create-Event-1.png` | Event creation form/variants | Inline flow in `GSEventsTab` and dedicated `/create-an-event` (`src/routes/create-an-event.tsx`) | Reconcile the designs with both existing entry points; preserve draft creation, validation, upload, and navigation behavior. |
| `Gen-Sec-Event-Info.png` | Event detail/status | `/events/$eventId` (`src/routes/events.$eventId.tsx`) and event summaries in `GSEventsTab` | Likely match; compare the fields/actions with the current detail route before implementation. |
| `Gen-Sec-Permissions.png`, `Gen-Sec-Permissions-1.png`, `Gen-Sec-Permission Type.png`, `Gen-Sec-PR-Desk.png`, `Gen-Sec-Room-Booking.png`, `Gen-Sec-Night-Permi.png`, `Gen-Sec-Flex-Permi.png` | Permission overview/type selection and request forms | `/` → `PermissionsTab` (`src/components/dashboard/permissions-tab.tsx`) | Direct feature-area match. Existing UI has static/mock portions; any design-specific request type must be wired to real behavior, not left as a mock. Confirm terminology and approval actions against the Express reference and existing data. |
| `Member-POV.png`, `Member-POV-Overview.png` | Society member overview | `/` → `MemberOverviewTab` (`src/components/dashboard/member-overview.tsx`) | Direct portal match. The two frames appear to be a role shell and/or overview variant. |
| `Member-POV-Upcoming Events.png` | Member upcoming events | `/` → `MemberEventsTab` (`src/components/dashboard/member-events.tsx`) | Direct portal match. |
| `Member-POV-My Permissions.png` | Member permission list/status | `/` → shared `PermissionsTab` in `src/routes/index.tsx` | Portal match, but current member and GS views reuse one component. Design work must preserve role-specific visibility and avoid exposing management actions to members. |
| `Landing Page.png`, `Screen 1.png` | Landing/onboarding/profile-completion concepts | Candidate routes: `/`, `/login`, `/signup`; exact mapping is ambiguous from export names alone | Review the relevant frame against route content before assigning it. Preserve existing auth and signup/profile-completion flow. |
| `Admin POV.png` | Class-request/admin concept | No direct equivalent to current `AdminDashboard` (`src/components/dashboard/admin-dashboard.tsx`) | Appears to belong to the separate classes/course experience; do not reinterpret it as the society-permission admin dashboard. |
| `Admin - Event Calendar.png`, `Screen - Event Calendar.png`, `Screen - Event Calendar-1.png`, `Screen - Monthly Calendar.png`, `Screen - Yearly Back hover.png` | Event/month/year calendar views | No verified one-to-one current portal page/component match | These appear to be part of the separate classes/course calendar experience. Keep existing portal pages/features unless a matching portal requirement is confirmed; do not port the calendar UI solely because it is in the export folder. |

The PNGs provide a provisional visual target for the directly matching General Secretary, member, event, and permission views. The Downloads frontend is a useful behavior/integration reference but does not supersede this visual source.

### Live Figma inspection status

The requested live inspection was attempted in this Zed session at file `1nvaqmSC5r3CMV2QR5wyUj`, starting at node `157:2`. `get_metadata`, `get_pages`, `get_node(157:2)`, `get_selection`, and `get_design_context` all returned `plugin not connected`. Therefore no live page/frame tree, node names, component hierarchy, local styles, dimensions, or responsive variants could be verified in this pass. Do not treat the PNG filename mappings above as corrected or Figma-confirmed; they remain provisional pending a successful tool connection. No app source was changed. Once the MCP tools return document data, inspect page/frame structure and relevant portal frames before revising those mappings or implementing visual changes.

## Endpoint compatibility matrix

The current app's API services live in `src/services/`. The Downloads frontend adds `src/data/api.ts` on top of similarly named services. The actual reference server mounts Express routers in `backend/src/app.js`. Paths below refer to the Express implementation, not assumed future TanStack route URLs.

| Domain | Current app client contract | Downloaded Express routes/behavior | Compatibility notes for the TanStack port |
|---|---|---|---|
| Auth | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PATCH /auth/update`, `PATCH /auth/change-password` | Same login/logout/me/update/change-password paths; also `POST /auth/register` and `PATCH /auth/profile` | Login path overlaps, but transport and response differ. Current client expects cookie auth and `LoginResponse { message, user }`. Express returns a JWT plus `user`, `userId`, role and society fields; its middleware requires `Authorization: Bearer ...` (or query token only for file downloads). The downloaded client keeps JWT in `sessionStorage` and attaches Bearer headers. Decide the same-origin session strategy deliberately; do not blindly port sessionStorage auth or assume cookies work. Preserve signup/register and profile/password behaviors when reconciling. |
| Events: list/detail | `GET /events` (page/limit/status/societyId), `GET /events/:id`, plus `GET /events/stats/overview` | `GET /events` (page/limit/status/societyId/when), `GET /events/:id` (includes non-EVENT permissions) | List/detail paths align in name, but visibility, payloads, status enums and timeline shape differ. No `/events/stats/overview` handler was found. Downloaded API computes event status/timeline through its permission workflow. |
| Events: create/edit/submit/delete | Current uses `GET /events/eboard/my-events`, `POST /events/eboard/draft`, `PUT /events/eboard/:id`, `POST /events/eboard/:id/submit`, `DELETE /events/eboard/:id` | `POST /events`, `PATCH|PUT /events/:id`, `POST /events/:id/submit`, `POST /events/:id/recreate`, `DELETE /events/:id` | The legacy eboard-specific routes are absent. Downloaded creation creates an event and its initial `EVENT` permission transactionally. Editing is limited to editable statuses; deletion is draft-only. Recreate is new behavior for a rejected event. Preserve event workflows through a deliberate UI/service adapter, not by assuming route compatibility. |
| Event uploads/reports/approval | `POST /events/eboard/:id/permission-doc`, `POST /events/eboard/:id/event-report`, `GET /events/eboard/:id/report-pdf`; role queues/actions use `/events/adosa/*` and `/events/dosa/*` | No corresponding report/PDF, eboard upload, or event-specific ADOSA/DOSA routes found. Files use `/files`; approval is `POST /permissions/:id/approval`. | Existing report/PDF and file behaviors need a product decision and compatibility plan. Uploaded file storage can support permission/event documents, but it does not automatically implement report generation or the old endpoints. Approval is permission-centric in the reference backend. |
| Permissions | No corresponding tracked service API in the current repo; the current permissions UI has static/mock elements. | `GET /permissions/meta`, `GET /permissions`, `POST /permissions`, `GET /permissions/:id`, `PATCH|PUT /permissions/:id`, `POST /permissions/:id/submit`, `POST /permissions/:id/approval`, `POST /permissions/:id/recreate`, `DELETE /permissions/:id` | This is a substantial feature area introduced by the downloaded backend/UI. List supports status/type/society/event filters and an actor-specific approval queue. Only drafts can be deleted. Approval/reject/flag actions are recorded as workflow transitions. |
| Societies/membership | Current `adminService` expects `/admin/societies` CRUD, a per-society budget endpoint, and current UI identity fields such as `societyId`. No general membership client was found in the tracked services. | `GET /societies`, `GET /societies/discover`, `GET /societies/:id`, `POST /societies/:id/join`, `DELETE /societies/:id/leave`, `POST /societies/:id/members`, `DELETE /societies/:id/members/:userId`; admin router also has `POST /admin/societies`, `PATCH /admin/societies/:id`, `POST /admin/societies/:id/members` | Downloads has member discovery/join/leave and society overview/team data. The admin router does not provide the current `/admin/societies` list/detail/delete/budget routes. Faculty president and General Secretary are modeled differently (society assignment/membership, not just global current roles). |
| Admin users/stats | `GET /admin/stats`, `GET /admin/users`, `GET /admin/users/:id`, `POST /admin/users`, `PATCH /admin/users/:id`, `DELETE /admin/users/:id`, `PATCH /admin/users/:id/toggle-status`, `PATCH /admin/users/:id/reset-password` | `GET /admin/stats`, `GET /admin/users`, `POST /admin/users`, `PATCH /admin/users/:id`, `PATCH /admin/users/:id/reset-password` | The reference admin router is narrower: no user detail/delete/toggle-status route found. Stats count users, societies, and permissions (not the current event stats contract). Its user update fields omit email/society assignment. Keep current admin screen behavior in view while defining required backend operations. |
| Admin societies/activity | `GET /admin/societies`, `GET /admin/societies/:id`, `POST /admin/societies`, `PATCH /admin/societies/:id`, `DELETE /admin/societies/:id`, `PATCH /admin/societies/:id/budget`, `GET /admin/activity-logs` | `POST /admin/societies`, `PATCH /admin/societies/:id`, `POST /admin/societies/:id/members` | Admin list/detail/delete/budget/activity-log routes are absent from the reference server. The SQL schema also has no activity-log table. These cannot be preserved merely by porting the downloaded files. |
| Rooms/bookings | No current tracked service client found. | `GET /rooms`, `POST /rooms` (ADMIN only), `GET /room-bookings`, `POST /room-bookings` | Booking creation is linked to a `ROOM_BOOKING` permission; it checks society GS authority, date/time conflicts, duplicate bookings, and status constraints. Rejections/cancellations release the room according to service logic. |
| Files/logos | Current event service uploads event permission docs/reports to legacy paths. | `POST /files` (multipart field `file`), `GET /files/:id` (authenticated), `GET /public/logos/:id` (public image-only route) | Files are stored as PostgreSQL `BYTEA`; allowed MIME types are PDF, Word, and selected image formats. Authenticated files have visibility checks. This route set does not cover old PDF report generation. |
| Objections | No current tracked service client found. | `GET|POST /permissions/:id/objections`, `POST /objections/:id/cede` | Permission visibility applies; only certain faculty/GS/admin actors can raise or resolve an objection. |
| Health/root | No matching current frontend service found. | `GET /`, `GET /health` | Health checks the database; useful for server observability, not user-facing UI. |

### Shared API documentation status

`api_new/` contains the same OpenAPI-style endpoint docs in both repos. It documents the core event/permission/approval, rooms/bookings, objections, and JWT login endpoints, but is incomplete relative to the downloaded server (for example registration, society membership, files, and admin operations are also implemented). Treat the actual downloaded route code and tests as the behavior reference, and treat `api_new/` as a contract draft to reconcile/update during implementation.

## Identity, role, status, and workflow differences

### Roles

- Current frontend/service types: `ADMIN`, `EBOARD_MEMBER`, `ADOAA`, `DOAA`.
- Downloaded backend global user roles: `STUDENT`, `FACULTY_PRESIDENT`, `ADOSA`, `DOSA`, `ADMIN`.
- Downloaded society membership roles include `MEMBER`, `CORE`, `EXECUTIVE`, `HEAD`, `GENERAL_SECRETARY`, and `FACULTY_VICE_PRESIDENT`. A General Secretary is a society membership role; it is not a global JWT role.

Role mapping is not one-to-one. Confirm who owns each current permission and which current dashboard maps to faculty president, ADOSA, DOSA, and General Secretary before changing auth guards or UI routing.

### Statuses and approvals

- Current event type uses `DRAFT`, `PENDING`, `WAITING_FOR_FINAL_APPROVAL`, `APPROVED`, `REJECTED`.
- Downloaded backend statuses are `DRAFT`, `SUBMITTED`, `FACULTY_APPROVED`, `BUDGET_APPROVED`, `CONFIRMED`, `REJECTED`, `REVISION_REQUIRED`.
- Reference flow: society General Secretary submits → Faculty President approves → ADOSA approves budget → DOSA confirms. A flag moves to `REVISION_REQUIRED`, requires a reason, allows society edits, then resubmission restarts at Faculty President. Rejection is terminal; the society creates a new permission/event based on the rejected record.
- Event approval is represented by an `EVENT` permission. Event status mirrors permission workflow progression; permission records are the approval source of truth. There are also non-event permission types such as room booking and late-intime requests.
- Visibility is role-sensitive: society members generally see approved events/permissions, faculty do not see drafts, and approval roles can access their queue. Do not flatten this into a client-only filter.

## Reference database/schema inventory

The downloaded `backend/src/schema.sql` defines 10 tables:

1. `users` — credentials, global role, profile/active fields
2. `societies` — society metadata and faculty-president user reference
3. `memberships` — user/society membership role/title
4. `files` — metadata and binary document data
5. `events` — event details, status, creator, file/logo reference
6. `permissions` — type-specific request, details JSON, status, linked event/files, creator/modifier, replacement link
7. `approval_steps` — transition history, actor and comment
8. `objections` — permission concern, raiser, comment and resolved timestamp
9. `rooms` — room/building/capacity/type
10. `room_bookings` — room/permission/date/time/status, one booking per permission

It declares role/status checks and indexes on memberships, events, permissions, approval steps, and room bookings. Permission-type-specific information is largely stored in `permissions.details` JSON. There is no activity-log table in this schema. Foreign-key delete behavior includes cascades and `SET NULL` cases, so preserving existing production behavior/data requires schema comparison, not applying this schema as-is.

**Database safety:** the downloaded README explicitly says its integration tests wipe the configured database schema. The test bootstrap runs `DROP SCHEMA public CASCADE; CREATE SCHEMA public;` before migrating and seeding. Never run `npm test` in the downloaded backend unless `DATABASE_URL` points to a disposable scratch database. The migration script reads and executes the reference `schema.sql`; it is not a verified production migration plan.

## Tests and deployment reference

- Downloaded backend has eight integration-test groups covering auth, full approval path/event mirroring, flag and resubmission, rejection/recreation, room conflicts, role visibility/queues, permission types/society overview, and objections/files/admin guards.
- These tests are valuable as behavior specifications, but use a real PostgreSQL database and destroy its `public` schema before setup.
- The downloaded README and `render.yaml` target Render; that is historical/reference configuration only. Project owner confirmed the desired target is Vercel with the TanStack app/backend in the same repo.
- The current Vercel preset build passed, but local `.vercel/output/` alone does not prove linkage. At initial inspection `.vercel/project.json` and a Vercel CLI were absent. Vercel project/domain linkage and production environment variables remain to be verified in Vercel.
- Database provider, current production schema, migration history, and current `student-permissions.vercel.app` domain assignment remain unverified.

## Graphify navigation context

Graphify was run from the current repository using the local `~/.local/bin/graphify` executable. The current graph snapshot has 766 nodes, 1,834 edges, and 62 communities (based on `b96f3ef`). `graphify explain apiClient` confirms `apiClient` is imported by the current auth context and auth/event/admin services, making it the current frontend-to-external-API hub. Graphify also surfaced the API contract operation nodes, which helped identify the shared `api_new/` surface. The extractor partially parsed `src/routes/login.tsx`; build validation passed despite the warning. Refresh the graph after meaningful source changes, not for documentation-only changes.

## Open questions before implementation

1. Which production PostgreSQL provider/database is authoritative, and can we obtain a schema-only dump plus migration history without exposing credentials?
2. Which current roles correspond to the downloaded Faculty President / ADOSA / DOSA / society General Secretary actors? Is the requested approval sequence exactly the downloaded sequence?
3. Must existing admin features (user deactivation, deletion, detailed stats, budgets, activity logs) remain supported? If yes, which behavior/data source is authoritative where the Express reference lacks routes/tables?
4. Are event reports and PDF export still required, and how should files be stored/served in Vercel-compatible server functions?
5. What same-origin auth approach should the TanStack backend use? The current client uses cookie credentials; the downloaded server only reads Bearer JWTs. Prefer a deliberate secure server-side/session design rather than copying the downloaded storage model unchanged.
6. What are the Vercel project's deployment settings, server environment variables, database connection, and domain assignment? Verify in Vercel before deployment changes.
7. Which exact Figma frames should govern the ambiguous landing/onboarding/profile-completion screens, and are any of the calendar/class screens intended for this portal? The provisional PNG-to-page map is recorded above; confirm ambiguous matches before UI changes.
8. The current Zed session reports `plugin not connected` for all attempted Figma reads, including the requested start node `157:2`. Restore the existing MCP connection (do not repeat setup), then verify live page/frame structure, portal matches, components, styles, dimensions, and any responsive variants before revising the provisional PNG mapping.

## Recommended next step

The endpoint/workflow/schema map and PNG visual inventory are complete at the survey level, but the requested live Figma comparison is blocked because this Zed session reports `plugin not connected`; the PNG-to-route mappings remain provisional. The owner-approved sequence is recorded in `PROJECT_CONTEXT.md`: (1) safely verify Vercel and existing PostgreSQL facts without modifying data, (2) resolve auth/session, role, status, approval, admin, and reporting compatibility, (3) port focused same-repo TanStack server endpoints with server-only database access and non-destructive migrations, (4) apply Figma UI only to confirmed portal screens while preserving routes/features/role behavior, and (5) validate with a disposable database, app tests/build, and Vercel verification. Restore the existing MCP connection and inspect the live file before finalizing screen mappings or beginning UI implementation.

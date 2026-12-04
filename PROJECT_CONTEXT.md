# Project context

## Repository identity

- Git remote: `https://github.com/atpugvaraa/student-permissions.git` (same repository as the supplied SSH URL).
- Initial local folder name: `event-permissions`; requested folder rename is to `student-permissions`.
- Initial branch and revision: `main` at `b96f3ef` (`feat: added new permissions tab`), matching `origin/main` at inspection.
- The worktree was clean before generating Graphify output and these context files.

## What this repository currently is

A React + TypeScript society-permissions portal using TanStack Start/Router with Vite and Nitro. The Vite config selects Nitro's Vercel preset. Styling uses Tailwind 4 and Radix-based UI components.

The current app has login/signup and event/dashboard pages, role-based dashboards, event and permission UI, and service/type definitions. In this revision, the tracked frontend API clients call a separate backend using `VITE_API_URL` (falling back to `http://localhost:3001/`) and send cookie credentials. The `api_new/` directory documents API contracts, but the current checkout does not contain an application backend or API route implementation.

**Target architecture confirmed by the project owner:** port the downloaded Express/PostgreSQL backend's behavior into the existing TanStack Start app, use same-origin TanStack server endpoints/functions, and deploy the app/backend to Vercel. Preserve the existing PostgreSQL database and schema/data compatibility; Vercel is the app/function host, not an assumed replacement database provider. The port has not been implemented yet.

## Main areas

- `src/routes/`: page routes (`index`, `login`, `signup`, event creation, event detail).
- `src/components/dashboard/`: role dashboards, events, and permissions views.
- `src/components/ui/`: shared Radix-style UI building blocks.
- `src/services/`: API client plus auth/event/admin services and shared types.
- `src/store/auth-context.tsx`: client auth state and current-user bootstrap.
- `src/data/`: types and mock data used by parts of the UI.
- `api_new/`: endpoint/API contract markdown files.
- `public/`: portal artwork and permission/document templates.
- `graphify-out/`: local Graphify-generated code graph, report, and visualization.

Useful first reads when implementing API or UI work: `src/config.ts`, `src/services/api.client.ts`, `src/services/auth.service.ts`, `src/services/event.service.ts`, `src/services/admin.service.ts`, `src/store/auth-context.tsx`, `src/data/types.ts`, and the relevant `api_new/*.md` contract.

## Build and runtime facts

- `npm run dev` serves Vite on port `3000`.
- `npm run build` produces the Vercel-compatible Nitro output.
- `npm run lint` runs ESLint; `npm run test` runs Vitest.
- `npm run build` passed during this initial survey.
- `vercel.json` is empty. `.vercel/output/` exists as generated output, but `.vercel/project.json` was absent and the Vercel CLI was not installed. The local checkout therefore does not provide evidence that it is currently linked to the Vercel project/domain. Confirm the Vercel project settings and `student-permissions.vercel.app` separately before changing deployment settings.
- `src/config.ts` falls back to localhost if `VITE_API_URL` is missing. A production deployment needs the correct API URL or a deliberate same-repo server/API implementation.

## Downloaded references reviewed structurally

- `/Users/aaravgupta/Downloads/society-permission-portal/` is a close variant of the current frontend. A structural diff showed overlapping UI/code with added `faculty-dashboard.tsx`, `permission-detail.tsx`, and `src/data/api.ts`, plus changes to dashboard, login, signup, data, and API client code. The downloaded UI wires events, permissions, society membership, and faculty approvals to live APIs where the current checkout still has mock/static UI in those areas. Its README describes an Express + PostgreSQL backend and a previous Render setup. Per the project owner's clarification, port the Express behavior/schema to TanStack Start and deploy on Vercel; don't carry over Render as the target. This repo is the source of truth; use the downloaded code as a behavior/workflow reference and the newer Figma exports as the visual reference where screens match.
- The two `api_new/` directories are identical in the file-level diff. This contract set is a shared reference, but still needs to be reconciled against both the current frontend services and the downloaded Express routes.
- The auth/workflow contracts differ across the frontends: the current client uses cookie credentials and legacy roles/statuses (`EBOARD_MEMBER`, `ADOAA`, `DOAA`; event statuses include `PENDING` and `WAITING_FOR_FINAL_APPROVAL`). The downloaded backend uses JWT auth and roles `STUDENT`, `FACULTY_PRESIDENT`, `ADOSA`, `DOSA`, `ADMIN`, with General Secretary as a society membership role; its permission workflow statuses are `DRAFT`, `SUBMITTED`, `FACULTY_APPROVED`, `BUDGET_APPROVED`, `CONFIRMED`, `REJECTED`, and `REVISION_REQUIRED`. Preserve the intended downloaded workflow while explicitly mapping/adapting frontend contracts during the port.
- The downloaded backend includes auth, societies, events, permissions, admin, files, rooms, and objections routes; its PostgreSQL schema includes users, societies/memberships, events, permissions, approval steps, objections, rooms/bookings, and files. It has backend workflow tests. This is a reference schema, not proof it matches the live production database: inspect the actual existing DB/schema and migration history before applying schema changes.
- The downloaded `package.json` pins Nitro to `3.0.1-alpha.2` and pins several TanStack packages, while the current repo uses a moving `nitro: latest` range and already builds successfully for Vercel. Avoid copying package/deployment configuration wholesale; preserve the known-working Vercel setup and change only when a tested migration requires it.
- All 26 PNG screen exports in `/Users/aaravgupta/Downloads/Society Permission/` were reviewed (the PDF was intentionally not used). `REPO_COMPARISON.md` records the visual audit and provisional image-to-route/component mapping. The Figma set includes portal screens plus a separate classes/course-calendar experience; only matching Society Permission screens should influence this portal.
- The PNG audit suggests a pale neutral canvas, maroon accents, rounded navigation/cards, and desktop-oriented frames; the PNGs do not establish responsive/mobile behavior. A later live Figma inspection attempt in Zed at node `157:2` could not read the file: `get_metadata`, `get_pages`, `get_node`, `get_selection`, and `get_design_context` all returned `plugin not connected`. Exact live hierarchy, measurements, styles, frame mappings, and responsive variants remain unverified; the PNG-to-route mappings in `REPO_COMPARISON.md` are provisional. Retry the existing MCP connection before implementation; do not repeat MCP setup.
- Figma reference: `https://www.figma.com/design/1nvaqmSC5r3CMV2QR5wyUj/Society-Permission?node-id=157-2&t=oG07Wxn2zKqOsU5G-1`.

## Graphify snapshot

Graphify was used as requested via the locally installed `~/.local/bin/graphify` CLI:

```sh
graphify update <repo-path>
graphify god-nodes
graphify explain apiClient
```

The initial graph contains 766 nodes, 1,834 edges, and 62 communities. `apiClient` connects the auth context and auth/event/admin services, confirming the current frontend-to-external-API path. The extractor warned that `src/routes/login.tsx` was only partially parsed; the production build nevertheless passed. Refresh the graph after significant source changes.

## Owner-approved implementation sequence

Do not begin application-source changes until the existing Figma MCP connection is restored and the live design mapping has been verified. Follow this sequence:

1. **Safely verify deployment and database facts:** confirm the Vercel project, domain, and environment settings; identify the existing PostgreSQL provider and inspect its schema and migration history without modifying data.
2. **Resolve API and workflow compatibility:** agree on auth/session handling and mappings for roles, statuses, and approvals; determine how to preserve current admin and reporting features missing from the Express reference.
3. **Port the backend into TanStack Start:** implement same-repo server endpoints in focused slices, keep database access server-only, and use non-destructive migrations compatible with the existing database.
4. **Apply Figma UI selectively:** update only confirmed matching portal screens while preserving existing routes, features, and role-specific behavior. Do not infer exact responsive behavior from the PNGs.
5. **Validate before deployment:** run backend integration tests only against a disposable database, then run app tests/build and verify the Vercel deployment.

Current status: no application source has been changed for this work. Vercel linkage and the production database remain unverified. The live Figma read is blocked in this Zed session by `plugin not connected`; restore the existing MCP connection before finalizing screen mappings or beginning UI implementation. The previous survey recorded a successful build, but no build or tests have been run for this documentation-only update.

## Open questions for the next implementation phase

1. Confirm Vercel project linkage, production build settings, deployment environment variables, and `student-permissions.vercel.app` domain assignment; local metadata did not prove these.
2. The endpoint/workflow/schema compatibility map is documented in `REPO_COMPARISON.md`. Before implementation, agree on the role/auth/status mappings and reconcile gaps between the current client, shared `api_new/` docs, and downloaded Express behavior.
3. Confirm the existing PostgreSQL provider/connection and live schema/migration history before touching the database. Keep database credentials server-only and avoid destructive migrations.
4. The supplied PNGs have been audited and mapped provisionally in `REPO_COMPARISON.md`. The requested live inspection at node `157:2` is blocked by this session's `plugin not connected` response. Restore the existing Figma MCP connection, then confirm live portal frame mappings, component hierarchy, styles, dimensions, responsive variants, and ambiguous onboarding/calendar screens before UI implementation.

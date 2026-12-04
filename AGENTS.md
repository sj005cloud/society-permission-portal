# Agent guidance

## Project purpose

This is the Thapar Society Permission Portal: a React application for society members and administrators to manage events and permission workflows. Treat the existing UI and workflow as established product behavior; make focused changes and do not replace the app wholesale without being asked.

## Verified stack and commands

- React + TypeScript, TanStack Start/Router, Vite, and Nitro.
- Nitro is configured with the Vercel preset in `vite.config.ts`.
- Styling uses Tailwind CSS 4, with Radix-based UI components in `src/components/ui`.
- Package manager lockfile: `bun.lock`.
- Run locally: `npm run dev` (Vite port 3000).
- Build: `npm run build`.
- Lint: `npm run lint`.
- Tests: `npm run test` (Vitest).
- `npm run check` formats and auto-fixes files; do not use it as a read-only check.

## Architecture boundaries

- `src/routes/` contains the current TanStack page routes; `src/routeTree.gen.ts` is generated and should not be edited by hand.
- `src/components/` contains shared layout, dashboard, navigation, and UI components.
- `src/services/` contains browser-side API clients for auth, events, and admin operations. `src/config.ts` sets the API base URL from `VITE_API_URL`, with `http://localhost:3001/` as the fallback; `src/services/api.client.ts` sends credentials.
- `api_new/` contains API contract notes, not a server implementation. No same-repo application API route implementation was found in the current source tree during the initial review. Do not mistake the frontend's TanStack Start/Nitro setup for an already-working backend.
- The intended architecture is to port the behavior of the downloaded Express/PostgreSQL API into this app's TanStack Start backend and deploy the app/backend on Vercel. Treat the downloaded backend as a behavior/schema reference, not a Render deployment target. Preserve existing PostgreSQL data/schema compatibility; don't introduce destructive migrations.
- `src/data/` includes mock/demo data. Check whether a screen is using mock data or the API service before changing behavior.
- Preserve existing auth, role, and approval-flow behavior unless the task explicitly changes it. Check shared service/type call sites when modifying contracts.

## Deployment and environment

- The production target is Vercel; the production build is configured to produce Vercel output through Nitro. `vercel.json` is currently `{}`.
- Vercel hosts the app/functions; PostgreSQL should remain on its existing provider and be accessed server-side through deployment environment configuration unless explicitly decided otherwise. Never expose database credentials through `VITE_` variables or client code.
- The ignored `.vercel/output/` directory is generated output; its presence is not proof that this local checkout is linked to a Vercel project.
- No `.vercel/project.json` link metadata or Vercel CLI was present at initial inspection. Verify project linkage and the `student-permissions.vercel.app` domain in Vercel before relying on them.
- The current frontend uses `VITE_API_URL` to reach a separate API. As the backend is ported into TanStack Start, migrate clients to same-origin server endpoints deliberately; don't remove the external URL until that migration is implemented and verified. Do not commit secrets or expose values from local environment files.

## Working practices

- Read the relevant route, component, service, and type definitions before editing.
- Keep generated files and build artifacts (`src/routeTree.gen.ts`, `.output/`, `.vercel/output/`, `graphify-out/`) out of manual edits unless the task explicitly concerns generation/configuration.
- Prefer focused validation: run the related test(s), lint, and/or `npm run build` as appropriate. Report commands that were not run.
- Graphify is available locally as `~/.local/bin/graphify`. After meaningful structural changes, refresh its graph with `graphify update <repo-path>`; use its graph/query commands when architecture context is useful. Graphify's syntax-extraction warnings should be checked against TypeScript/build validation rather than assumed to be compiler errors.
- Treat downloaded UI/code and Figma links as references only; do not copy them into the repo or change the source of truth without an explicit implementation task.

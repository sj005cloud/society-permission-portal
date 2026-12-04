# Figma redesign pass — change notes

## Files changed (frontend styling only)
| File | Change |
|---|---|
| `src/styles/dashboard.css` | Appended a "Figma redesign pass" block: Poppins, maroon `#6b0000` brand, 88px navbar, 48px circular icon buttons, rounded sidebar/content panel shell (40px radii), card/row/button/timeline/form/dashed-upload styling. Delete the block to revert. |
| `src/routes/__root.tsx` | Loads Poppins from Google Fonts (link tags only, no new dependency). |
| `src/routes/index.tsx` | Logout button now uses an exit icon (was a refresh icon). |
| `src/components/icons.tsx` | Added `LogoutIcon`. |
| `src/routes/signup.tsx` | Inline signup styles updated: Poppins, maroon logo, borderless white inputs, black pill button, #f4f4f4 page. Fields and logic unchanged. |

## Not changed
Backend, database schema, API, `render.yaml`, env vars, dependencies, routes, faculty/admin dashboards
(they share the dashboard shell, so they pick up the new font/colours but no layout or logic change),
login page (no Figma design), `/events/$eventId`, `/create-an-event`.
Calendar / class screens from the Figma file were intentionally not built.

## NOT verified here
No network in the authoring environment, so `npm install`, `npm run build` and `npm test` were NOT run.
Only the CSS was checked (balanced braces, rendered against a static mock using the real class names).

## Test locally
    npm ci && npm run build && npm test
    # run it
    cd backend && cp .env.example .env && npm ci && npm start     # API :3001 (needs Postgres)
    cd .. && cp .env.example .env && npm run dev                  # site :3000
Log in as member@ / soc@ / faculty@ / adosa@ / dosa@ / admin@thapar.edu and click through every tab.

## Push / deploy
    git checkout -b figma-redesign
    git add -A && git commit -m "Apply Figma UI styling (Poppins, maroon theme, panel shell)"
    git push origin figma-redesign       # open a PR, or: git checkout main && git merge figma-redesign && git push
Render auto-deploys the web service on push to the tracked branch. URL, database and env vars are unchanged.
To roll back: `git revert <commit>` and push.

## Round 2 fixes
- **File upload preview**: the real `<input type="file">` was hidden by CSS and the button text never changed, so nothing showed after picking a file
  (the file was still captured in the form). New `src/components/dashboard/file-upload.tsx` shows the file name, size and an image thumbnail
  with a remove (×) button, and rejects files over 10 MB (the API's limit). It keeps the same input `name`s (`logo`, `document`, `design`), so
  `uploadFile()` → `POST /files` and the backend are unchanged. Used in event creation and the room / night / flex / PR-desk permission forms.
- **Login "Network Error"**: not a frontend bug. Login posts to `<VITE_API_URL>/auth/login`; axios reports "Network Error" only when the browser
  gets no HTTP response at all (API not running, wrong URL/port, or CORS blocked). The error toast now says which URL it tried.

### Fixing "Network Error" locally
1. Is the API up? Open http://localhost:3001/health — it should show `{"status":"ok"}`. If not, the API isn't running: `cd backend && npm start`.
   The API exits on start if Postgres is unreachable or `DATABASE_URL` is wrong — read the terminal where it ran.
2. Does the site point at it? Root `.env` must contain `VITE_API_URL=http://localhost:3001` (not your Render URL); restart `npm run dev` after editing it.
3. Is `CORS_ORIGIN` set in `backend/.env`? Remove it locally, or set it to `http://localhost:3000`.
4. Is port 3001 used by something else, or did you change `PORT`? Keep the URL and port in step.

---
## Round 2 — testing fixes & verification

### Login "Network Error" — cause was local configuration, not the login code
The browser got no response from the API. Two things in the backend setup caused this:
1. `backend/.env` was never loaded (Node does not read `.env` by itself), so `DATABASE_URL`, `SEED_DEMO`, `JWT_SECRET`
   from your `.env` were silently ignored. **Fixed:** `backend/src/config.js` now loads `backend/.env` if it exists
   (real environment variables still win; on Render there is no `.env`, so nothing changes there).
2. If PostgreSQL was unreachable, the API crashed on start and never listened on :3001 → browser "Network Error".
   **Fixed:** `backend/src/server.js` now prints the reason and the (password-masked) `DATABASE_URL`.
Also check: `VITE_API_URL` in the root `.env` must be `http://localhost:3001`, and restart `npm run dev` after editing it;
`SEED_DEMO=true` is needed on an empty database or no demo users exist (login would then say "Invalid credentials").
The Postgres database must exist first: `createdb society_portal`.

### File upload
- Input is now visually hidden instead of `display:none` (keeps the picker/keyboard focus reliable); chosen name, size and
  image preview are shown; unsupported types are rejected immediately with a message.
- Backend `POST /files` accepts PDF/DOC/DOCX/PNG/JPG/WEBP/GIF and falls back to the extension when a browser reports
  `application/octet-stream`. Storage (Postgres `files` table), size limit (10 MB) and API shape are unchanged.
- Upload ids are still sent as `documentFileId` / `logoFileId` exactly as before.

### Verified (what was actually run)
- `node --test backend/test/workflow-rules.test.js` (new, no DB needed): 4 tests / 39 checks — GS submit & resubmit,
  strictly sequential Faculty President → ADOSA → DOSA, no level skipping, wrong-role / other-society blocked,
  reject & flag at every level, flag → fix → resubmit restarts at level 1, final states locked. All pass.
- Syntax parse of all 82 frontend `.ts/.tsx` files and the changed backend files: no errors.
- Upload label/input CSS exercised in Chromium (file chooser → name shown → file present in FormData).
### NOT verified here (no network / no Postgres in the authoring environment)
`npm run build`, `npm test` (DB integration tests in `backend/test/workflow.test.js`), and clicking through the real app.
Please run: `npm ci && npm run build`, and `cd backend && npm test` against a scratch DB.

### Already implemented (left untouched)
Roles and per-role dashboards (member / General Secretary / Faculty President, ADOSA, DOSA), the 3-level sequential
approval with required comment on flag/reject, flag → "Edit & Resubmit", reject → "Create New Permission",
server-side role checks, visibility rules, approval history timelines.

### Known gap vs. your description (NOT built — needs your decision)
Students (non-GS members) are read-only in the current app: only a society's General Secretary creates and submits
permissions, and members see approved ones. There is no "student submits a request → GS reviews" step.

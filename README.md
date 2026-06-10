# DraftTrace Frontend

DraftTrace is a React, Vite, and TypeScript frontend for an evidence-first writing-process review platform. It helps educators create writing assignments, gives students a dedicated writing workspace, and gives reviewers/admins tools for fair process-based review.

The UI is designed around calm academic workflows rather than accusation-first "AI detector" patterns. It uses real backend data by default and keeps the mock API available for tests and isolated frontend development.

## Tech Stack

- React 18
- Vite 5
- TypeScript
- React Router
- Tiptap/ProseMirror editor
- Vitest and Testing Library
- Playwright for browser flows
- Lucide React icons

## Prerequisites

- Node.js 20 or newer
- pnpm
- DraftTrace backend running at `http://localhost:8080`

Check backend health:

```powershell
Invoke-RestMethod -Uri http://localhost:8080/healthz
```

Expected response:

```json
{ "status": "ok" }
```

## Getting Started

Install dependencies:

```bash
pnpm install
```

Start the frontend:

```bash
pnpm run dev
```

Open:

```text
http://127.0.0.1:5173/
```

The Vite dev server proxies `/api` and `/healthz` to the backend at `http://localhost:8080`, so the browser talks to the frontend origin while still using real backend data.

## Docker Deployment

The repository Compose file pulls the published frontend image from Docker Hub and proxies backend requests to port `8080` on the Docker host:

```bash
docker compose pull
docker compose up -d
```

Open:

```text
http://YOUR_SERVER_PUBLIC_IP/
```

The backend must already be reachable on host port `8080`. The Compose service uses:

```text
h3ll0thre/anticheat-frontend:latest
```

To update to the newest published image:

```bash
docker compose pull frontend
docker compose up -d frontend
```

Allow incoming HTTP traffic on the Ubuntu host and in the cloud provider firewall:

```bash
sudo ufw allow 80/tcp
```

The Docker deployment publishes only the frontend on port `80`. Local Vite development still uses `http://127.0.0.1:5173/`.

## Environment

Default values are documented in `.env.example`:

```env
VITE_API_BASE_URL=/api/v1
VITE_USE_MOCK_API=false
VITE_INSTITUTION_ID=inst_demo
```

Use real backend data:

```env
VITE_USE_MOCK_API=false
```

Use mock data:

```env
VITE_USE_MOCK_API=true
```

Tests use `.env.test`, which enables mock mode so automated tests do not depend on a running database.

## Demo Accounts

Seeded local backend accounts:

| Role | Email | Password |
| --- | --- | --- |
| Educator | `prof@example.edu` | `Password123!` |
| Student | `jamie@example.edu` | `Password123!` |
| Admin | `admin@example.edu` | `Password123!` |

Passwordless student login is also supported in local development. The default student email is `jamie@example.edu`, and the dev code is `123456`.

## Available Scripts

```bash
pnpm run dev
pnpm run build
pnpm run preview
pnpm run typecheck
pnpm run lint
pnpm run test
pnpm run e2e
```

Script notes:

- `dev` starts Vite on `127.0.0.1:5173`.
- `build` runs TypeScript and creates the production bundle in `dist/`.
- `typecheck` runs `tsc -b`.
- `lint` currently runs TypeScript in non-pretty mode.
- `test` runs Vitest.
- `e2e` runs Playwright flows.

In this Codex desktop workspace, if global `pnpm` is unavailable, commands can be run through the bundled local pnpm entrypoint:

```powershell
node .tmp-tools\package\bin\pnpm.cjs run dev
node .tmp-tools\package\bin\pnpm.cjs run test
```

If a Windows sandbox blocks the package script with `Access is denied`, Vite can be started directly:

```powershell
& 'C:\Users\liu\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' node_modules\vite\bin\vite.js --host 127.0.0.1
```

## Main User Flows

Educator:

1. Sign in as `prof@example.edu`.
2. Create a writing assignment.
3. Invite students or create a share link.
4. Monitor live sessions.
5. Review submitted evidence reports.

Student:

1. Sign in as `jamie@example.edu`, or follow an invite link.
2. Open assigned work from the student inbox.
3. Read the transparency notice.
4. Write in the Tiptap/ProseMirror workspace.
5. Autosave, upload supporting files, disclose tool use if needed, and submit.
6. Review writing history where available.

Admin:

1. Sign in as `admin@example.edu`.
2. Configure policy and retention defaults.
3. Review audit logs and analysis health.

## Account Creation And Invites

There is no standalone public self-service account creation flow in the current app. Student onboarding happens through assignment invites:

1. An educator creates an invite for a student email.
2. The student opens the invite link.
3. If signed out, the student is sent through sign-in.
4. After sign-in, the student returns to the invite and accepts it.
5. The student lands on the assignment detail page.

## Project Structure

```text
src/
  api/              API client, mock API, and mock data
  components/       Shared UI, shell, editor workspace
  context/          Auth/session state
  pages/            Auth, educator, student, reviewer, and admin pages
  routes.ts         Route contracts
  types.ts          Frontend contract types
  utils.ts          Formatting and ProseMirror helpers
tests/
  e2e/              Playwright tests
  *.test.ts(x)      Vitest unit/component tests
docs/
  frontend-prd.md
  design.md
  production-principles.md
  api-contract.md
```

## Backend Integration Notes

The real API boundary lives in `src/api/client.ts`.

Important behavior:

- Real API mode is the default.
- Mock API mode is opt-in with `VITE_USE_MOCK_API=true`.
- Uploads use the backend signed URL flow and rewrite local backend upload URLs through the same frontend origin during development.
- Student assignment responses are normalized to frontend models, including backend PostgreSQL composite assignment payloads.
- WebSocket live monitoring is intended to use the backend realtime endpoint, with polling fallback where auth or transport constraints apply.

## Testing

Run unit and component tests:

```bash
pnpm run test
```

Run typecheck:

```bash
pnpm run typecheck
```

Run production build:

```bash
pnpm run build
```

The production build may warn that editor chunks are larger than 500 kB. That is expected for the current Tiptap editor bundle and can be improved later with route-level code splitting.

## Troubleshooting

Frontend is not reachable:

```powershell
netstat -ano | findstr :5173
```

Backend proxy is not working:

```powershell
Invoke-RestMethod -Uri http://127.0.0.1:5173/healthz
```

Expected response:

```json
{ "status": "ok" }
```

If sign-in succeeds but data is empty, check that the backend database has seeded assignments/enrollments. The default seed includes users, but assignment data may need to be created through the educator flow.

## Current Status

Implemented and verified locally:

- Real backend login and logout
- Educator assignment creation path
- Student invite onboarding
- Student inbox and assignment detail
- Student writing workspace entry
- Role-gated protected routes
- Mock API test mode
- Build, typecheck, and Vitest suite

Known product gap:

- Public account creation is not implemented yet. Invite-based onboarding is the current supported path.

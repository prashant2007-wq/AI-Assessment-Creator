# AI Assessment Creator

AI Assessment Creator is a small full-stack project that generates curriculum-aligned assessment papers using AI. It provides a teacher portal (Next.js frontend) to create, monitor and print generated question papers and a Node/TypeScript backend that handles generation tasks and persistence.

## Quick Start

From the project root run the two services (separate terminals):

```bash
# Frontend (Next.js)
cd frontend
npm install
npm run dev

# Backend (Express/TypeScript)
cd backend
npm install
npm run dev
```

Open the frontend at http://localhost:3000 and the backend API at http://localhost:5001 (if running with defaults).

Notes:
- The frontend uses the Next.js App Router (TypeScript + React). Edit UI in `frontend/src/app`.
- The backend exposes API routes under `/api` (e.g. `/api/assignments`) and worker queues for generation.

## Project structure (file-by-file)

Root
- `README.md` — this file.

backend/
- `package.json` — backend npm scripts & deps.
- `tsconfig.json` — TypeScript config.
- `src/index.ts` — backend app entry (HTTP server / API routes).
- `src/config/db.ts` — database connection setup.
- `src/models/Assignment.ts` — Mongoose/ORM model for assignments and generated paper schema.
- `src/queues/generationQueue.ts` — queue definitions for generation jobs.
- `src/services/aiService.ts` — AI generation integration helpers.
- `src/services/socketService.ts` — socket handling (generation progress updates).
- `src/workers/generationWorker.ts` — worker that processes generation jobs and persists results.

frontend/
- `package.json` — frontend npm scripts & deps.
- `next.config.ts` — Next.js configuration.
- `tsconfig.json` — TypeScript config for frontend.
- `public/` — static assets.
- `src/app/` — Next.js App Router pages and layout
  - `globals.css` — global styles and theme variables (update theme here).
  - `page.tsx` — main dashboard (teacher cockpit) protected by local session.
  - `login/page.tsx` — teacher login page (localStorage-based session).
  - `create/page.tsx` — create/trigger assignment generation and monitor progress.
  - `assessment/[id]/page.tsx` — generated paper viewer & print layout.
- `src/components/` — reusable UI components (Sidebar, DifficultyBadge, etc.).
- `src/store/useAssignmentStore.ts` — Zustand store for assignments and socket integration.

## Notes & maintenance
- Theme and styles: `frontend/src/app/globals.css` contains CSS variables. The UI was recently adjusted to a light (white) theme; change `--bg-deep` and `--text-primary` to switch themes.
- Linting: run `npm run lint` inside `frontend` to validate TypeScript/ESLint state.
- If ports are occupied, update the env or run with different ports.

## Want changes?
If you'd like the README expanded (more detailed API docs, environment variables, or deployment steps), tell me which parts to expand and I’ll update it.
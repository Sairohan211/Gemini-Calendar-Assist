# Time — Google Calendar Clone with AI Assistant

A full-featured Google Calendar clone with a Gemini AI scheduling assistant. Users can manage events across month/week/day views, organize by color-coded calendars, and chat with an AI assistant for scheduling help.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/calendar-app run dev` — run the frontend (port 22043)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `GEMINI_API_KEY` — Google Gemini API key (from aistudio.google.com)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, TanStack Query, Wouter, Tailwind CSS, Framer Motion
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- AI: Google Gemini (gemini-2.5-flash) via @google/genai SDK
- Validation: Zod v4 (`api-zod`), Zod v3+v4-compat (`lib/db`)
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for all API contracts
- `lib/db/src/schema/` — Drizzle schemas (calendars, events, conversations, messages)
- `artifacts/api-server/src/routes/` — Express route handlers (calendars, events, gemini)
- `artifacts/calendar-app/src/` — React frontend (calendar views, AI chat, search)
- `lib/integrations-gemini-ai/` — Gemini AI client wrapper

## Architecture decisions

- Orval 8.x generates `z.int()` (Zod v4 API) for integer fields — `lib/api-zod` uses `zod: ^4.0.0` directly while other packages use the catalog Zod 3.x with `zod/v4` compat subpath
- `@google/genai` is externalized by esbuild (`@google/*` pattern) so it must be a direct dependency of `@workspace/api-server`
- Gemini AI streaming uses raw `fetch` + `ReadableStream` on the client (SSE); Orval cannot generate a usable hook for SSE endpoints
- `lib/integrations-gemini-ai/src/client.ts` uses `GEMINI_API_KEY` directly (not the Replit AI integration proxy)
- Upcoming/today/search events endpoints are declared before the parameterized `/:id` route to prevent Express 5 from matching them as IDs

## Product

- **Month/Week/Day calendar views** — switchable, with event chips colored by calendar
- **Sidebar** — mini month navigator, color-coded calendar list with toggles, today's schedule, upcoming events
- **Create/Edit events** — click any day or slot to open a dialog; click any event to edit or delete
- **AI Assistant** — Gemini-powered chat at `/ai`; conversation history persists; responses stream in real time
- **Search** — live search across event titles and descriptions at `/search`

## User preferences

_Populate as you build._

## Gotchas

- After any OpenAPI spec change, run codegen before writing routes or frontend code
- `@google/genai` must stay in `artifacts/api-server/package.json` dependencies (not just the integrations-gemini-ai lib) since esbuild externalizes it
- Do not use `console.log` in server code — use `req.log` in handlers, `logger` elsewhere

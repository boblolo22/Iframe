# PRD — Iframe Vault

## Original problem statement
> Pour stocker et pouvoir lire des iframe

## User choices (Feb 2026)
- App type: private library/dashboard to save and read iframes
- Auth: Emergent Google Auth (per-user private collection)
- Organization: folders/collections
- Design preference: **Cyberpunk** (Archetype 7 — neon/electric, dark base)

## Personas
- Individual knowledge worker / developer who collects embeddable resources (dashboards, docs, maps, videos, external tools) and wants one private place to view them.

## Core requirements (static)
- Google login, sessions valid 7 days via httpOnly cookie
- User-scoped CRUD for folders (id, name, color)
- User-scoped CRUD for iframe records (id, title, url, description, folder_id)
- Dashboard with sidebar (folders + quick views), grid of cards, search
- Inline iframe preview (modal)
- Dedicated reader route `/reader/:id` (URL bar, reload, external link)

## Architecture
- Frontend: React 19 + react-router + Tailwind + shadcn (radix) + sonner toasts. Axios with `withCredentials=true`.
- Backend: FastAPI + Motor (async MongoDB). All routes under `/api`. `get_current_user` dep reads cookie first, then `Authorization: Bearer` fallback.
- DB: Mongo (`test_database`), collections: `users`, `user_sessions`, `folders`, `iframes`. UUID `user_id` / `id` fields; `_id` always excluded in responses.
- Auth: Emergent Google OAuth (`https://auth.emergentagent.com`), session exchange via `demobackend.emergentagent.com/auth/v1/env/oauth/session-data`.

## Implemented (2026-02)
- Emergent Google Auth flow (login → callback → session cookie → /auth/me)
- Protected routes (React) + protected endpoints (FastAPI)
- Folder CRUD + iframe CRUD
- Dashboard (sidebar, grid, search, add/edit/delete) with cyberpunk UI
- Inline iframe preview dialog
- Reader page with URL bar, reload, open-external
- Cyberpunk design system (Unbounded / Chivo / JetBrains Mono, neon cyan+magenta, scanlines, clip-path cut corners, CRT flicker)

## Backlog
- P1: Folder rename + color picker UI
- P1: Drag-and-drop to move iframes between folders
- P1: Thumbnail/favicon capture per iframe (via favicon service) for richer cards
- P2: Tags in addition to folders, multi-select filters
- P2: Public shareable link for a single iframe
- P2: Iframe health check (detect X-Frame-Options blocks and warn user)
- P2: Keyboard shortcuts (cmd+k quick add, j/k navigate)

## Next action items
- Validate flow end-to-end with a real Google account
- Consider adding favicon preview and drag-drop folder assignment

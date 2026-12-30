# CivicVerify — Project Handoff

> Single-read context document for any engineer or AI agent joining this repo. Keep this file strictly in sync with every code, UI, dependency, schema, or API change (enforced by `AGENTS.md` and `.agent/rules/sync-handoff.md`).

---

## 1. Project Idea & Goal
**CivicVerify** is a full-stack B2G AI platform where citizens ask questions about official municipal and legal PDF circulars in **English (`EN`), Telugu (`TE`), Hindi (`HI`), Tamil (`TA`), or Kannada (`KN`)** and receive strictly verified answers backed by exact verbatim PDF citations.

- **Target Users & Core Flows:**
  - **Citizens (`/` — Ask, no login):** Ask questions, switch language (`EN`/`TE`/`HI`/`TA`/`KN`), click typed sample cards (`Verified`, `Amended`, `No Evidence`), inspect inline `[1]` citation pills in the Evidence Drawer/Sheet, copy answers/quotes, restore **Recent Queries** from `localStorage`, follow up, and see graceful HTTP `429` daily-limit banners.
  - **Evaluators (`/proof` — Proof):** Audit benchmark metrics (`Top-3 Retrieval`, `Claim Faithfulness`, `Exact Quote Match`), methodology pillars, and seeded sample evaluation cases.
  - **Municipal Admins (`/admin` — Admin, JWT):** Sign in (with one-click demo fill), review circular registry stats/filters, upload PDF circulars, and declare amendment relations (`none`, `amends`, `replaces`, `repeals`) targeting prior circulars.

---

## 2. Tech Stack & Languages
- **Frontend (`frontend/`):**
  - React `^19.3.1`, TypeScript `~7.1.2`, Vite `^8.4.5`
  - Tailwind CSS v4 (`@tailwindcss/vite`), `class-variance-authority`, `clsx`, `tailwind-merge`
  - `framer-motion` (compositor-only animations, springs `< 250ms`, `prefers-reduced-motion`)
  - `lucide-react` icons
  - Radix UI primitives: `@radix-ui/react-dialog`, `@radix-ui/react-select`, `@radix-ui/react-popover`, `@radix-ui/react-slot`
  - `react-day-picker` + `date-fns` (custom themed Calendar inside Radix Popover)
  - `@affectui` free MIT components: `thinking-loader-clean`, `tool-call-card-clean`
- **Backend (`backend/`):**
  - Python `3.13.17`, FastAPI `>=0.115.0`, Uvicorn `>=0.32.0`, Pydantic `>=2.10.0`, `pydantic-settings`
  - SQLAlchemy `>=2.0.36` (PostgreSQL via `psycopg2-binary` when `DATABASE_URL` is set; auto-falls back to local SQLite `civicverify.db` when unset)
  - ChromaDB `>=0.5.20` (persistent `./chroma_data`, cosine space)
  - PDF parsing: `pymupdf` (`fitz`) with `pypdf` fallback
  - Auth: `PyJWT` (`HS256`) + stdlib `hashlib.pbkdf2_hmac` password hashing (Python 3.13-safe)
  - Caching: Optional `redis` (`redis.asyncio`) with graceful in-memory fallback
  - AI SDK: **`google-genai>=1.0.0`** (`from google import genai`, never deprecated `google-generativeai`)
    - Generation model: `gemini-3.5-flash-lite` (`thinking_level="MINIMAL"`, Pydantic structured outputs, NO `temperature`/`top_k`/`top_p`/`frequency_penalty`/`presence_penalty`)
    - Embedding model: `gemini-embedding-001` (`output_dimensionality=768`, manual numpy L2 normalization, `task_type=RETRIEVAL_DOCUMENT|RETRIEVAL_QUERY`)
    - Deterministic offline keyword/clause fallback when `GEMINI_API_KEY` is unset

---

## 3. Folder Structure
```text
d:\Civic Verify\
├── AGENTS.md                        # Standing agent rule enforcing PROJECT_HANDOFF.md sync
├── PROJECT_HANDOFF.md               # This file (single-read project context & changelog)
├── PRODUCT.md                       # Product truth & explicit-brief assumptions (impeccable)
├── .env.example                     # Root env reference (names only)
├── .gitignore                       # Ignores node_modules, .venv, .env, *.db, .code-review-graph/
├── .agent/
│   ├── rules/sync-handoff.md        # Persistent rule enforcing PROJECT_HANDOFF.md updates
│   └── skills/impeccable/           # Project-scoped design audit & craft skill
├── .agents/skills/                  # Project-scoped emilkowalski/skills (8 UI/motion skills)
├── frontend/
│   ├── index.html                   # Dark-default no-flash script + Indic Google Fonts links
│   ├── components.json              # shadcn/ui config + @affectui registry
│   ├── vite.config.ts               # @/* alias + /api proxy to 127.0.0.1:8000
│   ├── public/fonts/                # Copied local Roboto TTFs (Regular, Italic, Medium, Bold)
│   └── src/
│       ├── index.css                # @font-face, Light/Dark semantic tokens, motion keyframes, scrollbars
│       ├── App.tsx                  # Root shell, URL routing (/ /proof /admin), theme & EvidencePanel
│       ├── types/api.ts             # Locked TypeScript API contract types
│       ├── lib/api.ts               # Fetch client, RateLimitError (429), VITE_USE_MOCK toggle
│       ├── lib/mockData.ts          # 5-language sample questions & mock responses
│       ├── lib/utils.ts             # cn() class-merging helper
│       └── components/
│           ├── Header.tsx           # Sticky h-14 3-tab nav (Ask, Proof, Admin) + theme toggle
│           ├── CitizenView.tsx      # Ask workspace: inline lang switcher, composer, quota, samples, recent
│           ├── AnswerCard.tsx       # Status/lang pills, Copy Answer, inline [n] citations, trace
│           ├── EvidencePanel.tsx    # Desktop right drawer / mobile bottom sheet for verbatim quotes
│           ├── ProofView.tsx        # 3 KPI cards + bars, methodology pillars, seeded sample table
│           ├── AdminView.tsx        # JWT login (demo fill, eye toggle) + stats, upload, filterable table
│           └── ui/
│               ├── select.tsx       # Radix Select wrapper (themed Light/Dark)
│               ├── popover.tsx      # Radix Popover wrapper (themed Light/Dark)
│               ├── calendar.tsx     # react-day-picker v9 wrapper (themed Light/Dark)
│               ├── thinking-loader-clean.tsx  # @affectui loading phase pill
│               └── tool-call-card-clean.tsx   # @affectui collapsible verification trace
└── backend/
    ├── requirements.txt             # Python dependencies
    ├── .env.example                 # Backend env template (never commit real .env)
    ├── seed.py                      # Idempotent seed: admin, 3 circulars (2026 amends 2025), 50q eval
    └── app/
        ├── config.py                # Pydantic Settings (SQLite fallback, Gemini models, JWT, quota)
        ├── database.py              # SQLAlchemy engine & SessionLocal (PRAGMA foreign_keys=ON)
        ├── models.py                # 6 ORM tables (documents, clauses, amendments, users, audit_logs, eval_runs)
        ├── schemas.py               # Pydantic request/response schemas
        ├── auth.py                  # PBKDF2 hashing, PyJWT tokens, get_current_admin
        ├── cache.py                 # Optional Redis cache with in-memory fallback
        ├── pdf_parser.py            # Page-indexed clause extractor (PyMuPDF + pypdf fallback)
        ├── vector_store.py          # Persistent ChromaDB + L2-norm + offline keyword/amendment fallback
        ├── rag.py                   # google-genai RAG pipeline + exact substring quote verification
        └── main.py                  # FastAPI endpoints, CORS, daily IP rate limiter
```

---

## 4. Skills, Tools & Design Rules
- **Installed Skills (Project-Scoped):**
  - `pbakaus/impeccable` (`.agent/skills/impeccable/`) — primary design/audit tool (`Operate` mode).
  - `emilkowalski/skills` (`.agents/skills/`): `emil-design-eng`, `apple-design`, `mobile-native`, `improve-animations`, `gestures`, `fix-layout-shift`, `choreograph`, `break-ui`.
  - **Do NOT apply `ui-ux-pro-max` rules in this workspace.**
- **Fonts:** Local `Roboto` (`Regular`, `Italic`, `Medium`, `Bold`) copied from `D:\Fonts\roboto` into `frontend/public/fonts/` (`font-display: swap`). Intentional `overused-font=Roboto` exception recorded in `.impeccable/config.json`. Indic fallbacks loaded: `Noto Sans Telugu`, `Noto Sans Devanagari`, `Noto Sans Tamil`, `Noto Sans Kannada`.
- **Strict UI Rules:**
  - **NO raw browser widgets:** `0` `<select>`, `0` `type="date"`, `0` `window.alert`, `0` `window.confirm` in `frontend/src/`. Always use Radix `Select`, `Popover` + `Calendar`, and inline status/error banners.
  - **Theme:** Light + Dark mode via semantic CSS variables only (0 hardcoded hex colors in components). **Dark mode is default.** No neon glows, no purple gradients, no marketing hero fluff.
  - **Motion:** Animate `transform` and `opacity` only, springs `< 250ms`, `active:scale-[0.98]`, no `transition-all`, no `scale(0)`, `prefers-reduced-motion` honored.
  - **Mobile-native:** `min-h-[100dvh]`, `touch-action: manipulation`, `tabular-nums`, zero horizontal overflow at `375×812`.

---

## 5. Architecture & API Contract
- **6 Database Tables:** `documents`, `clauses`, `amendments`, `users`, `audit_logs`, `eval_runs`.
- **Rate Limiting:** 10 fresh AI queries/day per IP on `POST /api/query` (`HTTP 429` JSON on limit). Cached repeat queries do NOT consume quota. Citizens require no login.
- **Endpoints:**
  - `POST /api/query` — `{ "query": string, "lang": "EN"|"TE"|"HI"|"TA"|"KN" }` → `{ "answer", "status": "verified"|"amended"|"insufficient_evidence", "action_step", "follow_ups", "citations": [{ "id", "document_title", "clause_ref", "page", "effective_date", "doc_status": "active"|"superseded", "verbatim_quote" }], "cached", "remaining_quota" }`
  - `POST /api/auth/login` — `{ "email", "password" }` → `{ "access_token", "token_type": "bearer" }`
  - `GET /api/admin/documents` (JWT) — array of `{ "id", "title", "effective_date", "status", "amendment_relation", "supersedes_id", "clause_count" }`
  - `POST /api/admin/documents` (JWT, `multipart/form-data`: `file`, `title`, `effective_date`, `relation_type`: `none|amends|replaces|repeals`, optional `target_doc_id`)
  - `GET /api/eval` — `{ "top3_retrieval", "claim_faithfulness", "exact_quote_match", "total_questions", "updated_at" }`
  - `GET /api/health` — `{ "db", "chroma", "redis", "gemini_configured" }`
- **Environment Variable Names (no secrets):**
  - Backend: `DATABASE_URL`, `REDIS_URL`, `CHROMA_DIR`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_EMBED_MODEL`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DAILY_QUERY_LIMIT`, `CORS_ORIGINS`
  - Frontend: `VITE_USE_MOCK`, `VITE_API_BASE_URL`

---

## 6. How to Run Locally
```powershell
# Optional: enable live Gemini RAG (offline keyword fallback works with no key)
Copy-Item "d:\Civic Verify\backend\.env.example" "d:\Civic Verify\backend\.env"
# Add GEMINI_API_KEY in backend\.env

# Backend (FastAPI on :8000)
cd "d:\Civic Verify\backend"
.\.venv\Scripts\python.exe seed.py
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000

# Frontend (Vite on :5173)
cd "d:\Civic Verify\frontend"
npm run dev -- --host 127.0.0.1 --port 5173
```
- **Demo Admin Login:** `admin@civicverify.gov` / `admin123` (or click **Fill Demo Credentials**).
- **Mock-only Frontend:** Set `VITE_USE_MOCK=true` in `frontend/.env`.

---

## 7. Changelog (Reverse Chronological)
- **2026-12-30 (Phase 6 — Docs, Deploy Guide & Demo Script on `premium-ui`):**
  - Added `README.md` (architecture, local setup, testing commands, real offline eval summary, Vercel + Render deployment guide with CORS & ephemeral disk recovery) and `DEMO_SCRIPT.md` (3-minute Abhinava 2K26 demo walkthrough + backup checklist).
  - Verified zero `.env` files or `AIza` keys tracked in git history.
- **2026-12-30 (Phase 5 — Code-Splitting, PWA & Verification on `premium-ui`):**
  - Lazy-loaded `ProofView` (`14.71 kB` / gzip `4.28 kB`) and `AdminView` (`169.68 kB` / gzip `50.74 kB`) via `React.lazy` + `Suspense` in `App.tsx`, shrinking the initial `/` JS bundle from `710.42 kB` (gzip `221.44 kB`) in Phase 0 down to `577.52 kB` (gzip `182.74 kB`).
  - Added installable PWA manifest (`frontend/public/manifest.webmanifest`), original SVG icon (`frontend/public/icon.svg`), and app-shell-only service worker (`frontend/public/sw.js`) that explicitly skips `/api/*` so stale legal answers are never cached offline. Registered in `main.tsx` (prod only) and linked in `index.html`.
  - Clean Playwright E2E + `@axe-core/playwright` run passed `7/7` (`34.9s`) across both dark and light modes and `360/375/768/1440px` viewports.
- **2026-12-30 (Phase 4 — Proof Benchmark & Admin Polish on `premium-ui`):**
  - Added 50-question evaluation suite (`backend/eval_questions.json`: 10 each of `answerable`, `cross_language`, `amendment`, `no_evidence`, `fake_citation`) and real runner `backend/eval.py` saving results to `backend/eval_results.json`. Removed hardcoded fallback scores from `main.py` (`GET /api/eval`) and fake seed rows from `seed.py`.
  - Real baseline run (`offline / offline-deterministic`): `40/50 passed`, `Top-3=73.3%`, `Faithfulness=100.0%`, `ExactQuote=100.0%`, `Refusals=90.0%` (native-script Indic keyword misses honestly reported).
  - Rebuilt `ProofView.tsx` with `"Not yet measured"` unrun state, run metadata strip, 4 KPI cards (`Top-3 Retrieval`, `Claim Faithfulness`, `Exact Quote Match`, `Correct Refusals`), 4-step Method diagram, filterable expandable test-case table, and Known Limitations. Upgraded `AdminView.tsx` with dev-only demo fill, 4-step upload stepper, Radix confirm dialog before `replaces`/`repeals`, mobile card view, demo-document badge, and Amendment Chain view. Added `backend/tests/test_eval_phase4.py` (21/21 pytest passing) and `ProofView.test.tsx`.
- **2026-12-30 (Phase 3 — Backend Trust Upgrades on `premium-ui`):**
  - Added claim-level verification (`verify_claims` + `_quote_supports_claim` in `rag.py`) enforcing exact substring quotes AND numeric/keyword grounding; unsupported claims are dropped and failed primary claims return `insufficient_evidence`. Wrapped retrieved clauses in `<circular_data>` XML delimiters to block prompt injection inside PDFs.
  - Upgraded `vector_store.py` with Unicode-aware keyword tokenization (supporting Indic scripts), `hybrid_search` (vector + keyword fusion), future-dated circular filtering (`effective_date <= today`), and preserved partial amendments (`amends` keeps target circular active while `replaces`/`repeals` supersedes it).
  - Upgraded `cache.py` with corpus-versioned keys and full Redis+memory invalidation on upload; added optional `offline_mode`, `mode`, `claims` to `QueryResponse` and `is_demo` to `DocumentListItem` (both `schemas.py` and `types/api.ts`), plus visible `"Offline mode"` badge in `AnswerCard.tsx`. Added PDF `%PDF-` header validation, `admin_status_change` audit logs, login rate limiting, production secret validation (`config.py`), localized refusal follow-ups, and 13 new trust tests (`backend/tests/test_trust_phase3.py` — 20/20 total passing).
- **2026-12-30 (Phase 2 — Ask Screen, AnswerCard & EvidencePanel on `premium-ui`):**
  - Added optional `doc_count` and `active_doc_count` to `HealthResponse` on both `backend/app/schemas.py` and `frontend/src/types/api.ts` so the Ask Coverage note shows the live circular count.
  - Added full 5-language UI translation dictionary (`frontend/src/lib/i18n.ts`: `EN`, `TE`, `HI`, `TA`, `KN`) and rebuilt `CitizenView.tsx` with centered empty state, `20px` composer (no empty scrollbar track), native-script language switcher, quota meter, `Ctrl+Enter`/`/` shortcuts, double-click guard, full-text sample cards, "How we verify" strip, coverage note, resilient `localStorage` validation, slow-request note, and retryable `429`/server/offline error cards.
  - Rebuilt `AnswerCard.tsx` in exact order (status banner, answer with hover-preview `[n]` pills, real-data Amended timeline, calm No Evidence screen, `What you should do next`, source cards, collapsed verification trace, Copy/Share/Print, follow-up chips) and upgraded `EvidencePanel.tsx` with mobile drag-to-close sheet, full non-truncated clause metadata, and `Esc` focus return to the triggering citation pill. Added `CitizenView.test.tsx` and `frontend/e2e/phase2.spec.ts`.
- **2026-12-30 (Phase 1 — Test Base & Design System on `premium-ui`):**
  - Created branch `premium-ui` from `main` (leaving `origin/try-heroui` untouched) and added full test harness: `pytest` + `httpx` (`backend/tests/conftest.py`, `backend/tests/test_api_contracts.py` — 7/7 passing on isolated temp SQLite), `vitest` + `@testing-library/react` + `jsdom` (`frontend/vitest.config.ts`, `App.test.tsx`, `AnswerCard.test.tsx`, `status-badge.test.tsx`, `static-audit.test.ts` — 9/9 passing), and `@playwright/test` + `@axe-core/playwright` (`frontend/playwright.config.ts`, `frontend/e2e/phase1.spec.ts`).
  - Aligned `frontend/src/types/api.ts` (plus `mockData.ts`/`api.ts`) with `backend/app/schemas.py` (`QueryRequest.query`, numeric `Citation.id`, `AdminDocument.id`, `supersedes_id`), fixed Vite `import.meta.dirname` warning, and excluded test files from `tsconfig.app.json`.
  - Upgraded `index.css` with deep navy-charcoal dark surfaces (default), warm off-white light surfaces, single teal-blue brand accent (`--brand`), type scale (`13/15/17/22/32/44`), Indic line-height (`1.78`), radius tokens (`8/14/20`), and bridged `--aui-*` vars so vendored `@affectui` components match dark mode. Added reusable primitives (`button.tsx`, `input.tsx`, `card.tsx`, `status-badge.tsx`, `skeleton.tsx`, `toast.tsx`) and upgraded `Header.tsx` with a mobile bottom tab bar (`env(safe-area-inset-bottom)`).
- **2026-12-29 (Final Demo Prep on `main`):**
  - Checked out `main` (keeping `try-heroui` unmerged as backup), verified clean `frontend/dist` build (`991ms`), and created `backend/.env` from `.env.example` (awaiting `GEMINI_API_KEY` for live Gemini RAG; offline fallback verified active).
  - End-to-end smoke test passed: Admin login, PDF upload (`Borewell Licensing Amendment Circular 2026`, `relation_type=replaces`, `target_doc_id=2`), automatic superseding of 2025 circular (`status=superseded`), `HTTP 429` rate-limit verification, and `TE`/`HI` amended queries with verbatim PDF quotes in the Evidence Panel (`0` console errors, `0` overflow).
- **2026-12-29 (Component Overhaul & Handoff Setup):**
  - Replaced all 3 raw browser widgets in `AdminView.tsx` (`<input type="date">`, Amendment Relation `<select>`, Target Circular `<select>`) with custom Dark/Light-themed Radix `Popover` + `Calendar` (`react-day-picker` + `date-fns`) and Radix `Select` primitives (`select.tsx`, `popover.tsx`, `calendar.tsx`).
  - Removed the redundant dashed empty box on `Ask`, sharpened composer focus ring & `Verify ↑` active/disabled button contrast, and added themed scrollbars and `.cv-popover-in` animation in `index.css`.
  - Fixed two Pass 1 visual flaws caught in open-state QA screenshots: aligned `Calendar` `<`/`>` nav buttons to the exact `month_caption` baseline (`calendar.tsx`), and prevented premature `clause_ref` truncation in the `EvidencePanel` citation list (`EvidencePanel.tsx`).
  - Created `PROJECT_HANDOFF.md`, `AGENTS.md`, and `.agent/rules/sync-handoff.md`.
- **2026-12-29 (Navigation & 3-View UI Overhaul):**
  - Replaced header links with unified 3-tab navigation (`Ask`, `Proof`, `Admin`) synced to `/`, `/proof`, and `/admin` (`pushState` + `popstate`), moved language switcher exclusively inside `Ask`, and added `← Back to Ask` links on `Proof` and `Admin`.
  - Enriched `Ask` (quota badge, typed sample cards, `localStorage` Recent Queries + Clear History, Copy Answer, language tag), `Proof` (KPI progress bars, Methodology pillars, seeded Sample Evaluation table, `Try Live Query →`), and `Admin` (demo fill button, password visibility toggle, stats row, PDF preview/remove, search/filter/refresh).
  - Fixed `color-scheme: light/dark` for native controls and empty-state spacing in `CitizenView.tsx`.
- **2026-12-29 (MVP Build & Contract Fixes):**
  - Scaffolded React 19 + Vite + Tailwind v4 frontend and FastAPI + SQLAlchemy + ChromaDB + `google-genai` backend in parallel.
  - Fixed backend status enum typo (`"answered"` → `"verified"`), `Rs.`/`No.` sentence-splitter truncation in `rag.py`, and frontend payload field mismatch (`question` → `query` in `api.ts`).
  - Smoothed advisory bounce easing in `@affectui/tool-call-card-clean.tsx`.

---

## 8. Current Status & Pending Tasks
- **Verified Working:** Frontend build, 0 raw `<select>`/`type="date"`, 0 `impeccable detect` anti-patterns, FastAPI backend + SQLite seed (3 circulars with 2026 amending 2025, 1 admin, 50-question eval record), round-trip URL routing, offline RAG fallback, and responsive Dark/Light layouts at `1440×900` and `375×812`.
- **Pending / Optional Next Steps:**
  - Add a live `GEMINI_API_KEY` in `backend/.env` and re-run `seed.py` to populate ChromaDB embeddings with `gemini-embedding-001` and enable live multilingual `gemini-3.5-flash-lite` generation.
  - Configure PostgreSQL (`DATABASE_URL`) and Redis (`REDIS_URL`) for production deployment.
  - Consider code-splitting Vite output (`dist/assets/index-*.js` is currently ~710 kB gzip ~221 kB due to `framer-motion` + `react-day-picker` + Radix).

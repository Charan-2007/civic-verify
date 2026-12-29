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
- **2026-12-29 (Deep Audit, Unslop, Dogfood QA & HeroUI v3 Comparison):**
  - Cleaned dead code & unused deps (`App.css`, Vite template SVGs, unused `PopoverAnchor`/`SelectGroup`/duplicate `App` export, `@radix-ui/react-slot`, `class-variance-authority`).
  - Fixed backend validation & edge-case bugs: reject whitespace-only queries (`QueryRequest` `field_validator` → HTTP `422`), reject blank stripped PDF titles, add 20 MB upload cap (`HTTP 413`), and normalize SQLite naive UTC comparison in `_fresh_queries_today`.
  - Unslop pass across `CitizenView.tsx` & `ProofView.tsx` (tightened copy, removed decorative quota dot, concise `Sample Data` label) and fixed 2-line Hindi placeholder clipping at `375×812` (`min-h-[60px] sm:min-h-[44px]`).
  - Created git repo with baseline `main` (`shadcn/ui` + Radix) and comparison branch `try-heroui` (`@heroui/react@3.2.9` + `@heroui/styles@3.2.9`). Both branches preserved unmerged.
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
- **Git Branches (Both Preserved Unmerged):**
  - `main` (**Recommended** — `shadcn/ui` + Radix): CSS `41.31 kB` (`8.16 kB` gzip), JS `710.42 kB` (`221.44 kB` gzip), `819ms` build, crisp Dark/Light open-state `Calendar` & `Select` contrast. Switch: `git checkout main`.
  - `try-heroui` (`@heroui/react@3.2.9` + `@heroui/styles@3.2.9`): CSS `510.50 kB` (`49.12 kB` gzip, 6× larger), JS `964.22 kB` (`303.70 kB` gzip), `1.58s` build; compiles cleanly but `@heroui/styles` token collisions cause weak weekday/outside-day contrast in the dark Calendar popover. Switch: `git checkout try-heroui`.
- **Verified Working:** `tsc --noEmit`, `npm run build`, `python -m compileall`, `0` raw `<select>`/`type="date"`, `0` `impeccable detect` anti-patterns, whitespace-query rejection (`422`), Hindi/Telugu Indic layouts at `375×812` and `1440×900`, wrong-password alert, Clear History, round-trip URL routing, and open-state `Select`/`Calendar`/`EvidencePanel` screenshots.
- **Pending / Optional Next Steps:**
  - Add a live `GEMINI_API_KEY` in `backend/.env` and re-run `seed.py` to populate ChromaDB embeddings with `gemini-embedding-001` and enable live multilingual `gemini-3.5-flash-lite` generation.
  - Configure PostgreSQL (`DATABASE_URL`) and Redis (`REDIS_URL`) for production deployment.
  - Consider code-splitting Vite output (`dist/assets/index-*.js` is currently ~710 kB gzip ~221 kB due to `framer-motion` + `react-day-picker` + Radix).

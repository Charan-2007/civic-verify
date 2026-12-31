# CivicVerify — Project Handoff

> Single-read context document for any engineer or AI agent joining this repo. Keep this file strictly in sync with every code, UI, dependency, schema, or API change (enforced by `AGENTS.md` and `.agent/rules/sync-handoff.md`).

---

## 1. Project Idea & Goal
**CivicVerify** is a full-stack B2G AI platform where citizens ask questions about official municipal and legal PDF circulars in **English (`EN`), Telugu (`TE`), Hindi (`HI`), Tamil (`TA`), or Kannada (`KN`)** and receive strictly verified answers backed by exact verbatim PDF citations.

- **Target Users & Core Flows:**
  - **Citizens (`/` — Ask, no login):** Ask questions, switch language (`EN`/`TE`/`HI`/`TA`/`KN`), click typed sample cards (`Verified`, `Amended`, `No Evidence`), inspect inline `[1]` citation pills in the Evidence Drawer/Sheet, copy answers/quotes, restore **Recent Queries** from `localStorage`, follow up, and see graceful HTTP `429` daily-limit banners.
  - **Evaluators (`/proof` — Proof):** Audit real 50-question `backend/eval.py` benchmark metrics (`Top-3 Retrieval`, `Claim Faithfulness`, `Exact Quote Match`, `Correct Refusals`), 4-step Verification Method, filterable/expandable expected-vs-actual rows, and Known Limitations (shows `"Not yet measured"` until a real run is saved).
  - **Municipal Admins (`/admin` — Admin, JWT):** Sign in (with one-click demo fill), review circular registry stats/filters, upload PDF circulars, and declare amendment relations (`none`, `amends`, `replaces`, `repeals`) targeting prior circulars.

---

## 2. Tech Stack & Languages
- **Frontend (`frontend/`):**
  - React `^19.3.1`, TypeScript `~7.1.2`, Vite `^8.4.5`
  - Tailwind CSS v4 (`@tailwindcss/vite`), `clsx`, `tailwind-merge`
  - `framer-motion` (compositor-only animations, springs `< 250ms`, `prefers-reduced-motion`)
  - `lucide-react` icons
  - Radix UI primitives: `@radix-ui/react-dialog`, `@radix-ui/react-select`, `@radix-ui/react-popover`
  - `react-day-picker` + `date-fns` (custom themed Calendar inside Radix Popover)
  - `@affectui` free MIT components: `thinking-loader-clean`, `tool-call-card-clean`
  - Testing: `vitest` + `@testing-library/react` + `jsdom` (14 unit/static tests), `@playwright/test` + `@axe-core/playwright` (E2E + WCAG)
  - PWA: `manifest.webmanifest`, `icon.svg`, app-shell-only `sw.js` (skips `/api/*`)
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
├── render.yaml                      # Render Blueprint config (FastAPI, health check, optional PG/SQLite)
├── AGENTS.md                        # Standing agent rule enforcing PROJECT_HANDOFF.md sync
├── PROJECT_HANDOFF.md               # This file (single-read project context & changelog)
├── PRODUCT.md                       # Product truth & explicit-brief assumptions (impeccable)
├── README.md                        # Project overview, local setup, testing, Vercel/Render deploy guide
├── DEMO_SCRIPT.md                   # 3-minute Abhinava 2K26 demo walkthrough & checklist
├── .env.example                     # Root env reference (names only)
├── .gitignore                       # Ignores node_modules, .venv, .env, *.db, .code-review-graph/
├── .agent/
│   ├── rules/sync-handoff.md        # Persistent rule enforcing PROJECT_HANDOFF.md updates
│   └── skills/impeccable/           # Project-scoped design audit & craft skill
├── .agents/skills/                  # Project-scoped emilkowalski/skills (8 UI/motion skills)
├── frontend/
│   ├── vercel.json                  # Vercel SPA rewrite rule (routes /proof, /admin -> index.html)
│   ├── index.html                   # Dark-default no-flash script, Indic fonts, PWA manifest link
│   ├── components.json              # shadcn/ui config + @affectui registry
│   ├── vite.config.ts               # @/* alias + /api proxy to 127.0.0.1:8000
│   ├── vitest.config.ts             # Vitest + jsdom unit test config
│   ├── playwright.config.ts         # Playwright E2E + axe config
│   ├── e2e/                         # phase1.spec.ts, phase2.spec.ts
│   ├── public/
│   │   ├── fonts/                   # Copied local Roboto TTFs (Regular, Italic, Medium, Bold)
│   │   ├── icon.svg                 # Original CivicVerify SVG app icon
│   │   ├── manifest.webmanifest     # Installable PWA manifest
│   │   └── sw.js                    # App-shell-only service worker (skips /api/*)
│   └── src/
│       ├── index.css                # @font-face, Light/Dark semantic tokens, motion keyframes, scrollbars
│       ├── App.tsx                  # Root shell, lazy-loaded Proof/Admin, URL routing, EvidencePanel
│       ├── types/api.ts             # Locked TypeScript API contract types
│       ├── lib/api.ts               # Fetch client (relative /api/*), RateLimitError (429), VITE_USE_MOCK
│       ├── lib/i18n.ts              # 5-language UI translation dictionary (EN/TE/HI/TA/KN)
│       ├── lib/mockData.ts          # 5-language sample questions & mock responses
│       ├── lib/utils.ts             # cn() class-merging helper
│       ├── test/setup.ts            # Testing Library setup
│       └── components/
│           ├── Header.tsx           # Sticky h-14 3-tab nav + mobile bottom tab bar + theme toggle
│           ├── CitizenView.tsx      # Ask workspace: native-script lang switcher, composer, quota, recent
│           ├── AnswerCard.tsx       # Status/offline pills, Rule Change Timeline, inline [n] citations, trace
│           ├── EvidencePanel.tsx    # Desktop right drawer / mobile drag-to-close sheet
│           ├── ProofView.tsx        # Real eval.py 4 KPI cards, 4-step method, filterable audit table
│           ├── AdminView.tsx        # JWT login + stats, 4-step upload, confirm dialog, amendment chain
│           └── ui/                  # button, card, input, skeleton, status-badge, toast, select, popover, calendar, @affectui
└── backend/
    ├── requirements.txt             # Runtime Python deps (note: pytest/httpx not yet listed)
    ├── .env.example                 # Backend env template (never commit real .env)
    ├── seed.py                      # Idempotent seed: admin, 3 demo circulars (2026 amends 2025)
    ├── eval.py                      # Real 50-question evaluation runner
    ├── eval_questions.json          # 50-question benchmark suite (5 categories x 10)
    ├── eval_results.json            # Generated output from latest eval.py run
    ├── tests/                       # conftest.py, test_api_contracts, test_eval_phase4, test_trust_phase3 (21 tests)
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
- **Rate Limiting:** Configurable via `DAILY_QUERY_LIMIT` (currently `50` in local `backend/.env`; default `10` in code) fresh AI queries/day per IP on `POST /api/query` (`HTTP 429` JSON with `reset_at`, `limit`, `remaining_quota` on limit). Cached repeat queries do NOT consume quota. Citizens require no login.
- **Endpoints:**
  - `GET /api/quota` — `{ "limit": int, "used": int, "remaining": int, "reset_at": ISO-8601 UTC }` (server-driven daily quota status read on mount/navigation by `CitizenView.tsx`)
  - `POST /api/query` — `{ "query": string, "lang": "EN"|"TE"|"HI"|"TA"|"KN" }` → `{ "answer", "status": "verified"|"amended"|"insufficient_evidence", "action_step", "follow_ups", "citations": [{ "id", "document_title", "clause_ref", "page", "effective_date", "doc_status": "active"|"superseded", "verbatim_quote" }], "cached", "remaining_quota", "offline_mode"?, "mode"?, "claims"? }`
  - `POST /api/auth/login` — `{ "email", "password" }` → `{ "access_token", "token_type": "bearer" }`
  - `GET /api/admin/documents` (JWT) — array of `{ "id", "title", "effective_date", "status", "amendment_relation", "supersedes_id", "clause_count", "is_demo"? }`
  - `POST /api/admin/documents` (JWT, `multipart/form-data`: `file`, `title`, `effective_date`, `relation_type`: `none|amends|replaces|repeals`, optional `target_doc_id`)
  - `GET /api/eval` — `{ "top3_retrieval", "claim_faithfulness", "exact_quote_match", "total_questions", "updated_at", ... }`
  - `GET /api/health` — `{ "db", "chroma", "redis", "gemini_configured", "doc_count"?, "active_doc_count"? }`
- **Environment Variable Names (no secrets):**
  - Backend: `ENVIRONMENT`, `DATABASE_URL`, `REDIS_URL`, `CHROMA_DIR`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_EMBED_MODEL`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DAILY_QUERY_LIMIT`, `CORS_ORIGINS`
  - Frontend: `VITE_USE_MOCK`, `VITE_API_BASE_URL` (wired in `frontend/src/lib/api.ts`; defaults to `""` locally so the Vite `/api` proxy works seamlessly).

---

## 6. How to Run Locally
```powershell
# Optional: enable live Gemini RAG (offline keyword fallback works with no key)
Copy-Item "d:\Civic Verify\backend\.env.example" "d:\Civic Verify\backend\.env"
# Add GEMINI_API_KEY in backend\.env

# Backend (FastAPI on :8000)
cd "d:\Civic Verify\backend"
.\.venv\Scripts\python.exe seed.py
.\.venv\Scripts\python.exe eval.py
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000

# Frontend (Vite on :5173)
cd "d:\Civic Verify\frontend"
npm run dev -- --host 127.0.0.1 --port 5173

# Tests
cd "d:\Civic Verify\backend"; .\.venv\Scripts\python.exe -m pytest -v   # requires pytest + httpx
cd "d:\Civic Verify\frontend"; npm test                                 # vitest (14 tests)
cd "d:\Civic Verify\frontend"; npm run test:e2e                         # Playwright + axe
```
- **Demo Admin Login:** `admin@civicverify.gov` / `admin123` (or click **Fill Demo Credentials**).
- **Mock-only Frontend:** Set `VITE_USE_MOCK=true` in `frontend/.env`.

---

## 7. Changelog (Reverse Chronological)
- **2026-12-31 (`v1.3.2` — Auto-Regenerate Answer on Language Switch on `main`):**
  - Added `handleLanguageSwitch()` in `CitizenView.tsx`: when an answer is already displayed and the user clicks another language pill (`EN`/`TE`/`HI`/`TA`/`KN`), CivicVerify automatically re-queries `submitQuery(submittedQuestion, nextLang)` so the answer, action roadmap, headings, and follow-ups update immediately into the new language.
  - Bumped `frontend/package.json` to **`"version": "1.3.2"`**.
- **2026-12-31 (`v1.3.1` — Guaranteed Step-by-Step Roadmap Points for Every Answer on `main`):**
  - Added `frontend/src/lib/roadmapFallback.ts` (`resolveActionRoadmap`) so every `verified`/`amended` answer renders localized **Who to consult**, **Estimated cost / fees**, **Documents needed**, and **Step-by-step process** points inside **"What you should do next"** even when responses are cached, restored from `localStorage`, or missing backend `action_roadmap`.
  - Bumped `frontend/package.json` to **`"version": "1.3.1"`**.
- **2026-12-31 (`v1.3.0` — Citizen Action Roadmap inside "What you should do next" on `main`):**
  - Added optional `ActionRoadmapOut` (`office_to_consult`, `documents_needed`, `estimated_cost`, `steps`) to `backend/app/schemas.py` and `RAGActionRoadmapSchema` to `backend/app/rag.py` (strictly grounded in `<circular_data>` with explicit `"verify exact fee at municipal office"` guidance when absent; omitted on `insufficient_evidence` refusals), plus offline deterministic roadmaps for Property Tax, Water/Borewell, and Trade License queries.
  - Added `ActionRoadmap` TypeScript type (`frontend/src/types/api.ts`) and rendered the localized **Complete Action Roadmap** (`EN`, `TE`, `HI`, `TA`, `KN`) directly inside **"What you should do next"** in `AnswerCard.tsx` with icons for office, cost, document checklist, and numbered steps.
  - Bumped `frontend/package.json` to **`"version": "1.3.0"`**.
- **2026-12-31 (`v1.2.6` — Zero-Lag Frame-Synced HoldClearButton Fill on `main`):**
  - Removed the competing `transition-[width] duration-75 ease-linear` from `HoldClearButton.tsx` so the solid red fill (`width: ${pct}%`) stays 1:1 with the displayed percentage on every `requestAnimationFrame` tick and resets immediately on release.
  - Added a `clip-path`-masked white text/icon overlay clipped to the exact filled width so the label stays razor-sharp across both uncovered and filled portions of the button while keeping dimensions constant.
  - Bumped `frontend/package.json` to **`"version": "1.2.6"`**.
- **2026-12-31 (`v1.2.5` — Localized Top-Row TTS Button & Solid Red Hold Fill on `main`):**
  - Localized TTS labels (`Listen` / `Loading…` / `Stop`) across `EN`, `TE`, `HI`, `TA`, and `KN` in `AnswerCard.tsx` and surfaced the Speaker button right inside the top status badge row.
  - Upgraded `HoldClearButton.tsx` to a clearly visible solid red left-to-right progress fill (`bg-red-600/85` with crisp white text past 35%), keeping dimensions constant.
  - Audited `A-01`–`A-08` in `backend/eval_results.json`: all 8 were `quote_verified: true` / `offline_mode: false` (live Gemini) and failed only because Gemini returned `amended` instead of `verified`.
  - Bumped `frontend/package.json` to **`"version": "1.2.5"`**.
- **2026-12-31 (`v1.2.4` — Pin `edge-tts>=7.3.1` & TTS Error Logging on `main`):**
  - Pinned `edge-tts>=7.3.1` in `backend/requirements.txt` to avoid Microsoft's HTTP 403 handshake rejection on older versions.
  - Upgraded `POST /api/tts` error logging in `backend/app/main.py` to log `lang`, `voice`, exception type, and message cleanly for Render log debugging.
  - Note for Render debugging: inspect Render logs for `Gemini generation failed` (`429 RESOURCE_EXHAUSTED` Free Tier 15 RPM limit, `503 UNAVAILABLE` demand spike, or invalid `GEMINI_API_KEY`).
  - Bumped `frontend/package.json` to **`"version": "1.2.4"`**.
- **2026-12-31 (`v1.2.3` — Your Session Stats on ProofView on `main`):**
  - Added `frontend/src/lib/userStats.ts` (`cv-user-stats` in `localStorage`) and wired `recordUserQueryStat()` in `CitizenView.tsx` to track total asked, verified/amended/refused breakdown, total citations, average response time (ms), and `live` vs `offline` mode counts.
  - Added localized **Your Session Stats** card section (`EN`, `TE`, `HI`, `TA`, `KN`) with empty state and **Reset** button directly on `ProofView.tsx` alongside the fixed 50-question benchmark.
  - Bumped `frontend/package.json` to **`"version": "1.2.3"`**.
- **2026-12-31 (`v1.2.2` — Full ProofView Localization & `mixed` Mode Badge Fix on `main`):**
  - Passed `lang={lang}` from `App.tsx` to `ProofView.tsx` and localized headings, subtitle, `Try Live Query`, run summary strip, mode badges (`Live Gemini RAG` / `Mixed mode` / `Offline keyword baseline`), all 4 KPI cards, and `Verification Method` Steps 1–4 across `EN`, `TE`, `HI`, `TA`, and `KN`.
  - Fixed `ProofView.tsx` mode badge so `metrics.mode === "mixed"` displays **`Mixed mode`** instead of mislabeling it as `"Offline keyword baseline"`.
  - Bumped `frontend/package.json` to **`"version": "1.2.2"`**.
- **2026-12-31 (`v1.2.1` — Benchmark Results Sync & Original English Quote Toggle on `main`):**
  - Committed fresh `backend/eval_results.json` from `eval.py --clean-corpus` (`mixed / gemini-3.5-flash-lite`, `fallbacks=10`: `31/50 passed`, **`Top-3=86.7%`**, **`Faithfulness=94.4%`**, **`ExactQuote=100.0%`**, **`Refusals=100.0%`**).
  - Added compact `Show original English quote` / `Hide original English quote` toggle inside `AnswerCard.tsx` Source Clauses for non-English sessions so judges can verify exact character-for-character PDF citations inline.
  - Bumped `frontend/package.json` to **`"version": "1.2.1"`**.
- **2026-12-31 (`v1.2.0` — Theme Logos, Neural TTS Speaker Button & `A-`/`A`/`A+` Scaling on `main`):**
  - Cropped Gemini sparkle watermark from both uploaded logo images and exported `frontend/public/logo-light.png` & `frontend/public/logo-dark.png` (256×256 PNGs); updated `Header.tsx` to swap logos automatically with theme.
  - Added `edge-tts>=6.1.0` to `backend/requirements.txt` and `POST /api/tts` streaming neural MP3 voices (`en-IN-NeerjaNeural`, `te-IN-ShrutiNeural`, `hi-IN-SwaraNeural`, `ta-IN-PallaviNeural`, `kn-IN-SapnaNeural`). Added a **Listen / Stop** Speaker button in `AnswerCard.tsx` with automatic browser `speechSynthesis` fallback.
  - Added persistent **`A-` / `A` / `A+`** font-size controls (`14px`–`20px`, saved in `localStorage('cv-font-scale')`) in `Header.tsx`.
  - Bumped `frontend/package.json` to **`"version": "1.2.0"`**.
- **2026-12-31 (`v1.1.2` — Localized Demo Circular Titles & Header Overflow Hardening on `main`):**
  - Added `CIRCULAR_TITLES_BY_CODE` (`MC/PT/2026-03`, `MC/WS/2026-05`, `MC/PT/2025-14`, `MC/WS/2025-08`) across `EN`, `TE`, `HI`, `TA`, and `KN` in `CitizenView.tsx`, keeping the original title as fallback for newly uploaded Admin PDFs.
  - Added `whitespace-nowrap`, `shrink-0`, and responsive padding (`px-2.5 lg:px-3.5`) to desktop nav links in `Header.tsx` so longer Telugu/Tamil nav labels never clip right-side controls.
  - Bumped `frontend/package.json` to `"version": "1.1.2"`.
- **2026-12-31 (`v1.1.1` — Localize Circular Cards & Format Card Dates on `main`):**
  - Localized `"View circular"`, `"Ask about this"`, `"Compare with active rule"`, `"Close"`, and `"Demo data"` across all 5 languages (`EN`, `TE`, `HI`, `TA`, `KN`) in `CitizenView.tsx`.
  - Formatted circular card effective dates with `formatDisplayDate()` (`1 Apr 2026`, `1 Jul 2026`, `1 Apr 2025`).
  - Bumped `frontend/package.json` to `"version": "1.1.1"`.
- **2026-12-31 (`v1.1.0` — Constant-Size Hold Button & Header Version Badge on `main`):**
  - Locked `HoldClearButton.tsx` dimensions during press-and-hold (removed `active:scale-[0.98]`, added `whitespace-nowrap` and invisible label spacer grid so `%` progress never shifts or resizes the button).
  - Bumped `frontend/package.json` to `"version": "1.1.0"`, displayed a subtle `v1.1.0` badge beside `CivicVerify` in `Header.tsx`, and added the patch-bump standing rule to `AGENTS.md`.
- **2026-12-31 (Mic Fallback Copy & README Hackathon Demo Flow on `main`):**
  - Updated unsupported Web Speech API inline notice in `CitizenView.tsx` to `"Voice input works best in Chrome or Edge."`.
  - Updated `README.md` with the current production/UX feature list and a crisp 60-second hackathon demo flow.
- **2026-12-31 (Admin Delete, ChromaDB Auto-Rebuild, Hold-to-Clear, Dates, Logo & ErrorBoundary on `main`):**
  - Added admin-authenticated `DELETE /api/documents/{id}` (and `/api/admin/documents/{id}` alias) in `backend/app/main.py` + `delete_document_clauses` / `indexed_count` in `backend/app/vector_store.py`. Deleting an amendment restores the target circular to `active` if no other active replacing/repealing amendment references it.
  - Added automatic ChromaDB startup rebuild in `lifespan` when `indexed_count() < len(db_clauses)` (protects against Render Free ephemeral disk wipes).
  - Added `ACTIONS` column with compact Delete (trash icon) + inline `Confirm / Cancel` state in `AdminView.tsx` (desktop table + mobile cards; no `window.confirm`) and wired `deleteAdminDocument()` in `frontend/src/lib/api.ts`.
  - Added `formatDisplayDate` (`D MMM YYYY`, timezone-safe) in `frontend/src/lib/utils.ts` and applied it across `AnswerCard.tsx`, `CitizenView.tsx`, and `AdminView.tsx` (Target Circular dropdown, table, mobile cards, Amendment Chain).
  - Replaced `Clear History` with `HoldClearButton.tsx` (~1.5s pointer press-and-hold with smooth left-to-right red fill, cancel/reset on early release).
  - Upgraded the CivicVerify SVG mark (`frontend/public/icon.svg` and `Header.tsx`), fixed Source Clauses title clipping in `AnswerCard.tsx` (`line-clamp-2` instead of `truncate`), and added a top-level `ErrorBoundary.tsx` wrapping `<App />` in `main.tsx`.
- **2026-12-30 (Fix Stale `index.html` Caching on Vercel & Service Worker on `main`):**
  - Updated `frontend/vercel.json` to add `Cache-Control: no-cache, no-store, must-revalidate` headers for `/`, `/index.html`, and `/sw.js`, and excluded `/assets/`, `/fonts/`, `/sw.js`, `/manifest.webmanifest`, and `/icon.svg` from the SPA fallback rewrite so missing hashed assets return `404` instead of `text/html`.
  - Upgraded `frontend/public/sw.js` to `civicverify-shell-v2` (clearing stale `v1` caches on activate), switched HTML navigations to **network-first**, and stopped intercepting `/assets/` and `/fonts/` so returning visitors never hit a blank white screen after a deploy.
- **2026-12-30 (Speech-to-Text Mic Button & psycopg2 URL Normalization on `main`):**
  - Added browser-native Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) **Mic button** inside `CitizenView.tsx` composer mapped to `en-IN`, `te-IN`, `hi-IN`, `ta-IN`, `kn-IN` with listening pulse state, transcript insertion (no auto-submit), cleanup on unmount, and inline notices for unsupported browsers or denied mic permissions (no `window.alert`).
  - Normalized both `postgres://` and `postgresql://` to `postgresql+psycopg2://` in `backend/app/config.py` so plain Render Postgres URLs work out of the box with SQLAlchemy.
- **2026-12-30 (Render & Vercel Deployment Config on `main`):**
  - Added `render.yaml` (`rootDir: backend`, `python seed.py && uvicorn app.main:app --host 0.0.0.0 --port $PORT`, `/api/health` check, auto-generated `JWT_SECRET`, optional `DATABASE_URL`/`REDIS_URL`).
  - Added `frontend/vercel.json` SPA fallback rewrite (`/(.*) -> /index.html`).
  - Normalized legacy `postgres://` URLs to `postgresql://` in `backend/app/config.py` for Render PostgreSQL compatibility.
- **2026-12-30 (`eval.py` Honesty Fix & Admin Upload E2E Test on `main`):**
  - Updated `backend/eval.py` to record `offline_mode` per question, report honest top-level `mode` (`live` / `mixed` / `offline`) + `offline_fallback_count`, and added `--clean-corpus` (isolated 3-circular temp DB + ChromaDB with precomputed vector reuse).
  - Verified full live Admin PDF upload E2E (`mc_test_2026_99.pdf` with `relation_type=amends` targeting Doc 3): `HTTP 201`, ChromaDB jumped `11 → 14 indexed`, `doc_count: 4 → 5`, target Doc 3 stayed `active`, live Gemini `Ask` query returned `status=amended` with verbatim `Section 5.1` quote (`mode=live`, `supported=true`), and cleanup restored `chroma: ok (11 indexed)` / `doc_count: 4`.
- **2026-12-30 (Audit Fixes F1–F7, Mobile & A11y Pass on `main`):**
  - **F1 (Server-driven quota):** Added `QuotaResponse` (`backend/app/schemas.py`), `_next_reset_iso()`, `GET /api/quota`, and `reset_at`/`limit` on `HTTP 429` (`backend/app/main.py`). Wired `fetchQuota()` in `frontend/src/lib/api.ts` and `CitizenView.tsx` so quota persists across tab navigation (`40/50 → 39/50` verified live) and `429` shows reset time, cached-repeat note, and retry button. Isolated `test_cache_isolation_invalidation_and_quota_429` from local `.env` by patching `DAILY_QUERY_LIMIT=10`.
  - **F2 & F5 (Circular details + Demo data):** Separated **View circular** (Radix `Dialog` modal) from **Compare with active rule** / **Ask about this** query buttons on `Ask` → **Loaded Circulars & Policy Updates**, and added persistent `Demo data` badges on `Ask` and `AnswerCard.tsx`.
  - **F3, F4 & F6 (Proof baseline badge + mobile cards + a11y):** Badged non-live `ProofView.tsx` runs as `"Offline keyword baseline"`, rendered stacked case cards on `< md` mobile (no horizontal overflow at `390×844`), and added keyboard-accessible **`Details`** buttons with `aria-expanded` on desktop rows (`ProofView.test.tsx` updated for dual responsive rendering).
  - **F7, Mobile & A11y:** Made Property Tax `action_step` and Gemini prompt date-aware in `backend/app/rag.py` (marks June 30, 2026 rebate window as **closed** when past). Added `maxHeight=220` auto-grow textarea (`CitizenView.tsx`), localized `Header.tsx` nav labels (`EN`/`TE`/`HI`/`TA`/`KN`, removed unused `label` destructuring), confirmed `aria-label` on `AdminView.tsx` Radix selects, and added `Tab`/`Shift+Tab` focus trap + `Escape` dismissal to `OnboardingGuide.tsx`.
- **2026-12-30 (DAILY_QUERY_LIMIT=50 & Language-First Spotlight Tour on `main`):**
  - Bumped `DAILY_QUERY_LIMIT=50` in `backend/.env` and `DAILY_LIMIT = 50` in `CitizenView.tsx`.
  - Rebuilt `OnboardingGuide.tsx` + `guideData.ts` as a Language-First Spotlight Tour: Step 0 picks `English | తెలుగు | हिन्दी | தமிழ் | ಕನ್ನಡ` (switching app + tour immediately), followed by exactly 3 live spotlight steps (`Search bar` composer, `Proof` tab, `Admin` tab) with auto-clamped tooltips across desktop top nav and mobile bottom tab bar (`data-tour` hooks in `Header.tsx` & `CitizenView.tsx`).
- **2026-12-30 (3-Pass UI/UX Overhaul, Glassmorphism, Onboarding Guide & 5-Language Audit on `main`):**
  - **Pass 1:** Loaded `Plus Jakarta Sans` + `JetBrains Mono` + Indic Noto Sans fonts (`index.html`, `index.css`), added ambient radial mesh backdrop (`.cv-ambient-bg`) and Gaussian frosted glass utilities (`.cv-glass`, `.cv-glass-nav`) across navbar, mobile tab bar, search composer, AnswerCard, Guide modal, and Radix `Select`/`Popover`. Added `OnboardingGuide.tsx` (4-step glassmorphic modal auto-opening once via `localStorage('cv-guide-seen')` + `? Guide` replay button in `Header.tsx`), **"Browse civic services"** 4-card grid, and **"Loaded Circulars & Policy Updates"** strip (`guideData.ts`).
  - **Pass 2 (Gate 1 Fixes + 5-Lang Audit):** Softened Guide modal backdrop, shortened `Ctrl+Enter · /` hint, right-aligned circular count pill, localized all `LOADED_CIRCULARS` summaries & `"Effective"` labels across `EN`/`TE`/`HI`/`TA`/`KN`, and made circular cards clickable. Audited all 5 languages + Telugu Guide modal in `agent-browser` (`0` overflow, `0` console errors).
  - **Pass 3 (Gate 2 Fixes + Verification):** Fixed Tamil 2-line textarea placeholder clipping (`min-h-[72px] sm:min-h-[68px] leading-[1.65]`) and updated `App.test.tsx` (`cv-guide-seen`) so all 14/14 `vitest` and 21/21 `pytest` pass alongside `npm run build` (`909ms`).
- **2026-12-30 (Live ChromaDB Indexing & Ask UI Polish on `main`):**
  - Re-indexed all 11 circular clauses (4 docs) into ChromaDB using live `gemini-embedding-001` (768-dim L2-normalized vectors); `/api/health` now reports `chroma: ok (11 indexed)` and `gemini_configured: true`. Restarted stale uvicorn worker so in-memory HNSW index and cache reloaded cleanly.
  - Verified live Telugu `Amended` card (`సవరించబడింది · తేదీ చూడండి`, `7.5%` rebate / `1.5%` late penalty, `Section 2.1 (Amended)` & `Section 3.4 (Amended)`, zero `Offline mode` badge).
  - Polished `CitizenView.tsx` (`చరిత్రను తొలగించు` / Clear History styled as destructive rose button + smooth explicit hover transitions) and `AnswerCard.tsx` (tighter padding/gaps, left-accent tint on **What to do next**, softer nested timeline/source card surfaces with explicit `duration-200` transitions).
- **2026-12-30 (Docs Audit & Sync on `s_updated`):**
  - Synced stale `PROJECT_HANDOFF.md` sections (1, 2, 3, 5, 6, 8) with `s_updated` (`d49a5cf`): real `eval.py` Proof view, updated folder tree/deps (removed `cva`/`react-slot`, added `vitest`/Playwright/PWA), new API fields (`doc_count`, `active_doc_count`, `offline_mode`, `mode`, `claims`, `is_demo`), and `ENVIRONMENT` env var.
  - Add `pytest>=8.0.0` and `httpx>=0.27.0` to `backend/requirements.txt` and wire `VITE_API_BASE_URL` in `frontend/src/lib/api.ts` (both resolved prior to merging `s_updated` into `main`).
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
- **Active Branch:** `main` (F1–F7 audit fixes, spotlight tour, and UI overhaul committed & pushed; `try-heroui` untouched).
- **Verified Working (`main`):**
  - Live Gemini RAG active: `/api/health` shows `chroma: ok (11 indexed)`, `gemini_configured: true`; `/api/quota` returns `limit: 50`, `reset_at` (UTC midnight).
  - Backend `pytest`: `21/21` passed (`6.09s`, 3 deprecation warnings).
  - Frontend `vitest`: `6/6` files, `14/14` tests passed (`5.41s`).
  - Production build: `tsc -b && vite build` passed (`856ms`).
  - Live QA (`1440×900` & `390×844`, `agent-browser`): `Escape` closes `OnboardingGuide`, quota persists `40/50 → 39/50` across `Ask ↔ Proof`, **View circular** opens modal without querying, **Demo data** badges visible on `Ask` + answer card, June 30, 2026 rebate marked **closed**, `Proof` shows `Offline keyword baseline` + `100` `button[aria-expanded]` triggers, `0` horizontal overflow on `390×844`, `0` console errors.
- **Pending / Known Caveats:**
  - Commit and push the F1–F7 edits on `main` when ready.
  - Re-run `backend/eval.py` against live Gemini if you want live RAG scores replacing the honest `"Offline keyword baseline"` (`40/50`).
  - Configure PostgreSQL (`DATABASE_URL`), Redis (`REDIS_URL`), and `ENVIRONMENT=production` for production deployment.

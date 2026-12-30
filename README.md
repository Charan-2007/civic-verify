# CivicVerify

**Trustworthy AI in Public Services** — *Abhinava 2K26 (`ABH26-AI-G19`)*

CivicVerify lets citizens ask questions about municipal circulars in **English (`EN`), Telugu (`TE`), Hindi (`HI`), Tamil (`TA`), or Kannada (`KN`)** and receive strictly grounded answers backed by exact verbatim PDF quotes, amendment timelines, and safe refusals when evidence is missing.

---

## Key Trust Guarantees

- **Claim-level verification:** Every atomic claim must link to a retrieved clause with an exact substring quote AND pass numeric/keyword grounding. Unsupported claims are dropped; if the primary claim fails, CivicVerify refuses with `insufficient_evidence`.
- **Amendment-aware retrieval:** Active amendments pair with superseded targets. Partial amendments (`amends`) keep unchanged clauses active; full replacements (`replaces` / `repeals`) mark the prior circular superseded. Future-dated rules are not applied prematurely.
- **Honest offline mode:** When `GEMINI_API_KEY` is missing or fails, fallback responses carry an explicit **`Offline mode`** badge and are never disguised as AI-verified answers.
- **Prompt-injection hardening:** PDF text is wrapped in `<circular_data>` XML delimiters and treated strictly as untrusted data. Uploads validate `.pdf` extension, `%PDF-` header bytes, size (≤ 20 MB), and readable text.
- **Real, reproducible evaluation:** Run `backend/eval.py` against the 50-question suite (`backend/eval_questions.json`). `/proof` shows `"Not yet measured"` until a real run is saved — zero hardcoded scores.
- **Security & privacy:** Corpus-versioned cache keys cleared on every upload; repeat queries don't consume daily IP quota (server-driven via `GET /api/quota`); JWT-protected admin routes with login rate limiting and audit logs for uploads, status changes & deletions; PWA service worker (`sw.js` v2) uses network-first HTML navigations and skips `/api/*` so stale rules/assets are never served.

## Recent Production & UX Features
- **Multilingual UI & Voice Input:** 5-language UI (`EN`, `TE`, `HI`, `TA`, `KN`) with browser-native Web Speech API **Mic button** (`en-IN`, `te-IN`, `hi-IN`, `ta-IN`, `kn-IN`) and graceful inline fallback (`"Voice input works best in Chrome or Edge."`).
- **Admin Delete & ChromaDB Auto-Rebuild:** `DELETE /api/documents/{id}` removes circulars from PostgreSQL/SQLite and ChromaDB, restores superseded priors when no active superseder remains, and auto-rebuilds ChromaDB on FastAPI startup if ephemeral storage was wiped on Render Free.
- **Safety & Polish:** Press-and-hold (~1.5s) **Clear History** button with red fill progress, timezone-safe `D MMM YYYY` dates (`2 Apr 2026`), top-level React `ErrorBoundary`, modern shield SVG mark, and non-clipped Source Clauses cards.

## 60-Second Hackathon Demo Flow
1. **Ask (`/` — 15s):** Click the **Amended** sample card (or ask in Telugu/Hindi via language pills or the Mic button) to show the plain-language answer, date-aware next step, and `Amended · Check Date` badge.
2. **Evidence Drawer (10s):** Click citation `[1]` to show the exact verbatim PDF quote, clause ref, page number, and `Active`/`Superseded` pill.
3. **Proof (`/proof` — 10s):** Show the real `backend/eval.py` benchmark KPIs, 4-step verification method, and expandable expected-vs-actual audit rows.
4. **Admin (`/admin` — 20s):** Sign in, upload a sample PDF circular (`Amends`), watch `Indexed Clauses` increase, query the new rule on **Ask**, then delete it via the inline `Confirm / Cancel` button.
5. **No Evidence Safety (5s):** Ask an off-topic question (e.g., passport renewal) to prove safe refusal with zero hallucinated citations.

---

## Quick Start (Local)

### Backend (FastAPI on `:8000`)
> Note: Use **Python 3.13** for full ChromaDB vector support (`onnxruntime` does not yet ship Python 3.15 wheels). Offline keyword fallback works on Python 3.13 and 3.15.

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
# Add GEMINI_API_KEY in backend\.env (optional; offline fallback works without it)
.\.venv\Scripts\python.exe seed.py
.\.venv\Scripts\python.exe eval.py   # generates real backend/eval_results.json
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### Frontend (Vite on `:5173`)

```powershell
cd frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

Open `http://127.0.0.1:5173/`.
- **Admin sign-in (dev only):** `admin@civicverify.gov` / `admin123` (demo fill button is automatically hidden in production builds).

---

## Testing

```powershell
# Backend contract, trust & eval tests (21 tests, isolated temp SQLite)
cd backend
.\.venv\Scripts\python.exe -m pytest -v

# Frontend unit & static rule-audit tests (14 tests)
cd frontend
npm test

# Production build (typecheck + code-split chunks)
npm run build

# Playwright E2E + axe WCAG 2A/2AA tests (requires local dev server running)
npm run test:e2e
```

---

## Current Baseline Evaluation (`offline / offline-deterministic`)

Generated by `python backend/eval.py` (saved in `backend/eval_results.json`):
- **Passed:** `40 / 50`
- **Top-3 Retrieval:** `73.3%` *(native-script Indic keyword misses are expected until live Gemini embeddings are enabled)*
- **Claim Faithfulness:** `100.0%` *(all 10 fake/mismatched citations rejected)*
- **Exact Quote Match:** `100.0%`
- **Correct Refusals:** `90.0%`

---

## Deployment Guide (Vercel + Render)

### 1. Backend → Render Web Service
- **Root directory:** `backend`
- **Python version:** `3.13`
- **Build command:** `pip install -r requirements.txt`
- **Start command:** `python seed.py && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
  *(Running `seed.py` on start ensures idempotent recovery on Render's ephemeral disk; attach a persistent disk or external PostgreSQL `DATABASE_URL` for long-term uploads.)*
- **Environment variables:**
  - `ENVIRONMENT=production`
  - `GEMINI_API_KEY=<your-key>`
  - `JWT_SECRET=<random-32+-char-secret>`
  - `ADMIN_EMAIL=<your-admin-email>`
  - `ADMIN_PASSWORD=<strong-10+-char-password>`
  - `CORS_ORIGINS=https://<your-vercel-app>.vercel.app`
  - Optional: `DATABASE_URL`, `REDIS_URL`

### 2. Frontend → Vercel
- **Root directory:** `frontend`
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Environment variables:**
  - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com` *(or configure a Vercel rewrite from `/api/:path*` to your Render backend)*
  - `VITE_USE_MOCK=false`
- **SPA Routing:** Add a rewrite rule sending non-asset routes (`/proof`, `/admin`) to `/index.html`.

# CivicVerify — 3-Minute Demo Script

**Hackathon:** Abhinava 2K26 · Problem Statement `ABH26-AI-G19` (*Trustworthy AI in Public Services*)

---

## 0:00 – 0:25 | The Problem & Opening (`/`)
- Start on `http://127.0.0.1:5173/` (Dark mode default, clean desktop view).
- **Say:** *"Citizens struggle with PDF municipal circulars — especially when a 2026 circular quietly amends a 2025 fee. Generic chatbots guess. CivicVerify answers ONLY from loaded circulars and shows verbatim proof."*
- Point out the empty state: centered headline, **How we verify** strip, live **Coverage** note, and native-script language switcher (`EN`, `తెలుగు`, `हिन्दी`, `தமிழ்`, `ಕನ್ನಡ`).

## 0:25 – 1:05 | Amended Rule + Verbatim Proof (`/`)
- Click the **Amended** sample card (*property tax rebate & penalty*).
- **Point out:**
  1. Amber **Amended · Check Date** badge (plus **Offline mode** badge if running without `GEMINI_API_KEY` — explain that fallback output is *never* disguised as AI-verified).
  2. **Rule Change Timeline**: struck `Superseded` 2025 rule (`5%`) → active 2026 rule (`7.5%`).
  3. **What you should do next** action box.
  4. Hover citation pill `[1]` for source preview → click `[2]` to open the **Evidence Panel** with the exact original-language PDF quote, clause reference, page number, and effective date.
  5. Press `Esc` to close and show keyboard focus returning right back to pill `[2]`.

## 1:05 – 1:35 | Safe Refusal & Multilingual UI (`/`)
- Switch language to **తెలుగు** (or **हिन्दी**) — show that *every* UI label updates immediately with unclipped Indic typography.
- Switch back to `EN` and click the **No Evidence** sample card (*passport / weather*).
- **Say:** *"When a question isn't covered, CivicVerify refuses calmly, states what it searched, and points citizens to the municipal ward office instead of hallucinating."*

## 1:35 – 2:15 | Real Benchmark Proof (`/proof`)
- Navigate to **Proof**.
- **Say:** *"We removed every hard-coded score. These numbers come straight from `backend/eval.py` across 50 real test cases — including our failures."*
- Show the 4 KPI cards (`Top-3 Retrieval`, `Claim Faithfulness`, `Exact Quote Match`, `Correct Refusals`), the run mode badge, filter by **Failed**, and expand a failed row to show expected vs actual transparently.

## 2:15 – 2:50 | Admin Lifecycle & Safety (`/admin`)
- Navigate to **Admin**, sign in, and show:
  1. **Demo document, not an official circular** labels.
  2. **Amendment Chain** showing `2026 amends 2025`.
  3. Select **Replaces existing circular** on the upload form → click **Upload & Index** → show the **Confirm circular replacement** dialog naming the circular that will be superseded → click **Cancel** (nothing changes!).
  4. Briefly note upload validation (`%PDF-` header check, size cap, prompt-injection XML delimiters, audit logs, and login rate limiting).

## 2:50 – 3:00 | Close
- **Say:** *"CivicVerify treats civic rules like banking data: verified claims, exact PDF quotes, amendment awareness, and honest refusals."*

---

## Backup Checklist Before Presenting
- [ ] Local backend + frontend running on `127.0.0.1:8000` & `127.0.0.1:5173`.
- [ ] Keep `backend/eval_results.json` fresh from `python backend/eval.py`.
- [ ] Record a 90-second screen capture backup in case venue Wi-Fi drops.
- [ ] Verify no `.env` files or API keys appear in `git status`.

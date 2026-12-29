# CivicVerify — Product Context

> Explicit-brief assumptions recorded from the hackathon specification (no interactive Q&A round).

## Product
**CivicVerify** is a full-stack B2G AI platform where citizens ask questions about official municipal and legal PDF circulars in English (`EN`), Telugu (`TE`), Hindi (`HI`), Tamil (`TA`), or Kannada (`KN`) and receive strictly verified answers backed by exact verbatim PDF citations.

## Users & Jobs to Be Done
- **Citizens (no login required):** Ask everyday questions about municipal circulars, fees, permits, water/sanitation rules, property tax deadlines, and active amendments. Verify every claim against the exact verbatim PDF quote, clause reference, page number, and effective date. Know immediately whether a clause is `verified`, `amended` (with superseded status flagged), or has `insufficient_evidence`.
- **Municipal Admins (JWT-authenticated):** Upload official PDF circulars, specify effective dates and amendment relationships (`none`, `amends`, `replaces`, `repeals`) targeting prior circulars, and audit the active/superseded status of every circular in the corpus.
- **Evaluators / Judges:** Inspect the `Proof` benchmark tab showing compact retrieval accuracy, claim faithfulness, and exact quote match metrics (`tabular-nums`).

## Surface Mode
**Operate** — Precision, restraint, high legibility, scannable hierarchy, instant feedback, zero marketing hero clutter, zero neon glows, zero purple gradients.

## Key Constraints
- **Languages:** `EN`, `TE`, `HI`, `TA`, `KN` with Indic font fallbacks (`Noto Sans Telugu`, `Noto Sans Devanagari`, `Noto Sans Tamil`, `Noto Sans Kannada`).
- **Themes:** Light and Dark mode via `shadcn/ui` semantic CSS variables. **Dark mode default** — crisp charcoal/slate surfaces, subtle `1px` borders, high-contrast text, restrained emerald/amber/slate status tones.
- **Rate Limit:** 10 fresh AI queries/day per IP on `POST /api/query`; cached repeat queries do not consume quota; HTTP `429` shows a graceful banner.
- **No Hallucinations:** Strictly refuse with `insufficient_evidence` when PDF clauses do not support an answer.
- **Motion:** 60fps compositor-only (`transform`, `opacity`), snappy springs (`< 250ms`), `active:scale-[0.98]` press states, no `transition-all`, `prefers-reduced-motion` honored, `CLS = 0`.

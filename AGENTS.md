# AGENTS.md — CivicVerify

## Mandatory Standing Rules

1. **Always Sync `PROJECT_HANDOFF.md`:**
   Before finishing **ANY** turn that modifies code, UI, dependencies, folder structure, API contracts, skills, or configs, you MUST update `PROJECT_HANDOFF.md` (relevant sections + append a 1–3 bullet entry to the **Changelog** with what changed and why). Never leave `PROJECT_HANDOFF.md` out of sync with the repo.
   - **Version bump:** Increment the patch version in `frontend/package.json` on every push to `origin/main` so the visible `vX.Y.Z` badge in the header reflects the latest deployed build.

2. **UI & Design Rules:**
   - Follow `pbakaus/impeccable` (`.agent/skills/impeccable/`) and `emilkowalski/skills` (`.agents/skills/`). Do **NOT** apply `ui-ux-pro-max` rules in this workspace.
   - Never use raw browser `<select>`, `<input type="date">`, `window.alert`, or `window.confirm` in `frontend/src/`. Use the themed Radix `Select`, `Popover` + `Calendar`, and inline status/error banners.
   - Use semantic CSS variables only (no hardcoded hex colors inside components) and preserve Light/Dark mode parity with Dark mode as default.

3. **Backend AI SDK Rules:**
   - Use the current official `google-genai` Python SDK (`from google import genai`) — never deprecated `google-generativeai`.
   - For `gemini-3.5-flash-lite`, do NOT pass `temperature`, `top_k`, `top_p`, `frequency_penalty`, or `presence_penalty`.
   - For `gemini-embedding-001` with `output_dimensionality=768`, L2-normalize vectors manually before storing/querying in ChromaDB.

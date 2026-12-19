# Kifayah — Core Specification (3-Tab Option C)

## Tab 1: Practise (`src/components/practise/` — Owner: Sofea)
- 3 Selangor scenarios: Natural Death at Home, Infectious Disease (COVID-19), Fire Death (Body Rentung).
- Each step presents a realistic decision; wrong choices gently show real-life consequence + verified Fact Card with Malaysian source, then let the user select the right step.
- Pickable *barang mandi & kafan* prep tray (item-only, respectful) + guided Sunnah *mandi* sequence simulator inside Scenario A; selecting water mandi in Scenario B or C shows the *tayammum* Fact Card.
- Calm readiness summary (*Tahap Kesediaan*) saved to `localStorage`.

## Tab 2: Quick Guide (`src/components/quick-guide/` — Owner: Jiah)
- 3-tap triage selector: Death Situation (Home / Hospital Infectious / Fire) + State (`Selangor` active; other Malaysian states marked `Coming soon`).
- Displays exact agency sequence, document packing list (`MyKad`, clinic book, `Borang JPN.LM02`), *mandi* vs. *tayammum* rule, and a tickable checklist persisted in `localStorage`.
- 1-tap **Copy for Family WhatsApp** button outputting clean formatted plain text.

## Tab 3: Tanya Kifayah (`src/components/chat/` + `src/app/api/chat/` — Owner: Ain)
- 5-step Clarifying Agentic Verification RAG:
  1. `classify_context`: detects situation, state, language (EN/BM), and missing facts.
  2. `ask_clarifying_question`: asks 1–2 calm follow-up questions with 1-tap quick-reply chips if context is missing.
  3. `fetch_verified_sources`: retrieves matching passages from `src/data/knowledge.json` + optional allowlisted `.gov.my` check (`muftiwp.gov.my`, `muftiselangor.gov.my`, `jpn.gov.my`, `moh.gov.my`, `islam.gov.my`).
  4. `verify_grounding`: refuses honestly if no verified Malaysian source matches.
  5. `synthesize_grounded_reply`: Gemini API primary (`temperature: 0.1`) -> Local LLM dev backup (`localhost`) -> deterministic verified passage fallback on Vercel.
- Collapsible **Agent Trace** pill displayed on every response showing steps executed and exact source citations.

## Automated Guardrail (`scripts/validate-sources.mjs` — Owner: Nureen)
- Must pass `npm run validate:sources` with exit code `0` before any PR merges to `main`.
- Blocks any scenario step, Quick Guide step, or RAG knowledge chunk missing `source`, `sourceRef`, or `reviewedBy`.

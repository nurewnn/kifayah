# Kifayah

> **We help young Malaysian Muslims master Islamic funeral procedures by practising real scenarios and verified steps before loss happens.**

Built for **Conf Muslim '26 Hackathon** (Track 2: Islamic Technology & Gamified Learning) at Sunway University by **Ain, Jiah, Nureen, and Sofea**.

## 3-Tab Architecture
1. **Practise** (`src/components/practise/` — Sofea): Calm interactive preparedness scenarios for Selangor (Natural Home Death, Infectious Disease/COVID-19, Fire/*Rentung*), respectful item-only pickable *mandi & kafan* prep tray, and guided Sunnah *mandi* sequence.
2. **Quick Guide** (`src/components/quick-guide/` — Jiah): 3-tap real-life triage, document packing checklist (`MyKad`, clinic book, `Borang JPN.LM02`), local tick persistence, and 1-tap **Copy for Family WhatsApp**.
3. **Tanya Kifayah** (`src/components/chat/` + `src/app/api/chat/` — Ain): 5-step **Clarifying Agentic Verification RAG** (`classify_context` -> clarifying chips when context is missing -> verified Malaysian retrieval + `.gov.my` allowlist -> grounding refusal gate -> Gemini API primary / Local LLM dev fallback / deterministic Vercel fallback) with live **Agent Trace**.

## Team Git Workflow (Zero Conflicts!)
1. Clone the repo and install dependencies:
   ```bash
   git clone https://github.com/nurewnn/kifayah.git
   cd kifayah
   npm install
   cp .env.example .env.local
   ```
2. Switch to **your assigned branch** (never push straight to `main`):
   - **Sofea:** `git checkout -b feat/practise` *(only edit `src/components/practise/` & `src/data/scenarios.selangor.json`)*
   - **Jiah:** `git checkout -b feat/quick-guide` *(only edit `src/components/quick-guide/` & `src/data/quick-guide.selangor.json`)*
   - **Ain:** `git checkout -b feat/tanya-agent` *(only edit `src/components/chat/`, `src/app/api/chat/` & `src/data/knowledge.json`)*
   - **Nureen:** owns `main`, `.kiro/`, shared layout/tokens, PR merges & Vercel deploy.
3. Run locally & check source integrity before pushing:
   ```bash
   npm run validate:sources
   npm run dev
   ```

## Tech Stack & Kiro Guardrails
- **Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS**, deployed on **Vercel**.
- **Kiro IDE** (`.kiro/steering/product.md`, `.kiro/specs/kifayah/requirements.md`, `.kiro/hooks/validate-sources.kiro.hook`) automatically blocks saving any unsourced scenario step, Quick Guide item, or RAG chunk.
- **Mazhab Syafi'i (Malaysia)** · *Rujuk pegawai agama untuk kes khas.*

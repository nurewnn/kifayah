# Kifayah — Kiro Product & Guardrail Steering

## Product Identity
- **Project:** Kifayah (from *fardhu kifayah*)
- **Tagline:** We help young Malaysian Muslims master Islamic funeral procedures by practising real scenarios and verified steps before loss happens.
- **Track:** Conf Muslim '26 · Track 3 (Bring Your Own Idea (Open Track) — Calm Interactive Preparedness Tool & Action Companion)
- **Target User:** Young Malaysian Muslim adults who want to learn Islamic funeral procedures calmly before a loss happens, plus a quick real-life companion guide if needed.

## Non-Negotiable Religious & Tone Rules (Adab)
1. **Never call Kifayah a "game" in user-facing UI.** Frame it as a calm interactive preparedness tool and action companion.
2. **No lives, no points, no "Game Over" screens, no cheerful arcade sounds, and no cartoon or graphic corpse imagery.**
3. **Pickable prep items only:** For *mandi* and *kafan* learning, show only physical preparation items (*kain kafan*, *daun bidara*, *kapur barus*, *kapas*, gloves, clean water, *debu tayammum*) and clean text step sequences.
4. **Never invent religious rulings (fiqh).** Every scenario step, kit fact, Quick Guide step, and RAG knowledge chunk MUST come from `src/data/*.json` and include non-empty `source`, `sourceRef`, and `reviewedBy` fields.
5. **Every screen must display:** `Mazhab Syafi'i (Malaysia) · Rujuk pegawai agama untuk kes khas.`
6. **Agentic RAG strict refusal:** In `/api/chat`, if context is ambiguous, ask 1–2 calm clarifying questions first; if still outside verified Malaysian sources (`JPN`, `PDRM`, `KKM`, `JAIS`, `Pejabat Mufti Wilayah Persekutuan`), explicitly refuse to guess and direct the user to a qualified *pegawai agama*.

## Design System (Phone-First `375px`)
- Calm daylight editorial palette: `parchment` (`#F6F3EC`), `linen` (`#FFFDF9`), `sage` (`#1E4D3B`), `brass` (`#A6783C`), `terracotta` (`#9E5035`), `ink` (`#1A2421`).
- Minimum body text `16px`, minimum tap targets `44px`, zero horizontal scroll at `320px–375px`, zero login wall.
- Include clean loading, empty, and error states on every interactive path.

## Zero-Collision Team Folder Ownership (IMPORTANT!)
Each teammate works on their own Git branch. **Do NOT edit files outside your assigned lane** unless Nureen explicitly approves:
- **Sofea (`feat/practise`):** `src/components/practise/**` and `src/data/scenarios.selangor.json`
- **Jiah (`feat/quick-guide`):** `src/components/quick-guide/**` and `src/data/quick-guide.selangor.json`
- **Ain (`feat/tanya-agent`):** `src/components/chat/**`, `src/app/api/chat/**`, and `src/data/knowledge.json`
- **Nureen (`main`):** `.kiro/**`, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, `src/types.ts`, `package.json`, `scripts/validate-sources.mjs`, `README.md`

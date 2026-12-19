<div align="center">

<h1>🌿 Kifayah</h1>

<h2>Practise the steps. Know who to call. Guide your family.</h2>

<p><strong><em>An interactive guide to Islamic funeral preparedness in Selangor, Malaysia</em></strong></p>

<p>
  <strong>Conf Muslim ’26 Hackathon</strong><br>
  <em>Track 3 · Bring Your Own Idea (Open Track)</em>
</p>

<p>
  <img src="https://img.shields.io/badge/STATUS-HACKATHON%20PROTOTYPE-55705B?style=for-the-badge" alt="Status: Hackathon prototype">
  <img src="https://img.shields.io/badge/COVERAGE-SELANGOR-8A6938?style=for-the-badge" alt="Coverage: Selangor">
  <img src="https://img.shields.io/badge/BUILT%20WITH-KIRO-6B518F?style=for-the-badge" alt="Built with Kiro">
  <img src="https://img.shields.io/badge/FRAMEWORK-NEXT.JS-263A31?style=for-the-badge" alt="Framework: Next.js">
</p>

<p>
  <a href="https://kifayah-puce.vercel.app/"><img src="https://img.shields.io/badge/LIVE%20DEMO-KIFAYAH%20VERCEL-1E5242?style=for-the-badge" alt="Open Live Demo"></a>
  <a href="#judges-demo"><img src="https://img.shields.io/badge/EXPLORE-JUDGES%20DEMO-55705B?style=for-the-badge" alt="Explore the judges demo"></a>
  <a href="#run-locally"><img src="https://img.shields.io/badge/TRY-RUN%20LOCALLY-8A6938?style=for-the-badge" alt="Run locally"></a>
  <a href="https://github.com/nurewnn/kifayah"><img src="https://img.shields.io/badge/VIEW-SOURCE%20CODE-263A31?style=for-the-badge" alt="View source code"></a>
</p>

<p>
  <a href="#overview">Overview</a> ·
  <a href="#local-context">Local context</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#judges-demo">Judges’ demo</a> ·
  <a href="#run-locally">Run locally</a>
</p>

</div>

---

## Overview

When a loved one dies, families may need to coordinate with several people and agencies while grieving. Who should they call first? Which documents should they bring? What changes if the death involves infection or a fire?

**Kifayah gives young Malaysian Muslims a way to rehearse those decisions before they face them.** They can learn through illustrated scenarios, work through a practical checklist, and ask follow-up questions with visible source references.

| What you need | Where to start |
| --- | --- |
| “I want to learn before it happens.” | **Practise** — Follow a guided lesson, inspect the preparation kit, then try the scenarios. |
| “I need to organise the next steps.” | **Quick Guide** — Choose a situation, work through a checklist, and share it with family. |
| “I have a question about my situation.” | **Tanya Kifayah** — Answer clarifying questions and see which sources support the response. |

## Local context

Islamic funeral arrangements bring together religious duties, family responsibilities, and local administrative procedures. In Malaysia, the people and documents involved can vary by situation. A natural death at home, a death involving an infectious disease, and a death in a fire raise different questions for the family.

The prototype focuses on **Selangor** and uses Malaysian source references, including materials associated with **JPN**, **KKM**, **PDRM**, and religious authorities. Practise is available in **English and Bahasa Melayu**, so learners can work through the same scenarios in their preferred language.

## How it works

### 📖 Practise · Learn first, then try it

The guided module covers **a natural death at home, a death involving COVID-19, and a death in a fire**. Illustrated scenes show key moments in each situation, from making the first phone call to visiting a hospital or organising documents. The registration lesson uses a calendar to make the working-day timeline easier to picture.

Learners can select real kit photographs on the **preparation workbench** and zoom in on items such as the white shroud, clean water, and tayammum dust. After the lesson, they unlock the quiz and receive feedback with source references. The quiz also includes kit selection and a guided washing sequence. **Readiness / Tahap Kesediaan** keeps completed scenarios on the current device.

### 🧾 Quick Guide · Coordinate with family

Pick the relevant situation in Selangor to see a checklist organised into phases. The guide helps families track actions and prepare documents such as **MyKad** and **Borang JPN.LM02**, where applicable to the selected situation.

Checklist progress is saved in the browser. Families can copy or share a formatted WhatsApp message, or use the print layout to save a PDF. The guide also includes a **Nearby Places** feature that can request the device’s location.

### 💬 Tanya Kifayah · Ask a more specific question

Tanya Kifayah uses **retrieval-augmented generation (RAG)** to look up relevant project references before composing a reply.

1. **Identify the context** — Read the question for the situation, location, and language.
2. **Clarify missing details** — Offer follow-up choices when the answer depends on information the user has not supplied.
3. **Retrieve relevant evidence** — Look for matching entries in the curated Malaysian knowledge base.
4. **Check grounding** — Withhold an answer when the available evidence is insufficient.
5. **Respond with sources** — Use Gemini when configured, an optional local model during development, or a direct answer drawn from a retrieved passage.

The **Agent Trace** lets judges inspect the stages behind a response and see which evidence the app used.

## Judges’ demo

| Step | What to try | What to look for |
| --- | --- | --- |
| **1 · Learn** | Open **Practise**, switch to **Bahasa Melayu**, and start the guided module. | The lesson, dialogue, and navigation switch language while keeping your place. |
| **2 · Inspect** | On the preparation workbench, select the white shroud or tayammum dust and zoom in. | The real item photo and its purpose appear together. |
| **3 · Rehearse** | Finish the module, start the quiz, and try an incorrect answer. | The feedback explains the consequence, shows its source, and lets you retry. |
| **4 · Coordinate** | Open **Quick Guide**, select a Selangor situation, and tick an item. | The checklist saves your progress and reflects it in the family sharing view. |
| **5 · Ask** | In **Tanya Kifayah**, ask “What should my family do first?” and supply context if prompted. | The follow-up helps narrow the situation. Open **Agent Trace** to inspect the evidence used. |

## Built with Kiro

We used **Kiro** to turn the hackathon idea into requirements, keep the product constraints visible during development, and check source metadata when structured content changed.

| Repository file | What it does |
| --- | --- |
| [Product steering](.kiro/steering/product.md) | Records the audience, local scope, and design constraints. |
| [Kifayah requirements](.kiro/specs/kifayah/requirements.md) | Defines the three learning and guidance flows. |
| [Source validation hook](.kiro/hooks/validate-sources.kiro.hook) | Runs the source validator when files under `src/data/` are edited in Kiro. |
| [Source validator](scripts/validate-sources.mjs) | Checks required citation and review fields in structured content. |

Source validation checks that required metadata is present. The prototype still needs human review of the underlying references and guidance. Practise displays review flags where specific claims need further checking.

## Run locally

You’ll need **Node.js 20 or later**, **npm**, and **Git**.

```bash
git clone https://github.com/nurewnn/kifayah.git
cd kifayah
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), or the local address printed in your terminal.

**Gemini is optional for the demo.** Practise and Quick Guide use local project data. When Tanya finds supporting evidence, it can use its passage-based fallback without a Gemini key. To enable Gemini, copy [`.env.example`](.env.example) to `.env.local`, set `GEMINI_API_KEY`, and restart the dev server. The example file also documents the optional local model configuration.

```bash
npm run validate:sources
npm run typecheck
npm run build
```

## Technical stack

| Layer | Tools |
| --- | --- |
| Web app | Next.js App Router, React, TypeScript, Tailwind CSS |
| Lessons | Interactive cartoon scenes, real kit photographs, structured JSON |
| On-device progress | Browser `localStorage` for readiness and checklist state |
| Question answering | Next.js API route, curated knowledge base, optional Gemini and local model |
| Development | Kiro steering, requirements, and source validation hook |

## Scope and review

Kifayah is an **educational hackathon prototype**. Its guided scenarios and checklists focus on **Selangor**, and procedures can vary with the circumstances. For an actual case, confirm the steps with the relevant medical, police, registration, or religious authority.

*Mazhab Syafi’i (Malaysia) · Rujuk pegawai agama untuk kes khas.*

## Team

| Team member | Contribution |
| --- | --- |
| **Sofea** | Practise scenarios, bilingual guided module, simulations, kit workbench, and quiz |
| **Jiah** | Quick Guide, checklists, and family sharing |
| **Ain** | Tanya Kifayah, retrieval pipeline, and Agent Trace |
| **Nureen** | App shell, interface direction, Kiro workflow, and integration |

---

<div align="center">
  <strong>Kifayah</strong> · Built for Conf Muslim ’26 at Sunway University 🌿
</div>

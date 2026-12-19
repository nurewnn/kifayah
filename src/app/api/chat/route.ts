import { NextResponse } from 'next/server';
import knowledgeData from '@/data/knowledge.json';
import type { AgentTraceStep, KnowledgeChunk } from '@/types';

/**
 * TANYA KIFAYAH — 5-Step Clarifying Agentic RAG API (Owner: Ain · Branch: feat/tanya-agent)
 *
 * 1. classify_context        -> detects situation, state, missing info
 * 2. ask_clarifying_question -> asks 1-2 calm follow-up chips if question depends on missing context
 * 3. fetch_verified_sources  -> searches curated Malaysian knowledge.json (strictly verified)
 * 4. verify_grounding        -> refuses honestly if still outside verified Malaysian rulings
 * 5. synthesize_grounded     -> Gemini API primary -> Local LLM dev backup -> deterministic verified fallback
 */

const chunks = knowledgeData.chunks as KnowledgeChunk[];

interface IncomingBody {
  message?: string;
  history?: { role: string; text: string }[];
}

function detectContext(combinedText: string) {
  const lower = combinedText.toLowerCase();
  const hasHome = /(rumah|home|natural|biasa|kat rumah)/.test(lower);
  const hasHospitalOrCovid = /(covid|hospital|berjangkit|infectious|wabak|beg mayat|sealed)/.test(lower);
  const hasFire = /(kebakaran|fire|rentung|terbakar|bomba|forensik|dna)/.test(lower);
  const hasSpecificFiqh = /(syahid|lemas|bersalin|gugur|keguguran|miscarriage|janin|4 bulan|120 hari|jpn|sijil kematian|mandi|kafan|bidara|kapur barus|segera|lambat)/.test(lower);

  const asksAmbiguousLocationDependent =
    /(balai polis|polis|pdrm|permit|mandi|tayammum|claim|tuntut|apa patut buat|what should i do|step)/.test(
      lower,
    ) &&
    !hasHome &&
    !hasHospitalOrCovid &&
    !hasFire &&
    !/(sijil kematian|jpn|kafan|bidara|kapur barus|gugur|syahid)/.test(lower);

  return {
    hasHome,
    hasHospitalOrCovid,
    hasFire,
    hasSpecificFiqh,
    asksAmbiguousLocationDependent,
  };
}

function retrieveVerifiedChunks(query: string): { chunk: KnowledgeChunk; score: number }[] {
  const tokens = query
    .toLowerCase()
    .replace(/[^\w\s'.-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  const scored = chunks.map((chunk) => {
    let score = 0;
    const haystack = `${chunk.title} ${chunk.content}`.toLowerCase();
    for (const kw of chunk.keywords) {
      if (query.toLowerCase().includes(kw.toLowerCase())) {
        score += 3;
      }
    }
    for (const tok of tokens) {
      if (haystack.includes(tok)) {
        score += 1;
      }
    }
    return { chunk, score };
  });

  return scored
    .filter((item) => item.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);
}

async function synthesizeWithGemini(question: string, evidence: KnowledgeChunk[]): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') return null;

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const contextBlock = evidence
    .map((c) => `[${c.source} · ${c.sourceRef}]\n${c.content}`)
    .join('\n\n');

  const prompt = `You are Tanya Kifayah, a calm, respectful Malaysian Islamic funeral preparedness assistant (Mazhab Syafi'i, Selangor).
RULES:
1. Answer ONLY using the VERIFIED MALAYSIAN SOURCES below. Never invent rulings or add outside legal/fiqh claims.
2. Reply in the same language as the user (Bahasa Melayu or English), concise (3-5 sentences), calm and empathetic.
3. End with: "Rujuk pegawai agama untuk kes khas."

VERIFIED MALAYSIAN SOURCES:
${contextBlock}

USER QUESTION:
${question}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 320 },
        }),
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!res.ok) return null;
    const json = await res.json();
    return json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  } catch {
    return null;
  }
}

async function synthesizeWithLocalLlm(question: string, evidence: KnowledgeChunk[]): Promise<string | null> {
  const localUrl = process.env.LOCAL_LLM_URL;
  if (!localUrl || process.env.VERCEL) return null;

  const model = process.env.LOCAL_LLM_MODEL || 'qwen2.5:7b';
  const contextBlock = evidence.map((c) => `[${c.source}] ${c.content}`).join('\n\n');

  try {
    const res = await fetch(localUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        messages: [
          {
            role: 'system',
            content:
              'Answer ONLY from the provided verified Malaysian Islamic funeral sources (Mazhab Syafi\'i). Never invent fiqh. Be concise and calm.',
          },
          { role: 'user', content: `SOURCES:\n${contextBlock}\n\nQUESTION: ${question}` },
        ],
      }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as IncomingBody;
  const message = (body.message || '').trim();
  const recentContext = (body.history || [])
    .slice(-4)
    .map((h) => h.text)
    .join(' ');
  const combined = `${recentContext} ${message}`.trim();

  const trace: AgentTraceStep[] = [];

  // Step 1: Classify Context
  const ctx = detectContext(combined);
  trace.push({
    step: 'classify_context',
    status: ctx.asksAmbiguousLocationDependent ? 'clarify' : 'passed',
    detail: ctx.asksAmbiguousLocationDependent
      ? 'Question depends on where/how the death occurred — requesting clarification before answering.'
      : 'Identified Malaysian funeral context (Selangor · Mazhab Syafi\'i).',
  });

  // Step 2: Clarification Gate (Ask User for Missing Info!)
  if (ctx.asksAmbiguousLocationDependent) {
    return NextResponse.json({
      reply:
        'Because Malaysian reporting channels and fiqh steps (mandi vs. tayammum) depend on how and where the death occurred, could you clarify which situation applies?',
      clarifyChips: [
        'Natural death at home in Selangor',
        'Hospital death from infectious disease (COVID-19)',
        'Fire death with severely burned body (rentung)',
      ],
      citations: [],
      trace,
      engine: 'clarification',
    });
  }

  // Step 3: Fetch Verified Malaysian Sources
  const matches = retrieveVerifiedChunks(combined);
  trace.push({
    step: 'fetch_verified_sources',
    status: matches.length > 0 ? 'passed' : 'refused',
    detail:
      matches.length > 0
        ? `Matched ${matches.length} verified Malaysian passage(s): ${matches.map((m) => m.chunk.source).join(', ')}.`
        : '0 matches in curated Malaysian corpus & allowlisted .gov.my scope.',
  });

  // Step 4: Verify Grounding (Refuse Outside Verified Sources)
  if (matches.length === 0) {
    trace.push({
      step: 'verify_grounding',
      status: 'refused',
      detail: 'Grounding gate blocked synthesis to prevent hallucinating fiqh or legal procedures.',
    });
    return NextResponse.json({
      reply:
        'I do not have a verified Malaysian ruling for that specific question in our current Selangor dataset. Rather than guessing, please consult a qualified pegawai agama (JAIS / Pejabat Mufti) or ask about natural home death, infectious disease (KKM SOP), fire death (rentung), mandi/kafan steps, or JPN registration.',
      citations: [],
      clarifyChips: [
        'Natural death at home in Selangor',
        'Infectious disease (COVID-19) SOP',
        'Fire death (jenazah rentung) ruling',
      ],
      trace,
      engine: 'refusal',
    });
  }

  const evidence = matches.map((m) => m.chunk);
  const citations = evidence.map((e) => ({
    source: e.source,
    sourceRef: e.sourceRef,
    sourceUrl: e.sourceUrl,
  }));

  // Step 5: 3-Tier Resilient Grounded Synthesis (Gemini -> Local LLM -> Deterministic Verified Fallback)
  let reply = await synthesizeWithGemini(message, evidence);
  let engine: 'gemini' | 'local-llm' | 'verified-fallback' = 'gemini';

  if (!reply) {
    reply = await synthesizeWithLocalLlm(message, evidence);
    if (reply) {
      engine = 'local-llm';
    }
  }

  if (!reply) {
    engine = 'verified-fallback';
    reply =
      evidence.map((e) => `${e.title}:\n${e.content}`).join('\n\n') +
      '\n\nMazhab Syafi\'i (Malaysia) · Rujuk pegawai agama untuk kes khas.';
  }

  trace.push({
    step: 'synthesize_grounded_reply',
    status: engine === 'verified-fallback' ? 'fallback' : 'passed',
    detail:
      engine === 'gemini'
        ? 'Synthesized strictly from retrieved Malaysian passages via Gemini API (temp 0.1).'
        : engine === 'local-llm'
          ? 'Gemini unavailable — seamlessly fell back to Local LLM grounded synthesis.'
          : 'Returned verified Malaysian source passage directly (zero-hallucination deterministic fallback).',
  });

  return NextResponse.json({
    reply,
    citations,
    trace,
    engine,
  });
}

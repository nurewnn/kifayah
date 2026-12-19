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

/** Local extension of KnowledgeChunk with bullet points and scope metadata (kept out of src/types.ts). */
type ChunkWithMeta = KnowledgeChunk & {
  pointsEn?: string[];
  pointsBm?: string[];
  scopeNoteEn?: string;
  scopeNoteBm?: string;
  notCovered?: string[];
};

const chunks = knowledgeData.chunks as ChunkWithMeta[];
const allowlistedDomains =
  ((knowledgeData as { allowlistedDomains?: string[] }).allowlistedDomains || []).map((d) =>
    d.replace(/^www\./, ''),
  );

const DISCLAIMER_BM = "Mazhab Syafi'i (Malaysia) · Rujuk pegawai agama untuk kes khas.";
const DISCLAIMER_EN = "Mazhab Syafi'i (Malaysia) · Please consult a pegawai agama for special cases.";

/** Hostname of a verified source URL (empty string when unparseable). */
function safeHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

/** Language of the CURRENT message only: 'bm' when 2+ common Malay whole words appear, else 'en'. */
function detectLanguage(message: string): 'bm' | 'en' {
  const malayWords =
    /(kena|boleh|ke|apa|macam|mana|saya|nak|tak|bila|berapa|kenapa|dekat|kat|untuk|dan|yang|ini|itu|ada|meninggal|ayah|mak|isteri|suami|anak|sudah|perlu|kalau|keguguran|gugur)/gi;
  const hits = (message.match(malayWords) || []).length;
  return hits >= 2 ? 'bm' : 'en';
}

interface IncomingBody {
  message?: string;
  history?: { role: string; text: string }[];
  prevCitationIds?: string[];
  prevReply?: string;
  preferredLang?: 'bm' | 'en';
}

function detectContext(combinedText: string) {
  const lower = combinedText.toLowerCase();
  const hasHome = /(rumah|home|natural|biasa|kat rumah)/.test(lower);
  const hasHospitalOrCovid = /(covid|hospital|berjangkit|infectious|wabak|beg mayat|sealed)/.test(lower);
  const hasFire = /(kebakaran|fire|rentung|terbakar|bomba|forensik|dna)/.test(lower);
  const hasSpecificFiqh = /(syahid|lemas|bersalin|gugur|keguguran|miscarriage|janin|4 bulan|120 hari|jpn|sijil kematian|mandi|kafan|bidara|kapur barus|segera|lambat|mengejut|sudden|sdr)/.test(lower);

  // Estate division / faraid is intentionally OUTSIDE the verified funeral-procedure corpus.
  // Only treat it as out-of-scope when the question carries no funeral-procedure terms at all.
  const funeralTerms =
    /(jenazah|kematian|death|mayat|mandi|kafan|tayammum|sijil|jpn|certificate|borang|permit|polis|pdrm|hospital|clinic|covid|fire|rentung|burn|forensic|burial|pengkebumian|solat|kubur)/.test(lower);
  const asksOutOfScopeEstate =
    /(faraid|pusaka|estate|inherit|divide|bahagi harta|wasiat|hibah|harta)/.test(lower) && !funeralTerms;

  const asksAmbiguousLocationDependent =
    /(balai polis|polis|police|pdrm|permit|mandi|tayammum|claim|tuntut|apa patut buat|what should i do|step)/.test(
      lower,
    ) &&
    !hasHome &&
    !hasHospitalOrCovid &&
    !hasFire &&
    !/(sijil kematian|jpn|kafan|bidara|kapur barus|gugur|keguguran|miscarriage|syahid)/.test(lower);

  return {
    hasHome,
    hasHospitalOrCovid,
    hasFire,
    hasSpecificFiqh,
    asksAmbiguousLocationDependent,
    asksOutOfScopeEstate,
  };
}

/**
 * Scope gate: returns true if the message asks about a case explicitly outside
 * the top chunk's verified coverage.
 * Rules:
 * 1. Phrase match against chunk.notCovered list (case-insensitive).
 * 2. Numeric age rule for chunks with notCovered set:
 *    "N bulan/months" N<4, "N minggu/weeks" N<17, "N hari/days" N<120.
 */
function isOutOfScope(message: string, chunk: ChunkWithMeta): boolean {
  if (!chunk.notCovered || chunk.notCovered.length === 0) return false;
  const lower = message.toLowerCase();
  for (const phrase of chunk.notCovered) {
    if (lower.includes(phrase.toLowerCase())) return true;
  }
  const monthMatch = lower.match(/(\d+)\s*(bulan|month)/);
  if (monthMatch && parseInt(monthMatch[1], 10) < 4) return true;
  const weekMatch = lower.match(/(\d+)\s*(minggu|week)/);
  if (weekMatch && parseInt(weekMatch[1], 10) < 17) return true;
  const dayMatch = lower.match(/(\d+)\s*(hari|day)/);
  if (dayMatch && parseInt(dayMatch[1], 10) < 120) return true;
  return false;
}

function retrieveVerifiedChunks(query: string): { chunk: ChunkWithMeta; score: number }[] {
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
    .filter((item) => allowlistedDomains.includes(safeHost(item.chunk.sourceUrl)))
    .filter((item) => item.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);
}

/**
 * Follow-up questions keyed by chunk ID.
 * Each entry lists questions about RELATED chunks that the user likely hasn't asked yet.
 * Strictly within the verified corpus — no suggestions for topics without a chunk.
 */
const FOLLOW_UPS: Record<string, { en: string[]; bm: string[] }> = {
  'home-death-pdrm': {
    en: [
      'What is Borang JPN.LM02 and how do I get the official death certificate?',
      'What if the death at home was sudden with no medical history (SDR)?',
      'Who performs the mandi jenazah and what items are needed?',
    ],
    bm: [
      'Apa itu Borang JPN.LM02 dan bagaimana nak dapatkan sijil kematian rasmi?',
      'Bagaimana kalau kematian di rumah berlaku secara mengejut tanpa sejarah perubatan (SDR)?',
      'Siapa yang mandikan jenazah dan apa barang yang diperlukan?',
    ],
  },
  'sdr-sudden-death-report': {
    en: [
      'After forensic clearance, how do I get the burial permit (Borang JPN.LM02)?',
      'What documents do I need to report a death at Balai Polis?',
      'Can family members assist with the mandi jenazah?',
    ],
    bm: [
      'Selepas kebenaran forensik, macam mana nak dapatkan permit mengubur (Borang JPN.LM02)?',
      'Dokumen apa yang diperlukan untuk lapor kematian di Balai Polis?',
      'Boleh ke ahli keluarga bantu mandikan jenazah?',
    ],
  },
  'jpn-death-cert': {
    en: [
      'What is the difference between Borang JPN.LM02 and the Sijil Kematian?',
      'What documents do I need at the Balai Polis to start the process?',
      'Is there a fee if I register the death after 7 working days?',
    ],
    bm: [
      'Apa beza Borang JPN.LM02 dengan Sijil Kematian rasmi?',
      'Dokumen apa yang perlu dibawa ke Balai Polis untuk mulakan proses?',
      'Ada caj kalau daftar kematian selepas 7 hari bekerja?',
    ],
  },
  'mandi-kafan-home': {
    en: [
      'What is the full mandi jenazah sequence (steps in order)?',
      'Is tayammum allowed if the body cannot be washed with water?',
      'What are the kafan requirements for men versus women?',
    ],
    bm: [
      'Apa susunan lengkap mandi jenazah (langkah mengikut tertib)?',
      'Boleh ke buat tayammum kalau jenazah tidak boleh dimandikan dengan air?',
      'Apa syarat kafan untuk lelaki berbanding perempuan?',
    ],
  },
  'covid-infectious-sop': {
    en: [
      'Who performs tayammum on the sealed body bag and how?',
      'Can family members attend the solat jenazah for a COVID case?',
      'What documents does the hospital provide instead of a police report?',
    ],
    bm: [
      'Siapa yang lakukan tayammum ke atas beg mayat yang terkedap dan bagaimana?',
      'Boleh ke ahli keluarga hadir solat jenazah untuk kes COVID?',
      'Dokumen apa yang hospital keluarkan sebagai ganti laporan polis?',
    ],
  },
  'fire-rentung-forensic': {
    en: [
      'How long does the forensic DNA matching process usually take?',
      'What fiqh ruling applies when even tayammum is not possible?',
      'Is a fire death victim considered syahid akhirat in Islam?',
    ],
    bm: [
      'Berapa lama biasanya proses padanan DNA forensik mengambil masa?',
      'Apa hukum fiqh kalau tayammum pun tidak mungkin dilakukan?',
      'Adakah mangsa kebakaran dianggap syahid akhirat dalam Islam?',
    ],
  },
  'syahid-akhirat': {
    en: [
      'Does a COVID death victim still need mandi jenazah?',
      'Are the mandi and kafan steps different for a syahid akhirat?',
      'What about a death from drowning — is tayammum used?',
    ],
    bm: [
      'Adakah mangsa kematian COVID masih perlu dimandikan?',
      'Adakah langkah mandi dan kafan berbeza untuk syahid akhirat?',
      'Bagaimana pula kematian akibat lemas — adakah tayammum digunakan?',
    ],
  },
  'miscarriage-4-months': {
    en: [
      'What if the miscarriage happened before 4 months (before the soul is breathed in)?',
      'Is solat jenazah compulsory if the baby showed no sign of life?',
      'Who performs the mandi for a miscarried baby at 4 months?',
    ],
    bm: [
      'Bagaimana kalau keguguran berlaku sebelum 4 bulan (sebelum roh ditiupkan)?',
      'Adakah solat jenazah wajib kalau bayi tidak menunjukkan tanda hidup?',
      'Siapa yang mandikan bayi yang gugur pada usia 4 bulan?',
    ],
  },
  'hasten-burial': {
    en: [
      'What documents must be ready before burial can proceed?',
      'What if a waris who lives far away has not arrived yet — must we wait?',
      'What are the steps immediately after death is confirmed at home?',
    ],
    bm: [
      'Dokumen apa yang perlu disediakan sebelum pengebumian boleh diteruskan?',
      'Bagaimana kalau waris yang jauh belum sampai lagi — perlu tunggu ke?',
      'Apa langkah terus selepas kematian disahkan di rumah?',
    ],
  },
};

/** Return 2 follow-up questions most relevant to the asked question and matched chunks,
 *  excluding anything the user has already asked in this conversation. */
function suggestFollowUps(
  matchedIds: string[],
  askedQuestion: string,
  lang: 'bm' | 'en',
  previousUserMessages: string[] = [],
): string[] {
  const asked = askedQuestion.toLowerCase();
  // Normalise all previously asked messages for comparison.
  const alreadyAsked = previousUserMessages.map(q => q.toLowerCase().trim());

  const candidates: { q: string; score: number }[] = [];

  for (const id of matchedIds) {
    const pool = FOLLOW_UPS[id]?.[lang] ?? [];
    for (const q of pool) {
      const qLower = q.toLowerCase().trim();

      // Skip if too similar to the current question.
      if (asked.includes(qLower.slice(0, 24))) continue;

      // Skip if the user has already asked this (or something very close to it).
      if (alreadyAsked.some(prev => prev.includes(qLower.slice(0, 24)) || qLower.includes(prev.slice(0, 24)))) continue;

      // Score by shared words with the current question.
      const words = qLower.replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 3);
      const score = words.filter(w => asked.includes(w)).length;
      candidates.push({ q, score });
    }
  }

  const seen = new Set<string>();
  return candidates
    .sort((a, b) => b.score - a.score)
    .filter(({ q }) => {
      if (seen.has(q)) return false;
      seen.add(q);
      return true;
    })
    .slice(0, 2)
    .map(({ q }) => q);
}

/** Split a passage into sentences as a last-resort bullet source. */
function sentencesOf(content: string): string[] {
  return content
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Deterministic zero-hallucination reply: pick the top chunk's points most relevant to the question. */
function buildFallbackReply(topChunk: ChunkWithMeta, lang: 'bm' | 'en', question: string): string {
  const allPoints =
    (lang === 'bm' ? topChunk.pointsBm : topChunk.pointsEn)?.filter((p) => p && p.trim()) ||
    sentencesOf(topChunk.content);

  // Score each point by how many question words (>3 chars) it contains.
  const qWords = question.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 3);
  const scored = allPoints.map(p => {
    const pl = p.toLowerCase();
    const score = qWords.filter(w => pl.includes(w)).length;
    return { p, score };
  });

  // Take the 2–3 most relevant points; fall back to all if nothing scores.
  const topPoints = scored.sort((a, b) => b.score - a.score).slice(0, 3).map(s => s.p);
  const points = topPoints.length > 0 && topPoints.some(s => scored.find(x => x.p === s)!.score > 0)
    ? topPoints
    : allPoints;

  const disclaimer = lang === 'bm' ? DISCLAIMER_BM : DISCLAIMER_EN;
  return `${points.map((p) => `• ${p.trim()}`).join('\n')}\n${disclaimer}`;
}

/** Guarantee exactly one closing disclaimer line, stripping any COVERAGE: line the model may have left. */
function ensureDisclaimer(reply: string, lang: 'bm' | 'en'): string {
  const disclaimer = lang === 'bm' ? DISCLAIMER_BM : DISCLAIMER_EN;
  const stripped = reply
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && line !== disclaimer)
    .filter((line) => !/^COVERAGE:\s*(FULL|PARTIAL|NONE)/i.test(line))
    .join('\n');
  return `${stripped}\n${disclaimer}`;
}

async function synthesizeWithGemini(
  question: string,
  evidence: ChunkWithMeta[],
  lang: 'bm' | 'en',
): Promise<{ text: string; coverage: 'FULL' | 'PARTIAL' | 'NONE' } | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') return null;

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const contextBlock = evidence
    .map((c) => `[${c.source} · ${c.sourceRef}]\n${c.content}`)
    .join('\n\n');

  const prompt = `You are Tanya Kifayah, a calm, respectful Malaysian Islamic funeral preparedness assistant (Mazhab Syafi'i, Selangor).
RULES:
1. Answer ONLY using the VERIFIED MALAYSIAN SOURCES below. Never invent rulings or add outside legal/fiqh claims.
2. ${lang === 'bm' ? 'Reply in Bahasa Melayu.' : 'Reply in English.'}
3. The FIRST bullet must directly answer the user's specific question. Do not just summarise the source.
4. If the source has conditions (gestational age, signs of life, burn severity), structure the answer as "Bergantung kepada <condition>:" (BM) or "It depends on <condition>:" (EN), followed by one bullet per condition starting "Jika ... :" (BM) or "If ... :" (EN).
5. Reply ONLY as 3 to 5 bullet points. Every bullet starts with "• ". Each bullet max ~20 words. No intro paragraph, no headings, do not repeat the question.
6. Keep official terms exactly: Borang JPN.LM02, MyKad, Balai Polis, tayammum, kapur barus.
7. If a condition the user is asking about is NOT in the sources, add one bullet: "• Kes ini tiada dalam sumber rasmi kami — sila rujuk pegawai agama." (BM) or "• This case is not in our verified sources — please consult a pegawai agama." (EN). Never fill the gap.
8. First line of your reply MUST be one of: "COVERAGE: FULL", "COVERAGE: PARTIAL", or "COVERAGE: NONE". Use NONE if sources do not address this at all. This line will be stripped before showing to the user.
9. End with exactly: "${lang === 'bm' ? DISCLAIMER_BM : DISCLAIMER_EN}"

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
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 600,
            thinkingConfig: { thinkingBudget: 0 },
          },
        }),
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!res.ok) {
      console.error(`[tanya] Gemini HTTP ${res.status} — falling back (model: ${model}).`);
      return null;
    }
    const json = await res.json();
    const candidate = json?.candidates?.[0];
    const raw = candidate?.content?.parts?.[0]?.text?.trim() || null;
    if (!raw) {
      console.error(
        `[tanya] Gemini returned null text (HTTP ${res.status}, finishReason: ${candidate?.finishReason ?? 'unknown'}, blockReason: ${json?.promptFeedback?.blockReason ?? 'none'}) — falling back.`,
      );
      return null;
    }
    const coverageMatch = raw.match(/^COVERAGE:\s*(FULL|PARTIAL|NONE)/im);
    const coverage = (coverageMatch?.[1]?.toUpperCase() ?? 'FULL') as 'FULL' | 'PARTIAL' | 'NONE';
    const text = raw.replace(/^COVERAGE:\s*(FULL|PARTIAL|NONE)\s*\n?/im, '').trim();
    return { text, coverage };
  } catch (err) {
    console.error('[tanya] Gemini request failed — falling back:', err);
    return null;
  }
}

async function synthesizeWithLocalLlm(
  question: string,
  evidence: ChunkWithMeta[],
  lang: 'bm' | 'en',
): Promise<string | null> {
  const localUrl = process.env.LOCAL_LLM_URL;
  if (!localUrl || process.env.VERCEL) return null;

  const model = process.env.LOCAL_LLM_MODEL || 'qwen2.5:7b';
  const contextBlock = evidence.map((c) => `[${c.source}] ${c.content}`).join('\n\n');
  const disclaimer = lang === 'bm' ? DISCLAIMER_BM : DISCLAIMER_EN;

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
            content: `Answer ONLY from the provided verified Malaysian Islamic funeral sources (Mazhab Syafi'i). Never invent fiqh. ${lang === 'bm' ? 'Reply in Bahasa Melayu' : 'Reply in English'}, ONLY as 3-5 short bullet lines each starting with "• ". The first bullet must directly answer the question. If the source has conditions, structure as "Bergantung kepada / It depends on:" then one bullet per condition. End with exactly this final line: "${disclaimer}"`,
          },
          { role: 'user', content: `SOURCES:\n${contextBlock}\n\nQUESTION: ${question}` },
        ],
      }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      console.error(`[tanya] Local LLM HTTP ${res.status} — falling back.`);
      return null;
    }
    const json = await res.json();
    return json?.choices?.[0]?.message?.content?.trim() || null;
  } catch (err) {
    console.error('[tanya] Local LLM request failed — falling back:', err);
    return null;
  }
}

/** Build the out-of-scope refusal for a chunk whose scope the question falls outside. */
function buildScopeRefusal(chunk: ChunkWithMeta, lang: 'bm' | 'en'): string {
  const scopeNote = lang === 'bm' ? (chunk.scopeNoteBm ?? '') : (chunk.scopeNoteEn ?? '');
  const consultLine = lang === 'bm'
    ? 'Untuk kes ini kami tidak mahu meneka. Sila rujuk pegawai agama atau Pejabat Mufti negeri anda.'
    : "We won't guess for this case. Please consult a pegawai agama or your state Mufti office.";
  const disclaimer = lang === 'bm' ? DISCLAIMER_BM : DISCLAIMER_EN;
  const lines = scopeNote ? [`• ${scopeNote}`, `• ${consultLine}`] : [`• ${consultLine}`];
  return `${lines.join('\n')}\n${disclaimer}`;
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as IncomingBody;
  const message = (body.message || '').trim();
  const recentContext = (body.history || [])
    .slice(-4)
    .map((h) => h.text)
    .join(' ');
  const combined = `${recentContext} ${message}`.trim();

  // Respect the user's selected EN/MAL toggle when provided; otherwise detect from message.
  const lang: 'bm' | 'en' =
    body.preferredLang === 'bm' || body.preferredLang === 'en'
      ? body.preferredLang
      : detectLanguage(message);

  const trace: AgentTraceStep[] = [];

  // Step 1: Classify Context (situation, state, language, missing facts)
  const ctx = detectContext(combined);
  trace.push({
    step: 'classify_context',
    status: ctx.asksAmbiguousLocationDependent || ctx.asksOutOfScopeEstate ? 'clarify' : 'passed',
    detail: `Situation/state classified for Selangor (Mazhab Syafi'i · language: ${lang === 'bm' ? 'BM' : 'EN'}).`,
  });

  const chips =
    lang === 'bm'
      ? [
          'Ayah meninggal kat rumah — kematian biasa (Selangor)',
          'Mak meninggal di hospital — penyakit berjangkit (COVID-19)',
          'Anak meninggal akibat kebakaran (jenazah rentung)',
        ]
      : [
          'Natural death at home in Selangor',
          'Hospital death from infectious disease (COVID-19)',
          'Fire death with severely burned body (rentung)',
        ];

  // Step 2: Clarification Gate (Ask User for Missing Info!)
  if (ctx.asksAmbiguousLocationDependent) {
    const reply =
      lang === 'bm'
        ? 'Saluran laporan dan hukum fiqh (mandi atau tayammum) bergantung pada cara dan tempat kematian berlaku. Boleh jelaskan dahulu situasi yang berlaku?'
        : 'Because Malaysian reporting channels and fiqh steps (mandi vs. tayammum) depend on how and where the death occurred, could you clarify which situation applies?';
    trace.push({
      step: 'ask_clarifying_question',
      status: 'clarify',
      detail:
        'Answer depends on where/how the death occurred — asked a calm clarifying question with 1-tap reply chips.',
    });
    return NextResponse.json({
      reply: ensureDisclaimer(reply, lang),
      clarifyChips: chips,
      citations: [],
      trace,
      engine: 'clarification',
      lang,
    });
  }

  // Step 2b: Out-of-Scope Topic Gate (e.g. faraid/pusaka division — verified corpus covers funeral procedure only)
  if (ctx.asksOutOfScopeEstate) {
    const reply =
      lang === 'bm'
        ? 'Soalan pembahagian pusaka (faraid) berada di luar set data prosedur jenazah kami yang telah disahkan, jadi saya tidak akan meneka. Sila rujuk pegawai agama atau pegawai faraid yang berkelayakan. Saya boleh bantu dengan prosedur jenazah Selangor: laporan polis, mandi/kafan, tayammum, atau pendaftaran JPN.'
        : 'Estate division (faraid/pusaka) is outside our verified funeral-procedure dataset, so I will not guess. Please consult a qualified pegawai agama or faraid officer. I can help with verified Selangor funeral procedures: police reporting, mandi/kafan, tayammum, or JPN registration.';
    trace.push({
      step: 'verify_grounding',
      status: 'refused',
      detail:
        'Estate division (faraid/pusaka) lies outside the verified funeral-procedure corpus — grounding gate refused to guess.',
    });
    return NextResponse.json({
      reply: ensureDisclaimer(reply, lang),
      citations: [],
      clarifyChips: chips,
      trace,
      engine: 'refusal',
      lang,
    });
  }

  // Step 3: Fetch Verified Malaysian Sources
  // Retrieve against the CURRENT message only — using `combined` bleeds previous
  // question keywords into scoring, causing the same chunk (and same answer) to win
  // for follow-up questions on a different topic.
  const matches = retrieveVerifiedChunks(message);

  trace.push({
    step: 'fetch_verified_sources',
    status: matches.length > 0 ? 'passed' : 'refused',
    detail:
      matches.length > 0
        ? `Matched ${matches.length} verified Malaysian passage(s) from knowledge.json — allowlisted .gov.my hosts: ${matches
            .map((m) => safeHost(m.chunk.sourceUrl))
            .join(', ')}.`
        : '0 matches in curated Malaysian corpus & allowlisted .gov.my scope.',
  });

  // Step 4: Verify Grounding (Refuse Outside Verified Sources)
  if (matches.length === 0) {
    const reply =
      lang === 'bm'
        ? 'Saya tiada rujukan Malaysia yang disahkan untuk soalan khusus itu dalam set data Selangor kami. Sebagai mengelakkan tekaan, sila rujuk pegawai agama yang berkelayakan (JAIS / Pejabat Mufti), atau tanya tentang kematian di rumah, SOP penyakit berjangkit (KKM), jenazah rentung, langkah mandi/kafan, atau pendaftaran JPN.'
        : 'I do not have a verified Malaysian ruling for that specific question in our current Selangor dataset. Rather than guessing, please consult a qualified pegawai agama (JAIS / Pejabat Mufti) or ask about natural home death, infectious disease (KKM SOP), fire death (rentung), mandi/kafan steps, or JPN registration.';
    trace.push({
      step: 'verify_grounding',
      status: 'refused',
      detail: 'Grounding gate blocked synthesis to prevent hallucinating fiqh or legal procedures.',
    });
    return NextResponse.json({
      reply: ensureDisclaimer(reply, lang),
      citations: [],
      clarifyChips: chips,
      trace,
      engine: 'refusal',
      lang,
    });
  }

  const evidence = matches.map((m) => m.chunk);

  // Step 4b: Scope Gate — check if question is about a case outside the top chunk's coverage.
  const topChunk = evidence[0];
  trace.push({
    step: 'verify_grounding',
    status: 'passed',
    detail: `${matches.length} verified passage(s) satisfy the grounding gate (${evidence
      .map((e) => e.source)
      .join('; ')}).`,
  });
  if (isOutOfScope(message, topChunk)) {
    const scopeChips = lang === 'bm'
      ? ['Keguguran 4 bulan ke atas', ...chips.slice(0, 2)]
      : ['Miscarriage at 4 months or later', ...chips.slice(0, 2)];
    trace.push({
      step: 'verify_grounding',
      status: 'refused',
      detail: 'Question falls outside the matched passage’s verified coverage — refused rather than guessing.',
    });
    return NextResponse.json({
      reply: buildScopeRefusal(topChunk, lang),
      citations: [],
      clarifyChips: scopeChips,
      trace,
      engine: 'refusal',
      lang,
    });
  }

  // Step 5: 3-Tier Resilient Grounded Synthesis (Gemini -> Local LLM -> Deterministic Verified Fallback)
  const geminiResult = await synthesizeWithGemini(message, evidence, lang);
  let reply: string | null = null;
  let engine: 'gemini' | 'local-llm' | 'verified-fallback' = 'gemini';

  if (geminiResult) {
    if (geminiResult.coverage === 'NONE') {
      // Gemini says sources don't cover this — treat as scope refusal.
      trace.push({
        step: 'verify_grounding',
        status: 'refused',
        detail: 'Gemini coverage check reported NONE — reply refused instead of synthesized.',
      });
      return NextResponse.json({
        reply: buildScopeRefusal(topChunk, lang),
        citations: [],
        clarifyChips: chips,
        trace,
        engine: 'refusal',
        lang,
      });
    }
    reply = geminiResult.text;
  }

  if (!reply) {
    reply = await synthesizeWithLocalLlm(message, evidence, lang);
    if (reply) engine = 'local-llm';
  }

  if (!reply) {
    engine = 'verified-fallback';
    reply = buildFallbackReply(evidence[0], lang, message);
  } else {
    reply = ensureDisclaimer(reply, lang);
  }

  // Citations follow what the answer is actually grounded on.
  const citedEvidence = engine === 'verified-fallback' ? evidence.slice(0, 1) : evidence;
  const citations = citedEvidence.map((e) => ({
    source: e.source,
    sourceRef: e.sourceRef,
    sourceUrl: e.sourceUrl,
  }));

  // Step 5b: Duplicate-answer guard — if the new reply is identical (or near-identical)
  // to the previous assistant reply on the same citation, replace with an honest notice.
  const prevReply = (body.prevReply || '').trim();
  const prevCitationIds = body.prevCitationIds || [];
  const newCitationIds = citedEvidence.map(e => e.id);
  const sameCitations = newCitationIds.length > 0 &&
    newCitationIds.every(id => prevCitationIds.includes(id)) &&
    prevCitationIds.every(id => newCitationIds.includes(id));

  if (prevReply && sameCitations) {
    // Strip disclaimers before comparing to avoid disclaimer-wording differences masking duplicates.
    const normalize = (s: string) => s
      .split('\n')
      .filter(l => !/^Mazhab Syafi'i/.test(l.trim()))
      .join('\n')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
    if (normalize(reply) === normalize(prevReply)) {
      const duplicateNotice = lang === 'bm'
        ? `• Maklumat yang disahkan untuk soalan ini sama seperti jawapan di atas.\n• Untuk penerangan lanjut, sila rujuk pegawai agama atau Pejabat Mufti negeri anda.\n${DISCLAIMER_BM}`
        : `• The verified information for this question is the same as the answer above.\n• For further guidance, please consult a pegawai agama or your state Mufti office.\n${DISCLAIMER_EN}`;
      return NextResponse.json({ reply: duplicateNotice, citations, trace, engine, lang });
    }
  }

  trace.push({
    step: 'synthesize_grounded_reply',
    status: engine === 'verified-fallback' ? 'fallback' : 'passed',
    detail:
      engine === 'gemini'
        ? 'Synthesized strictly from retrieved Malaysian passages via Gemini API (temperature 0.1).'
        : engine === 'local-llm'
          ? 'Gemini unavailable — fell back to Local LLM grounded synthesis.'
          : 'Returned verified Malaysian passage points directly (zero-hallucination deterministic fallback).',
  });

  const suggestions = suggestFollowUps(
    citedEvidence.map((e) => e.id),
    message,
    lang,
    (body.history || []).filter(h => h.role === 'user').map(h => h.text),
  );

  return NextResponse.json({ reply, citations, suggestions, trace, engine, lang });
}

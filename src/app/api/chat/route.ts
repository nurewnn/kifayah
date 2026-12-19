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
  /** Chunk is only eligible when the question (or the user's recent messages) mentions one of these. */
  requiresAny?: string[];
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
    /\b(kena|boleh|ke|apa|apakah|adakah|bagaimana|siapa|macam|mana|saya|nak|tak|tidak|bila|berapa|kenapa|dekat|kat|untuk|dan|yang|ini|itu|ada|meninggal|ayah|mak|ibu|isteri|suami|anak|sudah|perlu|kalau|jika|keguguran|gugur|dengan|selepas|sebelum|kematian)\b/gi;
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

  // Only ask "where/how did the death happen?" when the answer truly changes by situation:
  // reporting / permits / "what do I do" questions, or tayammum asked with no situation at all.
  // Plain mandi/kafan questions go straight to the normal-mandi passage (which states its own condition).
  const asksAmbiguousLocationDependent =
    /(balai polis|\bpolis\b|police|pdrm|permit|lapor|report|claim|tuntut|apa patut buat|apa perlu buat|apa nak buat|what should i do|what do i do|first step|langkah pertama|tayammum)/.test(
      lower,
    ) &&
    !hasHome &&
    !hasHospitalOrCovid &&
    !hasFire &&
    !/(sijil kematian|jpn|kafan|bidara|kapur barus|gugur|keguguran|miscarriage|janin|bayi|baby|kandungan|syahid|lemas|drown|mengejut|sudden|sdr|tiba-tiba)/.test(lower);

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

/** Words that carry no topic meaning (BM + EN) — never used for matching. */
const STOPWORDS = new Set(
  `apa apakah adakah ada ke kah ini itu yang dan atau untuk dengan di dari pada kepada dalam saya kami kita awak anda dia
  boleh kena perlu nak mahu tak tidak bukan sudah telah akan masih juga lagi je pun bila mana macam bagaimana kenapa siapa
  berapa kalau jika selepas sebelum semasa sahaja ia nya tu ni the a an of to in on at for and or is are was were be been
  do does did can could should would will i my me we our you your he she his her it its they them their what which who
  whom how when where why if then than this that these those with from by about as not no yes there have has had any
  after before during please tell know need want just also`.split(/\s+/).filter(Boolean),
);

/** Very common words that appear in many passages — matched with low weight only. */
const GENERIC_TERMS = new Set([
  'kematian', 'death', 'jenazah', 'selangor', 'keluarga', 'family', 'waris', 'dokumen', 'hospital',
  'solat jenazah', 'days', 'open', 'buka', 'jangan', 'usik', 'kain', 'barang', 'kit', 'beg', 'bag',
]);

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Whole-word / whole-phrase test (so "ke" never matches inside "kematian"). */
function hasTerm(text: string, term: string): boolean {
  const t = term.toLowerCase().trim();
  if (!t) return false;
  return new RegExp(`(^|[^a-z0-9])${escapeRegex(t)}($|[^a-z0-9])`, 'i').test(text);
}

/** Lowercase, split into words, drop stopwords and very short words. */
function contentWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s.-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^[.-]+|[.-]+$/g, ''))
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
}

function retrieveVerifiedChunks(
  query: string,
  userContext = '',
): { chunk: ChunkWithMeta; score: number; keywordHits: number }[] {
  const q = query.toLowerCase();
  const gateText = `${userContext} ${query}`.toLowerCase();
  const tokens = Array.from(new Set(contentWords(query)));

  const qStems = new Set(contentWords(query).map(stem));
  const scored = chunks.map((chunk) => {
    // Situation-specific passages (COVID, fire, SDR, miscarriage) only qualify when that situation is mentioned.
    if (chunk.requiresAny && chunk.requiresAny.length > 0 && !chunk.requiresAny.some((t) => hasTerm(gateText, t))) {
      return { chunk, score: 0, keywordHits: 0 };
    }
    let score = 0;
    let keywordHits = 0;
    // The question itself names this passage's situation (e.g. "COVID" + "mandi") → prefer it over the general passage.
    if (chunk.requiresAny && chunk.requiresAny.some((t) => hasTerm(q, t))) score += 2;
    for (const kw of chunk.keywords) {
      // Phrase match, or same root word ("dimandikan" ~ "mandi", "registration" ~ "register").
      if (hasTerm(q, kw) || (!kw.includes(' ') && kw.length >= 4 && qStems.has(stem(kw)))) {
        const generic = GENERIC_TERMS.has(kw.toLowerCase());
        score += generic ? 1 : 3;
        if (!generic) keywordHits += 1;
      }
    }
    const haystackStems = new Set(contentWords(`${chunk.title} ${chunk.content}`).map(stem));
    for (const tok of tokens) {
      if (haystackStems.has(stem(tok))) score += 1;
    }
    return { chunk, score, keywordHits };
  });

  return scored
    .filter((item) => allowlistedDomains.includes(safeHost(item.chunk.sourceUrl)))
    // Must hit at least one specific keyword, or several real topic words — otherwise refuse.
    .filter((item) => item.score >= 3 && (item.keywordHits >= 1 || item.score >= 4))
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
      'Who can do the mandi jenazah and what items are needed?',
    ],
    bm: [
      'Apa itu Borang JPN.LM02 dan bagaimana nak dapatkan sijil kematian rasmi?',
      'Bagaimana kalau kematian di rumah berlaku secara mengejut tanpa sejarah perubatan (SDR)?',
      'Siapa boleh mandikan jenazah dan apa barang yang diperlukan?',
    ],
  },
  'sdr-sudden-death-report': {
    en: [
      'After forensic clearance, how do I get the burial permit (Borang JPN.LM02)?',
      'What must we avoid doing at the scene of a sudden death?',
      'Can family members assist with the mandi jenazah?',
    ],
    bm: [
      'Selepas kebenaran forensik, macam mana nak dapatkan permit mengubur (Borang JPN.LM02)?',
      'Apa yang tidak boleh dilakukan di tempat kematian mengejut?',
      'Boleh ke ahli keluarga bantu mandikan jenazah?',
    ],
  },
  'jpn-death-cert': {
    en: [
      'What is the difference between Borang JPN.LM02 and the Sijil Kematian?',
      'What documents do I bring to JPN to get the Sijil Kematian?',
      'Is registering the death free if done within 7 working days?',
    ],
    bm: [
      'Apa beza Borang JPN.LM02 dengan Sijil Kematian rasmi?',
      'Dokumen apa perlu dibawa ke JPN untuk dapatkan Sijil Kematian?',
      'Adakah pendaftaran kematian percuma jika dibuat dalam 7 hari bekerja?',
    ],
  },
  'mandi-kafan-home': {
    en: [
      'What is the full mandi jenazah sequence (steps in order)?',
      'Can family members help with the mandi jenazah?',
      'What are the kafan requirements for men versus women?',
    ],
    bm: [
      'Apa susunan lengkap mandi jenazah (langkah mengikut tertib)?',
      'Boleh ke ahli keluarga bantu mandikan jenazah?',
      'Apa syarat kafan untuk lelaki berbanding perempuan?',
    ],
  },
  'covid-infectious-sop': {
    en: [
      'Who performs tayammum on the sealed body bag and how?',
      'How is solat jenazah done for a COVID case?',
      'Do I need a police report for a COVID death in hospital?',
    ],
    bm: [
      'Siapa yang lakukan tayammum ke atas beg mayat yang terkedap dan bagaimana?',
      'Bagaimana solat jenazah dilakukan untuk kes COVID?',
      'Perlu ke laporan polis untuk kematian COVID di hospital?',
    ],
  },
  'fire-rentung-forensic': {
    en: [
      'Why does a rentung body need forensic DNA matching before release?',
      'For a rentung body, what if even tayammum is not possible?',
      'Is a fire death victim considered syahid akhirat in Islam?',
    ],
    bm: [
      'Kenapa jenazah rentung perlu padanan DNA forensik sebelum diserahkan?',
      'Untuk jenazah rentung, bagaimana jika tayammum pun tidak dapat dilakukan?',
      'Adakah mangsa kebakaran dianggap syahid akhirat dalam Islam?',
    ],
  },
  'syahid-akhirat': {
    en: [
      'Does a COVID death victim still need mandi jenazah?',
      'Are the mandi and kafan steps different for a syahid akhirat?',
      'Does a drowning victim still get mandi and kafan?',
    ],
    bm: [
      'Adakah mangsa kematian COVID masih perlu dimandikan?',
      'Adakah langkah mandi dan kafan berbeza untuk syahid akhirat?',
      'Adakah mangsa lemas masih dimandikan dan dikafankan?',
    ],
  },
  'miscarriage-4-months': {
    en: [
      'What if the miscarriage happened before 4 months (before the soul is breathed in)?',
      'Is solat jenazah compulsory if the baby showed no sign of life?',
      'What if a miscarried baby at 4 months showed signs of life?',
    ],
    bm: [
      'Bagaimana kalau keguguran berlaku sebelum 4 bulan (sebelum roh ditiupkan)?',
      'Adakah solat jenazah wajib kalau bayi tidak menunjukkan tanda hidup?',
      'Bagaimana jika bayi yang gugur pada usia 4 bulan menunjukkan tanda hidup?',
    ],
  },
  'hasten-burial': {
    en: [
      'What documents must be ready before burial can proceed?',
      'Why should the burial be hastened?',
      'What are the steps immediately after death is confirmed at home?',
    ],
    bm: [
      'Dokumen apa yang perlu disediakan sebelum pengebumian boleh diteruskan?',
      'Kenapa pengebumian perlu disegerakan?',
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

/** Light BM/EN word normaliser so "dimandikan", "mandikan" and "mandi" (or "washed"/"wash") compare equal. */
function stem(word: string): string {
  let w = word.toLowerCase();
  if (w.length > 5) w = w.replace(/^(memper|meng|mem|men|me|di|ber|ter|pe)/, '');
  if (w.length > 5) w = w.replace(/(kannya|kan|nya|an|i)$/, '');
  if (w.length > 4) w = w.replace(/(ing|ed|es|s)$/, '');
  return w;
}

/** Small synonym groups so a BM question can match an EN point and vice versa. */
const SYNONYMS: string[][] = [
  ['mandi', 'wash', 'water', 'basuh', 'air'],
  ['cium', 'kiss'],
  ['buka', 'open'],
  ['dokumen', 'document', 'bawa', 'bring', 'mykad'],
  ['daftar', 'register', 'registration', 'pendaftaran'],
  ['percuma', 'free', 'fee', 'caj', 'bayaran', 'yuran'],
  ['kafan', 'shroud', 'lapis', 'layer'],
  ['perempuan', 'women', 'woman', 'female', 'wanita'],
  ['lelaki', 'men', 'man', 'male'],
  ['solat', 'pray', 'prayer', 'sembahyang'],
  ['keluarga', 'family', 'waris', 'relative', 'saudara', 'ibu', 'ayah', 'mak', 'bapa', 'anak', 'suami', 'isteri', 'mother', 'father', 'spouse', 'ahli'],
  ['tunggu', 'wait', 'delay', 'lambat', 'lewat'],
  ['segera', 'hasten', 'cepat', 'quick'],
  ['polis', 'police', 'pdrm'],
  ['tuntut', 'claim', 'release', 'serah'],
  ['siapa', 'who', 'officer', 'pegawai', 'pasukan', 'team', 'kariah'],
  ['hidup', 'life', 'alive', 'menangis', 'cry', 'bergerak', 'movement'],
  ['forensik', 'forensic', 'dna', 'post-mortem', 'bedah'],
  ['susunan', 'sequence', 'tertib', 'order', 'langkah', 'step', 'urutan'],
  ['kubur', 'burial', 'bury', 'kebumi', 'pengebumian', 'cemetery'],
];
const SYN_INDEX = new Map<string, number>();
SYNONYMS.forEach((group, i) => group.forEach((w) => SYN_INDEX.set(stem(w), i)));

function conceptsOf(text: string): Set<string> {
  const out = new Set<string>();
  for (const w of contentWords(text)) {
    const st = stem(w);
    out.add(st);
    const g = SYN_INDEX.get(st);
    if (g !== undefined) out.add(`#syn${g}`);
  }
  return out;
}

/** What kind of fact the user is asking for, when a specific detail is required. */
function askedDetail(question: string): 'duration' | 'price' | null {
  const q = question.toLowerCase();
  if (/(berapa lama|how long|tempoh|duration|how many days|berapa hari)/.test(q)) return 'duration';
  if (/(harga|price|cost|\bkos\b|berapa ringgit|\brm\s?\d|caj|bayaran|\bfee|yuran|charge)/.test(q)) return 'price';
  return null;
}

function pointHasDetail(point: string, detail: 'duration' | 'price'): boolean {
  const p = point.toLowerCase();
  if (detail === 'duration')
    return /(\d+\s*(hari|days?|jam|hours?|minggu|weeks?)|take days|beberapa hari|several days)/.test(p);
  return /(percuma|\bfree\b|\brm\s?\d|caj|bayaran|\bfee)/.test(p);
}

/** Deterministic zero-hallucination reply: answer with the verified points that match THIS question. */
function buildFallbackReply(topChunk: ChunkWithMeta, lang: 'bm' | 'en', question: string): string {
  const disclaimer = lang === 'bm' ? DISCLAIMER_BM : DISCLAIMER_EN;
  const allPoints =
    (lang === 'bm' ? topChunk.pointsBm : topChunk.pointsEn)?.filter((p) => p && p.trim()) ||
    sentencesOf(topChunk.content);

  const qConcepts = conceptsOf(question);
  const pointConcepts = allPoints.map((p) => conceptsOf(p));
  // Rarer words count more: "sequence" (in 1 point) beats "mandi" (the topic, in many points).
  const df = new Map<string, number>();
  pointConcepts.forEach((pc) => pc.forEach((c) => df.set(c, (df.get(c) || 0) + 1)));
  const scored = allPoints.map((p, idx) => {
    let score = 0;
    qConcepts.forEach((c) => {
      if (pointConcepts[idx].has(c)) score += 1 / (df.get(c) || 1);
    });
    return { p, idx, score };
  });

  // 1. The user asked for a specific detail (how long / how much). Never pretend another point answers it.
  const detail = askedDetail(question);
  if (detail) {
    const withDetail = scored.filter((s) => pointHasDetail(s.p, detail)).sort((a, b) => b.score - a.score);
    if (withDetail.length === 0) {
      const related = [...scored].sort((a, b) => b.score - a.score)[0];
      const gap =
        lang === 'bm'
          ? `Sumber rasmi Kifayah tidak menyatakan ${detail === 'duration' ? 'tempoh masa' : 'harga atau bayaran'} untuk perkara ini — sila semak dengan pihak berkenaan atau pegawai agama.`
          : `Kifayah's verified source does not state the ${detail === 'duration' ? 'time taken' : 'price or cost'} for this — please check with the relevant office or a pegawai agama.`;
      const lines = [`• ${gap}`];
      if (related && related.score > 0) {
        lines.push(`• ${lang === 'bm' ? 'Maklumat berkaitan' : 'Related verified info'}: ${related.p.trim()}`);
      }
      return `${lines.join('\n')}\n${disclaimer}`;
    }
    const rest = scored
      .filter((s) => !withDetail.includes(s) && s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 1);
    return `${[...withDetail.slice(0, 2), ...rest].map((s) => `• ${s.p.trim()}`).join('\n')}\n${disclaimer}`;
  }

  // 2. Conditional passages ("It depends on… / If…") must stay whole and in order.
  const isConditional = /^(it depends|bergantung)/i.test(allPoints[0] || '');
  let points: string[];
  if (isConditional) {
    points = allPoints;
  } else {
    const best = [...scored].sort((a, b) => b.score - a.score || a.idx - b.idx);
    if (best[0] && best[0].score > 0) {
      // Directly relevant points first (best match leads), then the remaining steps in their original order.
      const relevant = best.filter((s) => s.score > 0);
      const others = scored.filter((s) => s.score === 0);
      points = [...relevant, ...others].slice(0, 4).map((s) => s.p);
    } else {
      points = allPoints.slice(0, 4);
    }
  }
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
  const history = body.history || [];

  // The client sends the history INCLUDING the current message — drop it so it isn't counted twice.
  const priorHistory =
    history.length > 0 && history[history.length - 1].role === 'user' && history[history.length - 1].text.trim() === message
      ? history.slice(0, -1)
      : history;

  // Context comes from the USER's own recent messages only. The bot's replies list many topics
  // (e.g. the refusal message) and would otherwise leak keywords into the next question.
  const priorUserTexts = priorHistory.filter((h) => h.role === 'user').map((h) => h.text);
  const recentUserContext = priorUserTexts.slice(-2).join(' ');

  // If the bot just asked a clarifying question, the user's reply (often a chip) only adds the situation.
  // Merge it with the ORIGINAL question so we answer what they actually asked.
  const lastAssistant = [...priorHistory].reverse().find((h) => h.role === 'assistant');
  const answeringClarification =
    !!lastAssistant &&
    /^(Saluran laporan dan hukum fiqh|Because Malaysian reporting channels)/.test(lastAssistant.text.trim());
  const originalQuestion = answeringClarification ? priorUserTexts[priorUserTexts.length - 1] : '';
  const question = originalQuestion ? `${originalQuestion} — ${message}` : message;

  const combined = `${recentUserContext} ${message}`.trim();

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
  const matches = retrieveVerifiedChunks(question, recentUserContext);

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
  if (isOutOfScope(question, topChunk)) {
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
  const geminiResult = await synthesizeWithGemini(question, evidence, lang);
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
    reply = await synthesizeWithLocalLlm(question, evidence, lang);
    if (reply) engine = 'local-llm';
  }

  if (!reply) {
    engine = 'verified-fallback';
    reply = buildFallbackReply(evidence[0], lang, question);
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
    question,
    lang,
    priorUserTexts,
  );

  return NextResponse.json({ reply, citations, suggestions, trace, engine, lang });
}

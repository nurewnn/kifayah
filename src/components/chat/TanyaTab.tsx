'use client';

/**
 * TAB 3: TANYA KIFAYAH — CLARIFYING AGENTIC RAG (Owner: Ain · Branch: feat/tanya-agent)
 * Features:
 *  - Short bullet-point answers with verified source citations
 *  - 1-tap Clarifying Chips when the user's question needs more context
 *  - Agent verification happens server-side only; nothing agent-related is shown to users
 *  - Interface language toggle (BM / EN) is independent of question/reply language detection
 */

import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, Loader2, Send } from 'lucide-react';
import type { ChatMessage } from '@/types';

/** Local extension of ChatMessage with the API's language field (kept out of src/types.ts). */
type ChatMessageWithLang = ChatMessage & { lang?: 'bm' | 'en'; suggestions?: string[] };

/** All static UI strings in both languages. */
const UI = {
  bm: {
    badge:        'RAG Pengesahan · Tiada Fiqh Reka-reka',
    title:        'Tanya Kifayah',
    sources:      'Hanya dari sumber Malaysia yang disahkan (JPN, PDRM, KKM, JAIS, Pejabat Mufti WP).',
    nudge:        'Tanya apa sahaja tentang prosedur jenazah Islam di Malaysia — soal dalam BM atau English.',
    placeholder:  'Tanya dalam BM atau English…',
    ariaInput:    'Tanya Kifayah',
    ariaSend:     'Hantar soalan',
    loading:      'Sedang menyemak sumber rasmi…',
    welcome:      'Assalamualaikum. Tanya apa sahaja tentang prosedur jenazah Islam (Selangor). Kalau soalan bergantung pada cara atau tempat kematian berlaku, saya akan tanya dulu supaya setiap langkah tepat dan bersumber.',
    error:        'Masalah sambungan. Cuba lagi atau semak tab Panduan Pantas untuk langkah luar talian.',
    toggleAriaLabel: 'Tukar ke antara muka Bahasa Inggeris',
    suggestionsLabel: 'Soalan berkaitan:',
  },
  en: {
    badge:        'Clarifying Agentic RAG · Zero Hallucinated Fiqh',
    title:        'Tanya Kifayah',
    sources:      'Retrieves strictly from verified Malaysian sources (JPN, PDRM, KKM, JAIS, Pejabat Mufti WP).',
    nudge:        'Ask anything about Malaysian Islamic funeral procedures — in BM or English.',
    placeholder:  'Ask in BM or English…',
    ariaInput:    'Ask Tanya Kifayah',
    ariaSend:     'Send question',
    loading:      'Checking official sources…',
    welcome:      'Assalamu alaikum. Ask any question about Malaysian Islamic funeral procedures (Selangor). If your question depends on where or how the death happened, I will ask a quick clarifying question first so every step stays accurate and sourced.',
    error:        'Connection issue detected. Please retry or check the Quick Guide tab for offline Selangor steps.',
    toggleAriaLabel: 'Switch to Bahasa Melayu interface',
    suggestionsLabel: 'Related questions:',
  },
} as const;

/** Same lightweight Malay-word heuristic the API uses, so the loading line matches the question language. */
const BM_WORDS =
  /(kena|boleh|ke|apa|macam|mana|saya|nak|tak|bila|berapa|kenapa|dekat|kat|untuk|dan|yang|ini|itu|ada|meninggal|ayah|mak|isteri|suami|anak|sudah|perlu)/gi;

function detectClientLang(text: string): 'bm' | 'en' {
  const hits = (text.match(BM_WORDS) || []).length;
  return hits >= 2 ? 'bm' : 'en';
}

export default function TanyaTab() {
  const [uiLang, setUiLang] = useState<'bm' | 'en'>('en');
  const t = UI[uiLang];

  const [messages, setMessages] = useState<ChatMessageWithLang[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastMsgLang, setLastMsgLang] = useState<'bm' | 'en'>(uiLang);
  // Track which message id has just been copied (for the flash).
  const [copiedId, setCopiedId] = useState<string | null>(null);
  // Which assistant message's Agent Trace is expanded.
  const [openTraceId, setOpenTraceId] = useState<string | null>(null);

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    });
  };

  /** Flip UI language; update the welcome message text to match if it is the only message. */
  const toggleUiLang = () => {
    const next: 'bm' | 'en' = uiLang === 'en' ? 'bm' : 'en';
    setUiLang(next);
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessageWithLang = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    // Loading line follows the question language, not the UI language.
    setLastMsgLang(detectClientLang(trimmed));
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          // Send the last assistant reply's citation ids and text so the API can detect duplicates.
          prevCitationIds: (() => {
            const lastBot = [...messages].reverse().find(m => m.role === 'assistant' && m.citations && m.citations.length > 0);
            return lastBot?.citations?.map(c => c.sourceRef) ?? [];
          })(),
          prevReply: (() => {
            const lastBot = [...messages].reverse().find(m => m.role === 'assistant' && m.citations && m.citations.length > 0);
            return lastBot?.text ?? '';
          })(),
        }),
      });
      const data = await res.json();

      const botMsg: ChatMessageWithLang = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply || (uiLang === 'bm'
          ? 'Tidak dapat diproses sekarang. Sila rujuk pegawai agama yang berkelayakan.'
          : 'Unable to process right now. Please refer to a qualified pegawai agama.'),
        citations: data.citations || [],
        clarifyChips: data.clarifyChips || [],
        suggestions: data.suggestions || [],
        trace: data.trace || [],
        engine: data.engine,
        // lang comes from the API (driven by the question text, not the UI toggle).
        lang: data.lang === 'bm' ? 'bm' : 'en',
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: t.error,
          lang: uiLang,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  /** Render "• " lines as a proper list; style the disclaimer as a muted footnote. */
  const renderAnswer = (text: string) => {
    const nodes: React.ReactNode[] = [];
    let bullets: string[] = [];

    const flushBullets = (key: string) => {
      if (bullets.length === 0) return;
      nodes.push(
        <ul key={key} className="list-disc pl-5 space-y-1.5 my-1">
          {bullets.map((b, i) => (
            <li key={i} className="leading-relaxed">
              {b}
            </li>
          ))}
        </ul>,
      );
      bullets = [];
    };

    text.split('\n').forEach((rawLine, idx) => {
      const line = rawLine.trim();
      if (!line) return;
      if (/^•\s+/.test(line)) {
        bullets.push(line.replace(/^•\s+/, ''));
        return;
      }
      flushBullets(`ul-${idx}`);
      if (/^Mazhab Syafi'i \(Malaysia\)/.test(line)) {
        nodes.push(
          <p key={idx} className="text-xs text-olive pt-1">
            {line}
          </p>,
        );
      } else {
        nodes.push(
          <p key={idx} className="whitespace-pre-line">
            {line}
          </p>,
        );
      }
    });
    flushBullets('ul-end');

    return nodes;
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-linen border border-stoneLine p-4">
        {/* Header row: language toggle aligned right */}
        <div className="flex items-center justify-end">
          {/* EN | MAL toggle — active language is coloured, inactive is muted */}
          <div className="flex items-center rounded-full border border-stoneLine overflow-hidden text-xs font-semibold">
            <button
              type="button"
              onClick={() => uiLang !== 'en' && toggleUiLang()}
              aria-label="Switch to English interface"
              className={`px-3 py-1 transition-colors ${
                uiLang === 'en'
                  ? 'bg-sage text-linen'
                  : 'text-olive hover:text-ink'
              }`}
            >
              EN
            </button>
            <span className="text-stoneLine select-none">|</span>
            <button
              type="button"
              onClick={() => uiLang !== 'bm' && toggleUiLang()}
              aria-label="Tukar ke antara muka Bahasa Melayu"
              className={`px-3 py-1 transition-colors ${
                uiLang === 'bm'
                  ? 'bg-sage text-linen'
                  : 'text-olive hover:text-ink'
              }`}
            >
              MAL
            </button>
          </div>
        </div>

        <h2 className="font-serif text-xl font-semibold text-ink mt-1">{t.title}</h2>
        <p className="text-xs text-olive mt-1">{t.sources}</p>
        <p className="text-sm text-ink/70 mt-3">{t.nudge}</p>
      </section>

      {/* Message Feed */}
      <div className="space-y-3">
        {messages.map((m) => (
          <div key={m.id} className="group relative">
            <div
              className={`rounded-2xl p-3.5 leading-relaxed ${
                m.role === 'user'
                  ? 'bg-sage text-linen ml-8 text-sm'
                  : 'bg-linen border border-stoneLine text-ink mr-2 space-y-2.5 text-base'
              }`}
            >
              {/* Collapsible Agent Verification Trace */}
              {m.role === 'assistant' && m.trace && m.trace.length > 0 && (
                <div className="rounded-xl bg-parchment border border-stoneLine/80">
                  <button
                    type="button"
                    onClick={() => setOpenTraceId(openTraceId === m.id ? null : m.id)}
                    aria-label={uiLang === 'bm' ? 'Buka jejak agen' : 'Toggle agent trace'}
                    className="w-full min-h-[44px] px-3 py-2 flex items-center justify-between font-mono text-[11px] text-sage font-semibold"
                  >
                    <span>
                      Agent Trace · {m.trace.length} langkah · {m.engine ?? 'verified-fallback'}
                    </span>
                    {openTraceId === m.id ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                  {openTraceId === m.id && (
                    <ol className="px-3 pb-2.5 space-y-1 border-t border-stoneLine/60 pt-2 font-mono text-[11px] text-olive">
                      {m.trace.map((tr, i) => (
                        <li key={i}>
                          <span className="text-ink font-semibold">
                            {i + 1}. {tr.step}:
                          </span>{' '}
                          {tr.detail}
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              )}

              {/* Answer / question text */}
              {renderAnswer(m.text)}

              {/* 1-Tap Clarification Chips */}
              {m.clarifyChips && m.clarifyChips.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {m.clarifyChips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => sendMessage(chip)}
                      className="min-h-[44px] px-3 py-1.5 rounded-xl bg-sage-soft border border-sage/30 text-sage text-xs font-semibold hover:bg-sage hover:text-linen transition-colors"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}

              {/* Verified Source Citations */}
              {m.citations && m.citations.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {m.citations.map((c, idx) => (
                    <a
                      key={idx}
                      href={c.sourceUrl || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center min-h-[44px] px-2.5 py-1 rounded-full bg-brass-soft border border-brass/30 font-mono text-[11px] text-ink hover:border-brass transition-colors"
                    >
                      {c.source} · {c.sourceRef} ↗
                    </a>
                  ))}
                </div>
              )}

              {/* Related question suggestions */}
              {m.suggestions && m.suggestions.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <p className="text-[11px] font-mono text-olive/80 uppercase tracking-wide">
                    {UI[m.lang === 'bm' ? 'bm' : 'en'].suggestionsLabel}
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {m.suggestions.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendMessage(q)}
                        className="text-left text-xs px-3 py-2 rounded-xl border border-stoneLine text-ink/80 hover:border-sage hover:text-sage transition-colors leading-snug"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Copy button — appears on hover, positioned outside the bubble */}
            <button
              type="button"
              onClick={() => copyText(m.id, m.text)}
              aria-label="Copy message"
              className={`absolute top-2 ${
                m.role === 'user' ? 'left-0 -translate-x-7' : 'right-0 translate-x-7'
              } opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-lg ${
                m.role === 'user'
                  ? 'text-sage hover:text-sage/70'
                  : 'text-olive hover:text-sage'
              }`}
            >
              {copiedId === m.id ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        ))}

        {loading && (
          <div className="rounded-2xl bg-linen border border-stoneLine p-3.5 text-sm text-olive flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-sage" />
            {/* Loading line follows the question language, not the UI toggle. */}
            {lastMsgLang === 'bm' ? UI.bm.loading : UI.en.loading}
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex items-center gap-2 pt-1"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.placeholder}
          aria-label={t.ariaInput}
          className="flex-1 min-h-[48px] rounded-xl bg-linen border border-stoneLine px-3.5 text-sm text-ink placeholder:text-olive/70 focus:outline-none focus:border-sage"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label={t.ariaSend}
          className="min-h-[48px] min-w-[48px] rounded-xl bg-sage text-linen flex items-center justify-center disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

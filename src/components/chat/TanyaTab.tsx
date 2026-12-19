'use client';

/**
 * TAB 3: TANYA KIFAYAH — CLARIFYING AGENTIC RAG (Gemini-inspired Calm UI)
 * Preserves 100% of Ain's Agentic RAG features:
 *  - EN / MAL interface language toggle (independent of reply language detection)
 *  - Collapsible Agent Trace + clickable verified .gov.my source citations
 *  - 1-tap Clarifying Chips + related follow-up suggestions + copy button
 */

import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Droplets,
  Flame,
  Loader2,
  RotateCcw,
  Send,
  Shield,
  ShieldCheck,
  ShieldPlus,
} from 'lucide-react';
import type { ChatMessage } from '@/types';

type ChatMessageWithLang = ChatMessage & { lang?: 'bm' | 'en'; suggestions?: string[] };

const UI = {
  bm: {
    title: 'Tanya Kifayah',
    subtitle: 'Tanya apa sahaja tentang pengurusan jenazah Islam di Malaysia',
    sourcesPill: 'Sumber Disahkan · JPN · PDRM · KKM · JAIS · Mufti WP',
    placeholder: 'Tanya dalam BM atau English…',
    ariaInput: 'Tanya Kifayah',
    ariaSend: 'Hantar soalan',
    loading: 'Sedang menyemak sumber rasmi…',
    error: 'Masalah sambungan. Cuba lagi atau semak tab Panduan Pantas untuk langkah luar talian.',
    suggestionsLabel: 'Soalan berkaitan:',
    newChat: 'Soalan baru',
    starters: [
      { label: 'Kena pergi balai polis ke?', icon: 'police' as const },
      { label: 'SOP beg mayat COVID-19', icon: 'covid' as const },
      { label: 'Langkah mandi & kafan', icon: 'mandi' as const },
      { label: 'Hukum jenazah rentung', icon: 'fire' as const },
    ],
  },
  en: {
    title: 'Tanya Kifayah',
    subtitle: 'Ask anything about Malaysian Islamic funeral procedures',
    sourcesPill: 'Verified MY Sources · JPN · PDRM · KKM · JAIS · Mufti WP',
    placeholder: 'Ask in BM or English…',
    ariaInput: 'Ask Tanya Kifayah',
    ariaSend: 'Send question',
    loading: 'Checking official sources…',
    error: 'Connection issue detected. Please retry or check the Quick Guide tab for offline Selangor steps.',
    suggestionsLabel: 'Related questions:',
    newChat: 'New chat',
    starters: [
      { label: 'Kena pergi balai polis ke?', icon: 'police' as const },
      { label: 'COVID-19 sealed body bag SOP', icon: 'covid' as const },
      { label: 'Steps for mandi & kafan', icon: 'mandi' as const },
      { label: 'Fire death (rentung) ruling', icon: 'fire' as const },
    ],
  },
} as const;

const BM_WORDS =
  /(kena|boleh|ke|apa|macam|mana|saya|nak|tak|bila|berapa|kenapa|dekat|kat|untuk|dan|yang|ini|itu|ada|meninggal|ayah|mak|isteri|suami|anak|sudah|perlu)/gi;

function detectClientLang(text: string): 'bm' | 'en' {
  const hits = (text.match(BM_WORDS) || []).length;
  return hits >= 2 ? 'bm' : 'en';
}

function KifayahStarEmblem() {
  return (
    <svg
      width="56"
      height="56"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="mx-auto"
    >
      {/* Main four-point sage outline star */}
      <path
        d="M32 6C34.2 20.5 43.5 29.8 58 32C43.5 34.2 34.2 43.5 32 58C29.8 43.5 20.5 34.2 6 32C20.5 29.8 29.8 20.5 32 6Z"
        stroke="#1E4D3B"
        strokeWidth="3.2"
        strokeLinejoin="round"
        fill="#FFFDF9"
      />
      {/* Warm antique brass inner four-point star */}
      <path
        d="M32 19C33.4 26.2 37.8 30.6 45 32C37.8 33.4 33.4 37.8 32 45C30.6 37.8 26.2 33.4 19 32C26.2 30.6 30.6 26.2 32 19Z"
        fill="#A6783C"
      />
      {/* Subtle accent micro-sparkles */}
      <path d="M51 11L52.2 14.8L56 16L52.2 17.2L51 21L49.8 17.2L46 16L49.8 14.8L51 11Z" fill="#A6783C" />
      <circle cx="15" cy="17" r="2.2" fill="#A6783C" opacity="0.75" />
      <circle cx="17" cy="48" r="2.6" fill="#A6783C" opacity="0.85" />
      <circle cx="49" cy="47" r="2" fill="#1E4D3B" opacity="0.65" />
    </svg>
  );
}

function StarterIcon({ kind }: { kind: 'police' | 'covid' | 'mandi' | 'fire' }) {
  if (kind === 'police') return <Shield className="w-4 h-4 text-brass shrink-0" />;
  if (kind === 'covid') return <ShieldPlus className="w-4 h-4 text-brass shrink-0" />;
  if (kind === 'mandi') return <Droplets className="w-4 h-4 text-sage shrink-0" />;
  return <Flame className="w-4 h-4 text-brass shrink-0" />;
}

export default function TanyaTab() {
  const [uiLang, setUiLang] = useState<'bm' | 'en'>('en');
  const t = UI[uiLang];

  const [messages, setMessages] = useState<ChatMessageWithLang[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastMsgLang, setLastMsgLang] = useState<'bm' | 'en'>(uiLang);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openTraceId, setOpenTraceId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length > 0 || loading) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, loading]);

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    });
  };

  const toggleUiLang = (next: 'bm' | 'en') => {
    if (uiLang !== next) setUiLang(next);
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
    setLastMsgLang(detectClientLang(trimmed));
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          prevCitationIds: (() => {
            const lastBot = [...messages]
              .reverse()
              .find((m) => m.role === 'assistant' && m.citations && m.citations.length > 0);
            return lastBot?.citations?.map((c) => c.sourceRef) ?? [];
          })(),
          prevReply: (() => {
            const lastBot = [...messages]
              .reverse()
              .find((m) => m.role === 'assistant' && m.citations && m.citations.length > 0);
            return lastBot?.text ?? '';
          })(),
        }),
      });
      const data = await res.json();

      const botMsg: ChatMessageWithLang = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text:
          data.reply ||
          (uiLang === 'bm'
            ? 'Tidak dapat diproses sekarang. Sila rujuk pegawai agama yang berkelayakan.'
            : 'Unable to process right now. Please refer to a qualified pegawai agama.'),
        citations: data.citations || [],
        clarifyChips: data.clarifyChips || [],
        suggestions: data.suggestions || [],
        trace: data.trace || [],
        engine: data.engine,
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

  const isFresh = messages.length === 0 && !loading;

  return (
    <div className="min-h-[calc(100dvh-225px)] flex flex-col justify-between">
      {/* Top compact utility strip: New chat (when active) + EN | MAL pill */}
      <div className="flex items-center justify-between gap-2 pb-2">
        {messages.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setOpenTraceId(null);
              setInput('');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-linen border border-stoneLine text-xs font-medium text-olive hover:text-sage hover:border-sage/40 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t.newChat}
          </button>
        ) : (
          <div />
        )}

        <div className="inline-flex items-center rounded-full bg-linen border border-stoneLine p-0.5 text-xs font-semibold shadow-sm">
          <button
            type="button"
            onClick={() => toggleUiLang('en')}
            aria-label="Switch to English interface"
            className={`px-3 py-1 rounded-full transition-colors ${
              uiLang === 'en' ? 'bg-sage text-linen' : 'text-olive hover:text-ink'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => toggleUiLang('bm')}
            aria-label="Tukar ke antara muka Bahasa Melayu"
            className={`px-3 py-1 rounded-full transition-colors ${
              uiLang === 'bm' ? 'bg-sage text-linen' : 'text-olive hover:text-ink'
            }`}
          >
            MAL
          </button>
        </div>
      </div>

      {/* Main area: Either Gemini-style centered hero OR conversation stream */}
      {isFresh ? (
        <div className="flex-1 flex flex-col items-center justify-center py-6 space-y-6">
          {/* Centered Calm Gemini Hero */}
          <div className="text-center space-y-2.5 max-w-md mx-auto">
            <KifayahStarEmblem />
            <h2 className="font-serif text-3xl font-semibold tracking-tight text-sage">
              {t.title}
            </h2>
            <p className="text-sm text-olive leading-relaxed">{t.subtitle}</p>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-linen border border-stoneLine text-[11px] font-medium text-ink shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5 text-sage shrink-0" />
              <span>{t.sourcesPill}</span>
            </div>
          </div>

          {/* 2x2 Gemini-style starter chips */}
          <div className="w-full grid grid-cols-1 min-[420px]:grid-cols-2 gap-2.5">
            {t.starters.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => sendMessage(item.label)}
                className="min-h-[52px] flex items-center gap-2.5 rounded-2xl bg-linen border border-stoneLine px-3.5 py-3 text-left text-sm font-medium text-ink shadow-sm hover:border-sage/50 hover:bg-linen/80 active:scale-[0.99] transition-all"
              >
                <StarterIcon kind={item.icon} />
                <span className="leading-snug">{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex-1 space-y-3 py-2">
          {messages.map((m) => (
            <div key={m.id} className="group relative">
              <div
                className={`rounded-2xl p-3.5 leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-sage text-linen ml-8 text-sm shadow-sm'
                    : 'bg-linen border border-stoneLine text-ink mr-2 space-y-2.5 text-base shadow-sm'
                }`}
              >
                {/* Collapsible Agent Verification Trace */}
                {m.role === 'assistant' && m.trace && m.trace.length > 0 && (
                  <div className="rounded-xl bg-parchment border border-stoneLine/80">
                    <button
                      type="button"
                      onClick={() => setOpenTraceId(openTraceId === m.id ? null : m.id)}
                      aria-label={uiLang === 'bm' ? 'Buka jejak agen' : 'Toggle agent trace'}
                      className="w-full min-h-[40px] px-3 py-1.5 flex items-center justify-between font-mono text-[11px] text-sage font-semibold"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Agent Trace · {m.trace.length} steps · {m.engine ?? 'verified-fallback'}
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

                {renderAnswer(m.text)}

                {/* 1-Tap Clarification Chips */}
                {m.clarifyChips && m.clarifyChips.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {m.clarifyChips.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => sendMessage(chip)}
                        className="min-h-[42px] px-3.5 py-1.5 rounded-full bg-sage-soft border border-sage/30 text-sage text-xs font-semibold hover:bg-sage hover:text-linen transition-colors"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}

                {/* Clickable Verified Source Citations */}
                {m.citations && m.citations.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {m.citations.map((c, idx) => (
                      <a
                        key={idx}
                        href={c.sourceUrl || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center min-h-[36px] px-3 py-1 rounded-full bg-brass-soft border border-brass/30 font-mono text-[11px] text-ink hover:border-brass transition-colors"
                      >
                        {c.source} · {c.sourceRef} ↗
                      </a>
                    ))}
                  </div>
                )}

                {/* Related follow-up suggestions */}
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
            <div className="rounded-2xl bg-linen border border-stoneLine p-3.5 text-sm text-olive flex items-center gap-2 shadow-sm">
              <Loader2 className="w-4 h-4 animate-spin text-sage" />
              {lastMsgLang === 'bm' ? UI.bm.loading : UI.en.loading}
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      )}

      {/* Docked Gemini-Style Floating Pill Composer */}
      <div className="sticky bottom-[76px] pt-3 bg-gradient-to-t from-parchment via-parchment/95 to-transparent">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex items-center gap-2 rounded-full bg-linen border border-stoneLine shadow-md pl-4 pr-1.5 py-1.5 focus-within:border-sage transition-colors"
        >
          <ShieldCheck className="w-5 h-5 text-olive/70 shrink-0" aria-hidden="true" />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.placeholder}
            aria-label={t.ariaInput}
            className="flex-1 min-h-[42px] bg-transparent text-sm text-ink placeholder:text-olive/70 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label={t.ariaSend}
            className="w-10 h-10 rounded-full bg-sage text-linen flex items-center justify-center shrink-0 hover:bg-sage-dark disabled:opacity-45 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

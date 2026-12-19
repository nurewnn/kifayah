'use client';

/**
 * TAB 3: TANYA KIFAYAH — CLARIFYING AGENTIC RAG (Owner: Ain · Branch: feat/tanya-agent)
 * Features:
 *  - Visible collapsible Agent Trace showing all 5 verification steps
 *  - 1-tap Clarifying Chips when the user's question needs more context
 *  - Source citation pills from verified Malaysian authorities only
 */

import { useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, Send, ShieldCheck, Sparkles } from 'lucide-react';
import type { ChatMessage } from '@/types';

const STARTER_QUESTIONS = [
  'Kena pergi balai polis ke?',
  'Boleh ke buka beg mayat COVID untuk cium dahi?',
  'What happens if a fire victim is severely burned (rentung)?',
  'How do I divide pusaka property? (test refusal)',
];

export default function TanyaTab() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Assalamu alaikum. Ask any question about Malaysian Islamic funeral procedures (Selangor). If your question depends on where or how the death happened, I will ask a quick clarifying question first so every step stays accurate and sourced.',
      engine: 'verified-fallback',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [openTraceId, setOpenTraceId] = useState<string | null>(null);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply || 'Unable to process right now. Please refer to a qualified pegawai agama.',
        citations: data.citations || [],
        clarifyChips: data.clarifyChips || [],
        trace: data.trace || [],
        engine: data.engine,
      };
      setMessages((prev) => [...prev, botMsg]);
      setOpenTraceId(botMsg.id);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: 'Connection issue detected. Please retry or check the Quick Guide tab for offline Selangor steps.',
          engine: 'verified-fallback',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-linen border border-stoneLine p-4">
        <div className="flex items-center gap-2 text-sage font-mono text-xs font-semibold uppercase">
          <Sparkles className="w-4 h-4" />
          Clarifying Agentic RAG · Zero Hallucinated Fiqh
        </div>
        <h2 className="font-serif text-xl font-semibold text-ink mt-1">Tanya Kifayah</h2>
        <p className="text-xs text-olive mt-1">
          Retrieves strictly from verified Malaysian sources (JPN, PDRM, KKM, JAIS, Pejabat Mufti WP).
        </p>

        {/* Quick Starter Prompts */}
        <div className="flex flex-wrap gap-1.5 mt-3">
          {STARTER_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              className="text-left text-xs px-3 py-1.5 rounded-full bg-parchment border border-stoneLine text-ink hover:border-sage transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </section>

      {/* Message Feed */}
      <div className="space-y-3">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`rounded-2xl p-3.5 text-sm leading-relaxed ${
              m.role === 'user'
                ? 'bg-sage text-linen ml-8'
                : 'bg-linen border border-stoneLine text-ink mr-2 space-y-2.5'
            }`}
          >
            {/* Collapsible Agent Verification Trace */}
            {m.trace && m.trace.length > 0 && (
              <div className="rounded-xl bg-parchment border border-stoneLine/80 text-xs">
                <button
                  type="button"
                  onClick={() => setOpenTraceId(openTraceId === m.id ? null : m.id)}
                  className="w-full px-3 py-2 flex items-center justify-between font-mono text-[11px] text-sage font-semibold"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Agent Trace ({m.trace.length} steps · {m.engine})
                  </span>
                  {openTraceId === m.id ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
                {openTraceId === m.id && (
                  <ol className="px-3 pb-2.5 space-y-1 border-t border-stoneLine/60 pt-2 font-mono text-[11px] text-olive">
                    {m.trace.map((t, i) => (
                      <li key={i}>
                        <span className="text-ink font-semibold">{i + 1}. {t.step}:</span>{' '}
                        {t.detail}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}

            <p className="whitespace-pre-line">{m.text}</p>

            {/* 1-Tap Clarification Chips */}
            {m.clarifyChips && m.clarifyChips.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {m.clarifyChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => sendMessage(chip)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-sage-soft border border-sage/30 text-sage text-xs font-semibold hover:bg-sage hover:text-linen transition-colors"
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
                  <span
                    key={idx}
                    className="inline-flex items-center px-2.5 py-1 rounded-full bg-brass-soft border border-brass/30 font-mono text-[11px] text-ink"
                  >
                    {c.source} · {c.sourceRef}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="rounded-2xl bg-linen border border-stoneLine p-3.5 text-xs font-mono text-olive flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-sage" />
            Running Agentic Verification (classify → retrieve MY sources → ground)...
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
          placeholder="Ask in BM or English..."
          aria-label="Ask Tanya Kifayah"
          className="flex-1 min-h-[48px] rounded-xl bg-linen border border-stoneLine px-3.5 text-sm text-ink placeholder:text-olive/70 focus:outline-none focus:border-sage"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send question"
          className="min-h-[48px] min-w-[48px] rounded-xl bg-sage text-linen flex items-center justify-center disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

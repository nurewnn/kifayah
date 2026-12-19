'use client';

/**
 * TAB 2: QUICK GUIDE (Owner: Jiah · Branch: feat/quick-guide)
 * Expand here: polished 3-tap triage, localStorage tick persistence,
 * state selector (Selangor active + other Malaysian states Coming Soon),
 * and 1-tap Copy for Family WhatsApp.
 */

import { useEffect, useState } from 'react';
import { Check, Copy, FileText, MapPin } from 'lucide-react';
import rawGuide from '@/data/quick-guide.selangor.json';
import type { CaseCategory, QuickGuideCase } from '@/types';

const guides = rawGuide.guides as QuickGuideCase[];
const STORAGE_KEY = 'kifayah_quick_guide_ticks_v1';

export default function QuickGuideTab() {
  const [selectedId, setSelectedId] = useState<CaseCategory>('natural-home');
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setChecked(JSON.parse(saved));
    } catch {
      // Ignore storage errors in private browsing
    }
  }, []);

  const guide = guides.find((g) => g.id === selectedId) ?? guides[0];

  const toggleItem = (key: string) => {
    setChecked((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleCopyWhatsApp = async () => {
    const lines = [
      `*Kifayah Quick Guide — ${guide.title} (Selangor)*`,
      `Lead agencies: ${guide.leadAgency}`,
      `Purification: ${guide.purificationRule}`,
      '',
      '*Documents to pack:*',
      ...guide.documentsToPack.map((d) => `- ${d}`),
      '',
      ...guide.actionSteps.flatMap((phase) => [
        `*${phase.phase}*`,
        ...phase.items.map((i) => `- ${i}`),
        '',
      ]),
      `Source: ${guide.source} (${guide.sourceRef})`,
      'Mazhab Syafi\'i (Malaysia) · Rujuk pegawai agama untuk kes khas.',
    ].join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-card bg-linen border border-stoneLine shadow-soft p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-mono text-sm uppercase tracking-wider text-brass font-medium">
              3-Tap Action Companion
            </p>
            <h2 className="font-serif text-xl font-semibold text-ink mt-0.5">
              Quick Guide for Families
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-mono px-3 py-1 rounded-pill bg-parchment border border-stoneLine text-olive shrink-0">
            <MapPin className="w-3.5 h-3.5 text-sage" />
            Selangor
          </span>
        </div>

        {/* Situation selector */}
        <div className="grid grid-cols-3 gap-2">
          {guides.map((g) => {
            const active = g.id === guide.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedId(g.id)}
                aria-pressed={active}
                className={`min-h-[56px] rounded-pill border px-3 py-2 text-center text-sm font-semibold transition-colors duration-calm ${
                  active
                    ? 'bg-sage text-linen border-sage'
                    : 'bg-parchment/70 text-ink border-stoneLine hover:border-sage/50'
                }`}
              >
                {g.title}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleCopyWhatsApp}
          className="w-full min-h-[48px] rounded-pill bg-sage text-linen text-base font-semibold flex items-center justify-center gap-2 hover:bg-sage-dark transition-colors duration-calm"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? 'Copied for Family WhatsApp!' : 'Copy Checklist for Family WhatsApp'}
        </button>
      </section>

      {/* Documents to Pack */}
      <section className="rounded-card bg-linen border border-stoneLine shadow-soft p-4 space-y-3">
        <div className="flex items-center gap-2 font-serif text-lg text-ink font-semibold">
          <FileText className="w-5 h-5 text-brass" />
          Documents to Pack Right Away
        </div>
        <p className="text-base text-olive leading-relaxed">{guide.purificationRule}</p>
        <ul className="space-y-1.5">
          {guide.documentsToPack.map((doc) => {
            const key = `${guide.id}:doc:${doc}`;
            const isDone = !!checked[key];
            return (
              <li key={doc}>
                <button
                  type="button"
                  onClick={() => toggleItem(key)}
                  className="w-full min-h-[44px] flex items-center gap-2.5 text-left text-base rounded-2xl bg-parchment/70 border border-stoneLine px-3 py-2"
                >
                  <span
                    className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                      isDone ? 'bg-sage border-sage text-linen' : 'border-olive/50'
                    }`}
                  >
                    {isDone && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <span className={isDone ? 'line-through text-olive' : 'text-ink'}>{doc}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Phased Action Checklist */}
      <section className="space-y-3">
        {guide.actionSteps.map((phase) => (
          <div key={phase.phase} className="rounded-card bg-linen border border-stoneLine shadow-soft p-4 space-y-2">
            <h3 className="font-serif text-lg font-semibold text-sage">{phase.phase}</h3>
            <ul className="space-y-2">
              {phase.items.map((item) => {
                const key = `${guide.id}:step:${item}`;
                const isDone = !!checked[key];
                return (
                  <li key={item}>
                    <button
                      type="button"
                      onClick={() => toggleItem(key)}
                      className="w-full min-h-[44px] flex items-start gap-2.5 text-left text-base"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                          isDone ? 'bg-sage border-sage text-linen' : 'border-olive/50'
                        }`}
                      >
                        {isDone && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span className={isDone ? 'line-through text-olive' : 'text-ink leading-snug'}>
                        {item}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <p className="inline-block font-mono text-sm text-olive px-3 py-1 rounded-pill bg-parchment border border-stoneLine">
          Source: {guide.source} · {guide.sourceRef}
        </p>
      </section>
    </div>
  );
}

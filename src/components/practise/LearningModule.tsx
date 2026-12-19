'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpenCheck, ShieldCheck } from 'lucide-react';
import CartoonScene from './CartoonScene';
import KitWorkbench from './KitWorkbench';

type LessonStep = {
  id: string;
  timeLabel: string;
  source: string;
  sourceRef: string;
  choices: { isCorrect: boolean; label: string; guidance: string; id: string }[];
};

type Props = {
  ms: boolean;
  scenarios: { id: string; title: string; setting: string; steps: LessonStep[] }[];
  items: { id: string; name: string; purpose: string }[];
  washing: { id: string; title: string; detail: string }[];
  onQuiz: () => void;
  review: (id: string) => React.ReactNode;
};

export default function LearningModule({
  ms,
  scenarios,
  items,
  washing,
  onQuiz,
  review,
}: Props) {
  const [page, setPage] = useState(0);
  const t = (en: string, my: string) => (ms ? my : en);

  const stages = scenarios.flatMap((s) =>
    s.steps.map((step) => {
      const choice = step.choices.find((c) => c.isCorrect)!;
      return {
        group: s.title,
        title: step.timeLabel,
        detail: choice.label,
        note: choice.guidance,
        source: `${step.source} · ${step.sourceRef}`,
        context: s.setting,
        id: choice.id,
        kit: false,
      };
    }),
  );

  const pages = [
    ...stages,
    {
      group: t('Preparation Kit', 'Kelengkapan Persediaan'),
      title: t('Inspect the Physical Kit', 'Lihat Kelengkapan Persediaan'),
      detail: '',
      note: '',
      source: '',
      context: '',
      id: 'kit',
      kit: true,
    },
    ...washing.map((m) => ({
      group: t('Washing the Deceased', 'Memandikan Jenazah'),
      title: m.title,
      detail: m.detail,
      note: '',
      source: 'Jabatan Mufti Negeri Selangor & JAIS',
      context: '',
      id: m.id,
      kit: false,
    })),
  ];

  const current = pages[page];
  const progressPct = Math.round(((page + 1) / pages.length) * 100);

  return (
    <section className="rounded-2xl border border-stoneLine bg-linen p-3 sm:p-4 space-y-3 sm:space-y-4 shadow-sm">
      {/* Header + Jump to Practise button */}
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-brass font-semibold">
            {t('Guided Module', 'Modul Berpandu')} · {page + 1} / {pages.length}
          </p>
          <h2 className="font-serif text-xl font-semibold text-ink mt-0.5 leading-snug">
            {current.group}
          </h2>
        </div>
        <button
          type="button"
          onClick={onQuiz}
          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-sage-soft border border-sage/25 text-sage text-xs font-semibold hover:bg-sage hover:text-linen transition-colors"
        >
          <BookOpenCheck className="w-3.5 h-3.5" />
          {t('Quiz', 'Kuiz')}
        </button>
      </header>

      {/* Smooth custom progress bar */}
      <div className="space-y-1.5">
        <div
          className="h-2 rounded-full bg-parchment border border-stoneLine/70 overflow-hidden"
          role="progressbar"
          aria-label={t('Lesson progress', 'Kemajuan modul')}
          aria-valuemin={1}
          aria-valuemax={pages.length}
          aria-valuenow={page + 1}
        >
          <div
            className="h-full bg-sage rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <select
          className="w-full min-h-[42px] rounded-xl border border-stoneLine bg-parchment/80 px-3 py-2 text-xs font-medium text-ink focus:outline-none focus:border-sage"
          aria-label={t('Lesson outline', 'Kandungan modul')}
          value={page}
          onChange={(e) => setPage(Number(e.target.value))}
        >
          {pages.map((p, i) => (
            <option key={`${p.id}-${i}`} value={i}>
              {i + 1}. {p.title}
            </option>
          ))}
        </select>
      </div>

      {/* Visual Stage: Bespoke Illustrated Scene OR Tactile Prep Workbench */}
      {current.kit ? (
        <KitWorkbench items={items} ms={ms} />
      ) : (
        <CartoonScene key={current.id} id={current.id} ms={ms} />
      )}

      {/* Clean Editorial Step Explanation */}
      {!current.kit && (
        <article aria-live="polite" className="rounded-xl bg-parchment/75 border border-stoneLine/80 p-3 space-y-2">
          <h3 className="font-serif text-lg font-semibold text-ink leading-snug">{current.title}</h3>
          {current.context && (
            <p className="text-xs text-olive leading-relaxed">{current.context}</p>
          )}
          <p className="text-sm font-medium text-ink leading-relaxed">{current.detail}</p>
          {current.note && <p className="text-sm text-olive leading-relaxed">{current.note}</p>}
          {current.source && (
            <div className="pt-1 flex items-start gap-1.5 text-xs text-sage break-words">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{current.source}</span>
            </div>
          )}
          {review(current.id)}
        </article>
      )}

      {/* Clean Bottom Controls */}
      <nav className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          className="min-h-[46px] inline-flex items-center gap-1.5 px-4 rounded-xl border border-stoneLine bg-parchment/70 text-sm font-semibold text-ink hover:border-sage/50 disabled:opacity-35 transition-colors"
          disabled={!page}
          onClick={() => setPage((p) => Math.max(0, p - 1))}
        >
          <ArrowLeft className="w-4 h-4" />
          {t('Back', 'Kembali')}
        </button>

        <button
          type="button"
          className="min-h-[46px] inline-flex items-center gap-1.5 rounded-xl bg-sage text-linen px-5 text-sm font-semibold hover:bg-sage-dark transition-colors shadow-sm"
          onClick={() => (page + 1 === pages.length ? onQuiz() : setPage((p) => p + 1))}
        >
          {page + 1 === pages.length
            ? t('Start Interactive Scenarios', 'Mulakan Latihan')
            : t('Continue', 'Teruskan')}
          <ArrowRight className="w-4 h-4" />
        </button>
      </nav>
    </section>
  );
}

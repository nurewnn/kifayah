'use client';

/**
 * TAB 1: PRACTISE (Owner: Sofea · Branch: feat/practise)
 * Decision walkthrough with retry, sourced Fact Cards, item-only mandi & kafan prep tray,
 * guided mandi ordering exercise, and a localStorage Tahap Kesediaan readiness summary.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Flag,
  Info,
  Lock,
  PackageCheck,
  RotateCcw,
} from 'lucide-react';
import { deriveEssentials } from '@/lib/essentials';
import EssentialsCard from './EssentialsCard';
import LearningModule from './LearningModule';
import translations from './practiseCopy.json';
import rawData from '@/data/scenarios.selangor.json';
import type { CaseCategory, MandiSequenceStep, PrepKitItem, Scenario } from '@/types';

type PractiseScenario = Scenario & { waterMandiFactStepId?: string };
interface ReviewFlag {
  targetId: string;
  reason: string;
}

const baseScenarios = rawData.scenarios as unknown as PractiseScenario[];
const baseKit = rawData.prepKitItems as unknown as PrepKitItem[];
const baseSequence = [...(rawData.mandiSequence as MandiSequenceStep[])].sort(
  (a, b) => a.order - b.order,
);
const reviewFlags = new Map(
  (rawData.reviewFlags as ReviewFlag[]).map((f) => [f.targetId, f.reason]),
);

// Fixed scrambled order (no randomness, so server and client render the same).
const STORAGE_KEY = 'kifayah.practise.completedScenarios';
const scenarioIds = baseScenarios.map((s) => s.id);

interface Progress {
  stepIdx: number;
  stepsDone: boolean;
  pickedChoiceId: string | null;
  kitIds: string[];
  mandiPlaced: string[];
}

const freshProgress = (): Progress => ({
  stepIdx: 0,
  stepsDone: false,
  pickedChoiceId: null,
  kitIds: [],
  mandiPlaced: [],
});

const freshAll = (): Record<CaseCategory, Progress> => ({
  'natural-home': freshProgress(),
  'infectious-covid': freshProgress(),
  'fire-rentung': freshProgress(),
});

function reviewText(text: string, ms: boolean) {
  if (!ms) return text.replace('Ustaz sign-off','religious review');
  const notes: Record<string,string> = {
    'Verified against MY public portal · Pending Ustaz sign-off':'Disemak dengan portal kerajaan Malaysia · Menunggu pengesahan ustaz',
    'Verified against JPN portal':'Disemak dengan portal JPN',
    'Verified against KKM & Mufti WP':'Disemak dengan rujukan KKM dan Mufti WP',
    'Verified against MOH forensic guidance':'Disemak dengan panduan forensik KKM',
    'Verified against Pejabat Mufti WP':'Disemak dengan rujukan Pejabat Mufti WP',
  };
  return notes[text] ?? text;
}
const reviewNotes: Record<string,string> = {
  'kain-kafan': 'Bilangan lapisan kain belum disokong oleh petikan khusus atau disemak.',
  m1: 'Petikan dan penyemak belum direkodkan. Batas aurat yang dinyatakan belum disahkan.',
  m4: 'Petikan dan penyemak belum direkodkan. Turutan kanan dahulu dan bilangan basuhan belum disahkan.',
  'a1-right': 'Rujukan langkah ini tidak meliputi nasihat tentang tempat kejadian.',
  'c2-right': 'Rujukan ini tidak meliputi kenyataan tentang syahid akhirat.',
  ...Object.fromEntries(['m2','m3','m5'].map(id => [id,'Petikan sumber dan penyemak belum direkodkan.'])),
};
function ReviewBadge({ id, ms }: { id: string; ms: boolean }) {
  const reason = reviewFlags.get(id);
  if (!reason) return null;
  return (
    <p className="mt-1.5 flex items-start gap-1.5 rounded-lg bg-parchment border border-brass/40 p-2 text-[11px] leading-snug text-olive">
      <Flag className="w-3.5 h-3.5 text-brass shrink-0 mt-px" />
      <span>
        <span className="font-semibold text-brass">{ms ? 'Menunggu semakan pasukan.' : 'Pending team review.'}</span> {ms ? reviewNotes[id] : reason}
      </span>
    </p>
  );
}

export default function PractiseTab() {
  const [quiz, setQuiz] = useState(false);
  const [ms, setMs] = useState(false);
  const t = (en: string, malay: string) => ms ? malay : en;
  const copy = (id: keyof typeof translations, pair: number) => translations[id][pair * 2 + Number(ms)];
  const words = (id: string, pair: number) => copy(id as keyof typeof translations, pair);
  const scenarios = baseScenarios.map(s => ({ ...s, title: words(s.id,0), setting: words(s.id,1), keyShift: words(s.id,2),
    steps: s.steps.map(v => ({ ...v, timeLabel: words(v.id,0), prompt: words(v.id,1), context: words(v.id,2),
      choices: v.choices.map(c => ({ ...c, label: words(c.id,0), consequence: words(c.id,1), guidance: words(c.id,2) })) }))
  }));
  const prepKitItems = baseKit.map(i => ({ ...i, name: words(i.id,0), purpose: words(i.id,1), wrongNote: words(i.id,2) }));
  const mandiSequence = baseSequence.map(m => ({ ...m, title: words(m.id,0), detail: words(m.id,1) }));
  const scrambledMandi = mandiSequence.map((_, i) => mandiSequence[(i * 2 + 1) % mandiSequence.length]);
  const [selectedId, setSelectedId] = useState<CaseCategory>('natural-home');
  const [progressMap, setProgressMap] = useState<Record<CaseCategory, Progress>>(freshAll);
  const [completed, setCompleted] = useState<CaseCategory[]>([]);
  const [storageLoaded, setStorageLoaded] = useState(false);
  const [mandiMisses, setMandiMisses] = useState(0);
  const trayRef = useRef<HTMLElement>(null);
  const topRef = useRef<HTMLDivElement>(null);

  // Load saved completed scenario IDs after mount.
  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
      if (Array.isArray(saved)) {
        setCompleted(saved.filter((id): id is CaseCategory => scenarioIds.includes(id)));
      }
    } catch {
      /* unreadable or blocked storage: start with nothing completed */
    }
    setStorageLoaded(true);
  }, []);

  useEffect(() => {
    if (!storageLoaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(completed));
    } catch {
      /* storage full or blocked: progress stays in memory only */
    }
  }, [completed, storageLoaded]);

  const scenario = scenarios.find((s) => s.id === selectedId) ?? scenarios[0];
  const progress = progressMap[scenario.id];
  const step = scenario.steps[progress.stepIdx] ?? scenario.steps[0];
  const chosen = step.choices.find((c) => c.id === progress.pickedChoiceId);
  const isLastStep = progress.stepIdx === scenario.steps.length - 1;

  const requiredKitIds = prepKitItems
    .filter((i) => i.requiredFor.includes(scenario.id))
    .map((i) => i.id);
  const kitDone =
    requiredKitIds.every((id) => progress.kitIds.includes(id)) &&
    progress.kitIds.every((id) => requiredKitIds.includes(id));
  const hasMandi = scenario.id === 'natural-home';
  const mandiDone = !hasMandi || progress.mandiPlaced.length === mandiSequence.length;
  const scenarioComplete = progress.stepsDone && kitDone && mandiDone;

  useEffect(() => {
    if (scenarioComplete) {
      setCompleted((prev) => (prev.includes(scenario.id) ? prev : [...prev, scenario.id]));
    }
  }, [scenarioComplete, scenario.id]);

  const update = (patch: Partial<Progress>) =>
    setProgressMap((prev) => ({ ...prev, [scenario.id]: { ...prev[scenario.id], ...patch } }));

  const handleSelectScenario = (id: CaseCategory) => {
    setSelectedId(id);
    setMandiMisses(0);
  };

  const handleChoice = (choiceId: string) => {
    if (chosen?.isCorrect) return; // correct answer already locked in
    update({ pickedChoiceId: choiceId });
  };

  const goToTray = () => {
    update({ stepsDone: true, pickedChoiceId: null });
    requestAnimationFrame(() =>
      trayRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  };

  const toggleKitItem = (id: string) =>
    update({
      kitIds: progress.kitIds.includes(id)
        ? progress.kitIds.filter((k) => k !== id)
        : [...progress.kitIds, id],
    });

  const expectedMandi = mandiSequence[progress.mandiPlaced.length];
  const handleMandiTap = (id: string) => {
    if (!expectedMandi || progress.mandiPlaced.includes(id)) return;
    if (id === expectedMandi.id) {
      update({ mandiPlaced: [...progress.mandiPlaced, id] });
      setMandiMisses(0);
    } else {
      setMandiMisses((n) => n + 1);
    }
  };

  const replay = () => {
    setProgressMap((prev) => ({ ...prev, [scenario.id]: freshProgress() }));
    setMandiMisses(0);
    requestAnimationFrame(() =>
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  };

  const factStep = useMemo(
    () => scenario.steps.find((s) => s.id === scenario.waterMandiFactStepId),
    [scenario],
  );
  const waterItem = prepKitItems.find((i) => i.id === 'air-mutlak');
  const showTayammumCard = !!factStep && !!waterItem && progress.kitIds.includes('air-mutlak');
  const factRight = factStep?.choices.find((c) => c.isCorrect);

  const savedCount = completed.length;

  return (
    <div className="space-y-5" lang={ms ? 'ms' : 'en'}>
      <div role="group" aria-label={t('Language','Bahasa')} className="flex gap-2">
        {[false,true].map(value => <button type="button" key={String(value)} lang={value ? 'ms':'en'} aria-pressed={ms === value}
          onClick={() => setMs(value)} className={`rounded-xl border px-4 py-2 ${ms === value ? 'bg-sage text-linen' : 'bg-linen text-ink'}`}>
          {value ? 'Bahasa Melayu' : 'English'}
        </button>)}
      </div>
      {!quiz ? <LearningModule ms={ms} scenarios={scenarios} items={prepKitItems} washing={mandiSequence} review={id=><ReviewBadge ms={ms} id={id}/>} onQuiz={()=>{setQuiz(true);window.scrollTo(0,0)}}/> : <>
      <button className="underline text-sage" onClick={()=>setQuiz(false)}>{t('Review module','Ulang kaji modul')}</button>
      <section ref={topRef} className="rounded-2xl bg-linen border border-stoneLine p-4">
        <p className="font-mono text-xs uppercase tracking-wider text-brass font-medium">
          {t("Learn Calmly Before Loss Happens", "Belajar sebelum menghadapi kehilangan")}
        </p>
        <h2 className="font-serif text-xl font-semibold text-ink mt-1">
          {t("Practise Real Malaysian Scenarios", "Latihan situasi sebenar di Malaysia")}
        </h2>
        <p className="text-sm text-olive mt-1 leading-relaxed">
          {t("Choose a situation to practise funeral decisions and preparation in Selangor.", "Pilih satu situasi untuk berlatih membuat keputusan dan menyediakan kelengkapan pengurusan jenazah di Selangor.")}
          Islam urges hastening the burial. Pick a situation below to practise the verified Selangor
          steps and preparation items. There are no scores and no &quot;Game Over&quot;.
        </p>
      </section>

      {/* Tahap Kesediaan summary */}
      <section className="rounded-2xl bg-linen border border-stoneLine p-4 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-serif text-lg font-semibold text-ink">{t("Readiness", "Tahap Kesediaan")}</h3>
          <span className="font-mono text-xs text-olive">
            {savedCount} / {scenarios.length} {t("completed", "selesai")}
          </span>
        </div>
        <div
          className="h-2 rounded-full bg-parchment border border-stoneLine/70 overflow-hidden"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={scenarios.length}
          aria-valuenow={savedCount}
          aria-label={t("Readiness", "Tahap Kesediaan")}
        >
          <div
            className="h-full bg-sage transition-all"
            style={{ width: `${(savedCount / scenarios.length) * 100}%` }}
          />
        </div>
        <ul className="space-y-1.5">
          {scenarios.map((s) => {
            const done = completed.includes(s.id);
            return (
              <li key={s.id} className="flex items-start gap-2 text-sm">
                {done ? (
                  <CheckCircle2 className="w-4 h-4 text-sage shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-stoneLine shrink-0 mt-0.5" />
                )}
                <span className="min-w-0 break-words text-ink">
                  {t("Case", "Kes")} {s.code}: {s.title}{' '}
                  <span className="text-olive text-xs">{done ? t("· Completed", "· Selesai") : t("· Not yet", "· Belum selesai")}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-olive leading-relaxed">
          {t("Practise at your own pace. Completed cases are saved on this device.", "Berlatih mengikut kemampuan anda. Kes yang selesai disimpan pada peranti ini.")}
        </p>
      </section>

<EssentialsCard status="ready" nodes={deriveEssentials(scenarios)} onOpen={handleSelectScenario} onRetry={() => {}} />
      {/* 3 Scenario Pills */}
      <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2">
        {scenarios.map((s) => {
          const active = s.id === scenario.id;
          const done = completed.includes(s.id);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => handleSelectScenario(s.id)}
              aria-pressed={active}
              className={`min-h-[64px] rounded-xl border p-2.5 text-left transition-all ${
                active
                  ? 'bg-sage text-linen border-sage shadow-sm'
                  : 'bg-linen text-ink border-stoneLine hover:border-sage/50'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[11px] opacity-80">{t("CASE", "KES")} {s.code}</span>
                {done && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-label={t("Completed", "Selesai")} />}
              </div>
              <div className="text-xs font-semibold leading-snug mt-0.5 break-words">{s.title}</div>
            </button>
          );
        })}
      </div>

      {/* Active Scenario Decision Card */}
      <section className="rounded-2xl bg-linen border border-stoneLine p-4 space-y-4">
        <div className="rounded-xl bg-parchment p-3 text-sm text-olive border border-stoneLine/70">
          {scenario.setting}
        </div>

        {progress.stepsDone ? (
          <div className="rounded-xl bg-sage-soft border border-sage/40 p-3.5 text-sm space-y-2">
            <div className="flex items-center gap-2 font-semibold text-ink">
              <CheckCircle2 className="w-4 h-4 text-sage shrink-0" />
              {t("All", "Kesemua")} {scenario.steps.length} {t("steps done", "langkah selesai")}
            </div>
            <p className="text-olive leading-relaxed">
              {scenario.keyShift} {t("Continue with the prep tray below.", "Teruskan dengan dulang kelengkapan di bawah.")}
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between text-xs font-mono text-olive gap-2">
              <span className="min-w-0 break-words">{step.timeLabel}</span>
              <span className="shrink-0">
                {t("Step", "Langkah")} {progress.stepIdx + 1} / {scenario.steps.length}
              </span>
            </div>

            <h3 className="font-serif text-lg font-semibold text-ink leading-snug">
              {step.prompt}
            </h3>
            {step.context && <p className="text-sm text-olive leading-relaxed">{step.context}</p>}

            <div className="space-y-2.5">
              {step.choices.map((choice) => {
                const isPicked = progress.pickedChoiceId === choice.id;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => handleChoice(choice.id)}
                    disabled={!!chosen?.isCorrect && !isPicked}
                    className={`w-full min-h-[48px] text-left rounded-xl border p-3.5 text-sm leading-snug transition-colors disabled:opacity-60 ${
                      isPicked
                        ? choice.isCorrect
                          ? 'bg-sage-soft border-sage text-ink font-medium'
                          : 'bg-terracotta-soft border-terracotta text-ink font-medium'
                        : 'bg-linen border-stoneLine hover:border-sage/50 text-ink'
                    }`}
                  >
                    {choice.label}
                  </button>
                );
              })}
            </div>

            {/* Verified Fact Card Feedback */}
            {chosen && (
              <div
                role="status"
                className={`rounded-xl border p-3.5 space-y-2 text-sm ${
                  chosen.isCorrect
                    ? 'bg-sage-soft border-sage/40 text-ink'
                    : 'bg-terracotta-soft border-terracotta/40 text-ink'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  {chosen.isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-sage shrink-0" />
                  ) : (
                    <Info className="w-4 h-4 text-terracotta shrink-0" />
                  )}
                  <span>
                    {chosen.isCorrect ? t("Verified Step", "Langkah disahkan") : t("Not quite. Real-Life Consequence & Fact Card", "Belum tepat. Kesan dan kad fakta")}
                  </span>
                </div>
                <p className="leading-relaxed">{chosen.consequence}</p>
                <p className="text-olive leading-relaxed">{chosen.guidance}</p>
                <div className="pt-1 font-mono text-[11px] text-sage break-words">
                  {t("Source:", "Sumber:")} {step.source} · {step.sourceRef}
                </div>
                <div className="font-mono text-[11px] text-olive break-words">
                  {t("Review status:", "Status semakan:")} {reviewText(step.reviewedBy, ms)}
                </div>
                <ReviewBadge ms={ms} id={chosen.id} />

                {chosen.isCorrect ? (
                  <button
                    type="button"
                    onClick={() =>
                      isLastStep
                        ? goToTray()
                        : update({ stepIdx: progress.stepIdx + 1, pickedChoiceId: null })
                    }
                    className="mt-2 min-h-[44px] w-full min-[420px]:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-sage text-linen text-sm font-semibold"
                  >
                    {isLastStep ? t("Continue to Prep Tray", "Teruskan ke dulang kelengkapan") : t("Next Step", "Langkah seterusnya")}{' '}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => update({ pickedChoiceId: null })}
                    className="mt-2 min-h-[44px] w-full min-[420px]:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-terracotta text-ink text-sm font-semibold"
                  >
                    <RotateCcw className="w-4 h-4" /> {t("Try again", "Cuba lagi")}
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </section>

      {/* Item-Only Pickable Mandi & Kafan Prep Tray */}
      <section
        ref={trayRef}
        className="rounded-2xl bg-linen border border-stoneLine p-4 space-y-3 scroll-mt-4"
      >
        <div className="flex items-center gap-2">
          {progress.stepsDone ? (
            <PackageCheck className="w-5 h-5 text-sage shrink-0" />
          ) : (
            <Lock className="w-5 h-5 text-olive shrink-0" />
          )}
          <h3 className="font-serif text-lg font-semibold text-ink break-words">
            {t("Prep Kit Tray (", "Dulang kelengkapan (")}{scenario.title})
          </h3>
        </div>

        {!progress.stepsDone ? (
          <p className="text-sm text-olive leading-relaxed">
            {t("Answer all", "Jawab kesemua")} {scenario.steps.length} {t("steps above correctly to unlock the prep tray.", "langkah di atas dengan betul untuk membuka dulang kelengkapan.")}
          </p>
        ) : (
          <>
            <p className="text-xs text-olive">
              {t("Select the items you need. Select an item again to remove it.", "Pilih kelengkapan yang diperlukan. Tekan sekali lagi untuk membatalkan pilihan.")}
            </p>

            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2">
              {prepKitItems.map((item) => {
                const picked = progress.kitIds.includes(item.id);
                const isNeeded = item.requiredFor.includes(scenario.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleKitItem(item.id)}
                    aria-pressed={picked}
                    className={`min-h-[68px] rounded-xl border p-3 text-left transition-all ${
                      picked
                        ? isNeeded
                          ? 'bg-sage-soft border-sage'
                          : 'bg-terracotta-soft border-terracotta'
                        : 'bg-parchment/60 border-stoneLine hover:border-sage/40'
                    }`}
                  >
                    <div className="text-xs font-semibold text-ink break-words">{item.name}</div>
                    {picked && (
                      <>
                        <p className="text-[11px] mt-1.5 leading-snug text-ink">
                          {isNeeded
                            ? item.purpose
                            : item.wrongNote || t("Not required for this scenario. Tap again to remove.", "Tidak diperlukan. Tekan sekali lagi untuk membatalkan pilihan.")}
                        </p>
                        <ReviewBadge ms={ms} id={item.id} />
                      </>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Tayammum Fact Card when water mandi is selected in Case B or C */}
            {showTayammumCard && factStep && waterItem && (
              <div
                role="status"
                className="rounded-xl border border-terracotta/40 bg-terracotta-soft p-3.5 space-y-2 text-sm"
              >
                <div className="flex items-center gap-2 font-semibold text-ink">
                  <Info className="w-4 h-4 text-terracotta shrink-0" />
                  {t("Fact card: Dry purification replaces washing here", "Kad fakta: Tayamum menggantikan mandi dalam situasi ini")}
                </div>
                {waterItem.wrongNote && (
                  <p className="leading-relaxed text-ink">{waterItem.wrongNote}</p>
                )}
                {factRight && <p className="text-olive leading-relaxed">{factRight.guidance}</p>}
                <div className="pt-1 font-mono text-[11px] text-sage break-words">
                  {t("Source:", "Sumber:")} {waterItem.source} · {waterItem.sourceRef}
                </div>
                <div className="font-mono text-[11px] text-sage break-words">
                  {t("Also see:", "Lihat juga:")} {factStep.source} · {factStep.sourceRef}
                </div>
                <div className="font-mono text-[11px] text-olive break-words">
                  {t("Review status:", "Status semakan:")} {reviewText(factStep.reviewedBy, ms)}
                </div>
                <p className="text-xs text-olive">{t("Tap the water item again to remove it, then pick the tayammum dust.", "Tekan air sekali lagi untuk membatalkan pilihan, kemudian pilih debu tayamum.")}</p>
              </div>
            )}

            <p className="text-xs font-mono text-olive" aria-live="polite">
              {kitDone
                ? t("Prep tray complete.", "Kelengkapan lengkap.")
                : `${t("Needed items selected:", "Kelengkapan diperlukan yang dipilih:")} ${
                    progress.kitIds.filter((id) => requiredKitIds.includes(id)).length
                  } / ${requiredKitIds.length}`}
            </p>

            {/* Guided Sunnah Mandi Ordering Exercise (Natural Home Death) */}
            {hasMandi && (
              <div className="pt-3 border-t border-stoneLine space-y-3">
                <h4 className="font-mono text-xs uppercase text-sage font-semibold">
                  {t("Guided ritual washing (", "Urutan mandi sunat (")}{mandiSequence.length}{t(" Steps)", " langkah)")}
                </h4>
                <p className="text-xs text-olive leading-relaxed">
                  {t("Tap the steps in the order they are done, starting with the first.", "Pilih langkah mengikut urutan, bermula dengan langkah pertama.")}
                </p>

                {progress.mandiPlaced.length > 0 && (
                  <ol className="space-y-1.5">
                    {progress.mandiPlaced.map((id, i) => {
                      const m = mandiSequence.find((x) => x.id === id)!;
                      return (
                        <li
                          key={id}
                          className="rounded-lg bg-sage-soft border border-sage/40 p-2.5 text-xs"
                        >
                          <span className="font-semibold text-sage">
                            {i + 1}. {m.title}:
                          </span>{' '}
                          <span className="text-ink">{m.detail}</span>
                          <ReviewBadge ms={ms} id={m.id} />
                        </li>
                      );
                    })}
                  </ol>
                )}

                {expectedMandi ? (
                  <>
                    <div className="space-y-2">
                      {scrambledMandi
                        .filter((m) => !progress.mandiPlaced.includes(m.id))
                        .map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleMandiTap(m.id)}
                            className="w-full min-h-[48px] text-left rounded-xl border border-stoneLine bg-parchment/60 hover:border-sage/50 p-3 text-sm text-ink leading-snug"
                          >
                            {m.title}
                          </button>
                        ))}
                    </div>
                    {mandiMisses > 0 && (
                      <p
                        role="status"
                        className="rounded-xl bg-terracotta-soft border border-terracotta/40 p-3 text-xs text-ink leading-relaxed"
                      >
                        {t("Not quite yet. That is okay, take another look at what comes first.", "Belum tepat. Cuba fikirkan langkah yang perlu didahulukan.")}
                        {mandiMisses >= 2 &&
                          ` ${t("Hint: step", "Petunjuk: langkah")} ${expectedMandi.order} ${t("is about", "berkaitan dengan")} "${expectedMandi.title}".`}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-sage font-semibold">
                    {t("Washing sequence complete. Well done.", "Urutan mandi selesai. Syabas!")}
                    Mandi order complete. Well done.
                  </p>
                )}

                {progress.mandiPlaced.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      update({ mandiPlaced: [] });
                      setMandiMisses(0);
                    }}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-xl border border-stoneLine text-xs text-olive"
                  >
                    <RotateCcw className="w-4 h-4" /> {t("Start the order again", "Ulang latihan urutan")}
                  </button>
                )}
              </div>
            )}
          </>
        )}

        {scenarioComplete && (
          <div
            role="status"
            className="rounded-xl bg-sage-soft border border-sage/40 p-3.5 space-y-2 text-sm"
          >
            <div className="flex items-center gap-2 font-semibold text-ink">
              <CheckCircle2 className="w-4 h-4 text-sage shrink-0" />
              {t("Case", "Kes")} {scenario.code} {t("complete and saved", "selesai dan disimpan")}
            </div>
            <p className="text-olive leading-relaxed">
              {t("You have finished every activity for this case.", "Anda telah menyelesaikan semua aktiviti bagi kes ini.")} {''}
              {scenario.keyShift}
            </p>
            <button
              type="button"
              onClick={replay}
              className="min-h-[44px] w-full min-[420px]:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-sage text-linen text-sm font-semibold"
            >
              <RotateCcw className="w-4 h-4" /> {t("Replay this case", "Ulang kes ini")}
            </button>
          </div>
        )}
      </section>

      <p className="text-[11px] text-olive text-center leading-relaxed px-2">
        {t('Consult a religious officer for special cases.', rawData.disclaimer)}
      </p>
      </>}
    </div>
  );
}



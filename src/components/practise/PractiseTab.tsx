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
import rawData from '@/data/scenarios.selangor.json';
import type { CaseCategory, MandiSequenceStep, PrepKitItem, Scenario } from '@/types';
import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Info, PackageCheck } from 'lucide-react';
import rawData from '@/data/scenarios.selangor.json';
import type { CaseCategory, PrepKitItem, Scenario } from '@/types';
import { deriveEssentials } from '@/lib/essentials';
import EssentialsCard from './EssentialsCard';

type PractiseScenario = Scenario & { waterMandiFactStepId?: string };
interface ReviewFlag {
  targetId: string;
  reason: string;
}

const scenarios = rawData.scenarios as unknown as PractiseScenario[];
const prepKitItems = rawData.prepKitItems as unknown as PrepKitItem[];
const mandiSequence = [...(rawData.mandiSequence as MandiSequenceStep[])].sort(
  (a, b) => a.order - b.order,
);
const reviewFlags = new Map(
  (rawData.reviewFlags as ReviewFlag[]).map((f) => [f.targetId, f.reason]),
);

// Fixed scrambled order (no randomness, so server and client render the same).
const scrambledMandi = mandiSequence.map(
  (_, i) => mandiSequence[(i * 2 + 1) % mandiSequence.length],
);

const STORAGE_KEY = 'kifayah.practise.completedScenarios';
const scenarioIds = scenarios.map((s) => s.id);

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

function ReviewBadge({ id }: { id: string }) {
  const reason = reviewFlags.get(id);
  if (!reason) return null;
  return (
    <p className="mt-1.5 flex items-start gap-1.5 rounded-lg bg-parchment border border-brass/40 p-2 text-[11px] leading-snug text-olive">
      <Flag className="w-3.5 h-3.5 text-brass shrink-0 mt-px" />
      <span>
        <span className="font-semibold text-brass">Pending team review.</span> {reason}
      </span>
    </p>
  );
}

export default function PractiseTab() {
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

  const [essentialsKey, setEssentialsKey] = useState(0);
  // Scenarios are statically imported, so derivation is synchronous; retry re-derives.
  const essentialsNodes = useMemo(() => deriveEssentials(scenarios), [essentialsKey]);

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
    <div className="space-y-5">
      {/* Intro Banner */}
      <section ref={topRef} className="rounded-2xl bg-linen border border-stoneLine p-4">
      <section className="rounded-card bg-linen shadow-soft p-4">
        <p className="font-mono text-xs uppercase tracking-wider text-brass font-medium">
          Learn Calmly Before Loss Happens
        </p>
        <h2 className="font-serif text-xl font-semibold text-ink mt-1">
          Practise Real Malaysian Scenarios
        </h2>
        <p className="text-base text-olive mt-1 leading-relaxed">
          Islam urges hastening the burial. Pick a situation below to practise the verified Selangor
          steps and preparation items. There are no scores and no &quot;Game Over&quot;.
        </p>
      </section>

      {/* Tahap Kesediaan summary */}
      <section className="rounded-2xl bg-linen border border-stoneLine p-4 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-serif text-lg font-semibold text-ink">Tahap Kesediaan</h3>
          <span className="font-mono text-xs text-olive">
            {savedCount} / {scenarios.length} completed
          </span>
        </div>
        <div
          className="h-2 rounded-full bg-parchment border border-stoneLine/70 overflow-hidden"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={scenarios.length}
          aria-valuenow={savedCount}
          aria-label="Tahap Kesediaan"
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
                  Case {s.code}: {s.title}{' '}
                  <span className="text-olive text-xs">{done ? '· Completed' : '· Not yet'}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-olive leading-relaxed">
          {savedCount === scenarios.length
            ? 'You have practised all three situations. You can replay any of them at any time.'
            : 'Take it at your own pace. A case is complete after its steps, prep tray' +
              (hasMandi ? ' and mandi order' : '') +
              ' are done. Progress is saved on this device.'}
        </p>
      </section>

      <EssentialsCard
        status="ready"
        nodes={essentialsNodes}
        onOpen={handleSelectScenario}
        onRetry={() => setEssentialsKey((k) => k + 1)}
      />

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
              className={`min-h-[64px] rounded-card border p-2.5 text-left transition-all ${
                active
                  ? 'bg-sage text-linen border-sage shadow-sm'
                  : 'bg-linen text-ink border-stoneLine hover:border-sage/50'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[11px] opacity-80">CASE {s.code}</span>
                {done && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-label="Completed" />}
              </div>
              <div className="text-xs font-semibold leading-snug mt-0.5 break-words">{s.title}</div>
              <span className="font-mono text-[11px] opacity-80">CASE {s.code}</span>
              <div className="text-sm font-semibold leading-snug mt-0.5">{s.title}</div>
            </button>
          );
        })}
      </div>

      {/* Active Scenario Decision Card */}
      <section className="rounded-2xl bg-linen border border-stoneLine p-4 space-y-4">
        <div className="rounded-xl bg-parchment p-3 text-sm text-olive border border-stoneLine/70">
      <section className="rounded-card bg-linen shadow-soft p-4 space-y-4">
        <div className="flex items-center justify-between text-xs font-mono text-olive">
          <span>{step.timeLabel}</span>
          <span>
            Step {stepIdx + 1} / {scenario.steps.length}
          </span>
        </div>

        <div className="rounded-card bg-parchment p-3 text-base text-olive border border-stoneLine/70">
          {scenario.setting}
        </div>

        {progress.stepsDone ? (
          <div className="rounded-xl bg-sage-soft border border-sage/40 p-3.5 text-sm space-y-2">
            <div className="flex items-center gap-2 font-semibold text-ink">
              <CheckCircle2 className="w-4 h-4 text-sage shrink-0" />
              All {scenario.steps.length} steps done
            </div>
            <p className="text-olive leading-relaxed">
              {scenario.keyShift} Continue with the prep tray below.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between text-xs font-mono text-olive gap-2">
              <span className="min-w-0 break-words">{step.timeLabel}</span>
              <span className="shrink-0">
                Step {progress.stepIdx + 1} / {scenario.steps.length}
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
        <div className="space-y-2.5">
          {step.choices.map((choice) => {
            const isPicked = pickedChoiceId === choice.id;
            return (
              <button
                key={choice.id}
                type="button"
                onClick={() => setPickedChoiceId(choice.id)}
                className={`w-full min-h-[48px] text-left rounded-card border p-3.5 text-base leading-snug transition-colors ${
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
            className={`rounded-card border p-3.5 space-y-2 text-base ${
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
              <span>{chosen.isCorrect ? 'Verified Step' : 'Real-Life Consequence & Fact Card'}</span>
            </div>
            <p className="leading-relaxed">{chosen.consequence}</p>
            <p className="text-olive leading-relaxed">{chosen.guidance}</p>
            <div className="pt-1 font-mono text-[11px] text-sage">
              Source: {step.source} · {step.sourceRef}
            </div>

            {stepIdx < scenario.steps.length - 1 && (
              <button
                type="button"
                onClick={() => {
                  setStepIdx((i) => i + 1);
                  setPickedChoiceId(null);
                }}
                className="mt-2 min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-card bg-sage text-linen text-base font-semibold"
              >
                <div className="flex items-center gap-2 font-semibold">
                  {chosen.isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-sage shrink-0" />
                  ) : (
                    <Info className="w-4 h-4 text-terracotta shrink-0" />
                  )}
                  <span>
                    {chosen.isCorrect ? 'Verified Step' : 'Not quite. Real-Life Consequence & Fact Card'}
                  </span>
                </div>
                <p className="leading-relaxed">{chosen.consequence}</p>
                <p className="text-olive leading-relaxed">{chosen.guidance}</p>
                <div className="pt-1 font-mono text-[11px] text-sage break-words">
                  Source: {step.source} · {step.sourceRef}
                </div>
                <div className="font-mono text-[11px] text-olive break-words">
                  Review status: {step.reviewedBy}
                </div>
                <ReviewBadge id={chosen.id} />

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
                    {isLastStep ? 'Continue to Prep Tray' : 'Next Step'}{' '}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => update({ pickedChoiceId: null })}
                    className="mt-2 min-h-[44px] w-full min-[420px]:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-terracotta text-ink text-sm font-semibold"
                  >
                    <RotateCcw className="w-4 h-4" /> Try again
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
      {/* Item-Only Pickable Mandi & Kafan Prep Tray Starter */}
      <section className="rounded-card bg-linen shadow-soft p-4 space-y-3">
        <div className="flex items-center gap-2">
          {progress.stepsDone ? (
            <PackageCheck className="w-5 h-5 text-sage shrink-0" />
          ) : (
            <Lock className="w-5 h-5 text-olive shrink-0" />
          )}
          <h3 className="font-serif text-lg font-semibold text-ink break-words">
            Prep Kit Tray ({scenario.title})
          </h3>
        </div>

        {!progress.stepsDone ? (
          <p className="text-sm text-olive leading-relaxed">
            Answer all {scenario.steps.length} steps above correctly to unlock the prep tray.
          </p>
        ) : (
          <>
            <p className="text-xs text-olive">
              Tap the items needed for this situation. Tap an item again to remove it. This is
              respectful item-only preparation with no graphic visuals.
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
                    <div className="text-[11px] text-olive mt-0.5">{item.malayName}</div>
                    {picked && (
                      <>
                        <p className="text-[11px] mt-1.5 leading-snug text-ink">
                          {isNeeded
                            ? item.purpose
                            : item.wrongNote || 'Not required for this scenario. Tap again to remove.'}
                        </p>
                        <ReviewBadge id={item.id} />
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
                  Fact Card: Tayammum replaces water mandi here
                </div>
                {waterItem.wrongNote && (
                  <p className="leading-relaxed text-ink">{waterItem.wrongNote}</p>
                )}
                {factRight && <p className="text-olive leading-relaxed">{factRight.guidance}</p>}
                <div className="pt-1 font-mono text-[11px] text-sage break-words">
                  Source: {waterItem.source} · {waterItem.sourceRef}
                </div>
                <div className="font-mono text-[11px] text-sage break-words">
                  Also see: {factStep.source} · {factStep.sourceRef}
                </div>
                <div className="font-mono text-[11px] text-olive break-words">
                  Review status: {factStep.reviewedBy}
                </div>
                <p className="text-xs text-olive">Tap the water item again to remove it, then pick the tayammum dust.</p>
              </div>
            )}

            <p className="text-xs font-mono text-olive" aria-live="polite">
              {kitDone
                ? 'Prep tray complete.'
                : `Needed items selected: ${
                    progress.kitIds.filter((id) => requiredKitIds.includes(id)).length
                  } / ${requiredKitIds.length}`}
            </p>

            {/* Guided Sunnah Mandi Ordering Exercise (Natural Home Death) */}
            {hasMandi && (
              <div className="pt-3 border-t border-stoneLine space-y-3">
                <h4 className="font-mono text-xs uppercase text-sage font-semibold">
                  Guided Sunnah Mandi Order ({mandiSequence.length} Steps)
                </h4>
                <p className="text-xs text-olive leading-relaxed">
                  Tap the steps in the order they are done, starting with the first.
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
                          <ReviewBadge id={m.id} />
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
                        Not quite yet. That is okay, take another look at what comes first.
                        {mandiMisses >= 2 &&
                          ` Hint: step ${expectedMandi.order} is about "${expectedMandi.title}".`}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-sage font-semibold">
                    Mandi order complete. Well done.
        <p className="text-base text-olive">
          Tap the items needed for this situation (respectful item-only prep — zero graphic visuals).
        </p>

        <div className="grid grid-cols-2 gap-2">
          {prepKitItems.map((item) => {
            const picked = selectedKitIds.includes(item.id);
            const isNeeded = item.requiredFor.includes(scenario.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleKitItem(item.id)}
                className={`min-h-[68px] rounded-card border p-3 text-left transition-all ${
                  picked
                    ? isNeeded
                      ? 'bg-sage-soft border-sage'
                      : 'bg-terracotta-soft border-terracotta'
                    : 'bg-parchment/60 border-stoneLine hover:border-sage/40'
                }`}
              >
                <div className="text-base font-semibold text-ink">{item.name}</div>
                <div className="text-sm text-olive mt-0.5">{item.malayName}</div>
                {picked && (
                  <p className="text-sm mt-1.5 leading-snug text-ink">
                    {isNeeded ? item.purpose : item.wrongNote || 'Not required for this scenario.'}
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
                    <RotateCcw className="w-4 h-4" /> Start the order again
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
              Case {scenario.code} complete and saved
            </div>
            <p className="text-olive leading-relaxed">
              You have finished every activity for this case. {''}
              {scenario.keyShift}
            </p>
            <button
              type="button"
              onClick={replay}
              className="min-h-[44px] w-full min-[420px]:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-sage text-linen text-sm font-semibold"
            >
              <RotateCcw className="w-4 h-4" /> Replay this case
            </button>
        {/* Guided Mandi Sequence Preview for Natural Home Death */}
        {scenario.id === 'natural-home' && (
          <div className="pt-3 border-t border-stoneLine space-y-2">
            <h4 className="font-mono text-xs uppercase text-sage font-semibold">
              Guided Sunnah Mandi Sequence (5 Steps)
            </h4>
            <ol className="space-y-1.5">
              {mandiSequence.map((m) => (
                <li
                  key={m.id}
                  className="rounded-lg bg-parchment border border-stoneLine/70 p-2.5 text-base"
                >
                  <span className="font-semibold text-sage">
                    {m.order}. {m.title}:
                  </span>{' '}
                  <span className="text-olive">{m.detail}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>

      <p className="text-[11px] text-olive text-center leading-relaxed px-2">
        {rawData.disclaimer}
      </p>
    </div>
  );
}

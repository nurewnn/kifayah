'use client';

/**
 * TAB 1: PRACTISE (Owner: Sofea · Branch: feat/practise)
 * Expand here: full branching decision walkthrough, Fact Cards,
 * respectful item-only pickable mandi & kafan prep tray, guided Sunnah mandi sequence,
 * and localStorage Tahap Kesediaan readiness summary.
 */

import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Info, PackageCheck } from 'lucide-react';
import rawData from '@/data/scenarios.selangor.json';
import type { CaseCategory, PrepKitItem, Scenario } from '@/types';
import { deriveEssentials } from '@/lib/essentials';
import EssentialsCard from './EssentialsCard';

const scenarios = rawData.scenarios as Scenario[];
const prepKitItems = rawData.prepKitItems as PrepKitItem[];
const mandiSequence = rawData.mandiSequence;

export default function PractiseTab() {
  const [selectedId, setSelectedId] = useState<CaseCategory>('natural-home');
  const [stepIdx, setStepIdx] = useState(0);
  const [pickedChoiceId, setPickedChoiceId] = useState<string | null>(null);
  const [selectedKitIds, setSelectedKitIds] = useState<string[]>([]);

  const [essentialsKey, setEssentialsKey] = useState(0);
  // Scenarios are statically imported, so derivation is synchronous; retry re-derives.
  const essentialsNodes = useMemo(() => deriveEssentials(scenarios), [essentialsKey]);

  const scenario = scenarios.find((s) => s.id === selectedId) ?? scenarios[0];
  const step = scenario.steps[stepIdx] ?? scenario.steps[0];
  const chosen = step.choices.find((c) => c.id === pickedChoiceId);

  const handleSelectScenario = (id: CaseCategory) => {
    setSelectedId(id);
    setStepIdx(0);
    setPickedChoiceId(null);
    setSelectedKitIds([]);
  };

  const toggleKitItem = (id: string) => {
    setSelectedKitIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <div className="space-y-5">
      {/* Intro Banner */}
      <section className="rounded-card bg-linen shadow-soft p-4">
        <p className="font-mono text-xs uppercase tracking-wider text-brass font-medium">
          Learn Calmly Before Loss Happens
        </p>
        <h2 className="font-serif text-xl font-semibold text-ink mt-1">
          Practise Real Malaysian Scenarios
        </h2>
        <p className="text-base text-olive mt-1 leading-relaxed">
          Islam urges hastening the burial. Pick a situation below to practise the verified Selangor
          steps and preparation items — no scores, no &quot;Game Over&quot;.
        </p>
      </section>

      <EssentialsCard
        status="ready"
        nodes={essentialsNodes}
        onOpen={handleSelectScenario}
        onRetry={() => setEssentialsKey((k) => k + 1)}
      />

      {/* 3 Scenario Pills */}
      <div className="grid grid-cols-3 gap-2">
        {scenarios.map((s) => {
          const active = s.id === scenario.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => handleSelectScenario(s.id)}
              className={`min-h-[64px] rounded-card border p-2.5 text-left transition-all ${
                active
                  ? 'bg-sage text-linen border-sage shadow-sm'
                  : 'bg-linen text-ink border-stoneLine hover:border-sage/50'
              }`}
            >
              <span className="font-mono text-[11px] opacity-80">CASE {s.code}</span>
              <div className="text-sm font-semibold leading-snug mt-0.5">{s.title}</div>
            </button>
          );
        })}
      </div>

      {/* Active Scenario Decision Card */}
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

        <h3 className="font-serif text-lg font-semibold text-ink leading-snug">{step.prompt}</h3>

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
                Next Step <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </section>

      {/* Item-Only Pickable Mandi & Kafan Prep Tray Starter */}
      <section className="rounded-card bg-linen shadow-soft p-4 space-y-3">
        <div className="flex items-center gap-2">
          <PackageCheck className="w-5 h-5 text-sage" />
          <h3 className="font-serif text-lg font-semibold text-ink">
            Prep Kit Tray ({scenario.title})
          </h3>
        </div>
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
              </button>
            );
          })}
        </div>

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
    </div>
  );
}

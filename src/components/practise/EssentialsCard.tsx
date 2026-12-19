'use client';

import type { CaseCategory, EssentialNode } from '@/types';

export interface EssentialsCardProps {
  status: 'loading' | 'ready' | 'error';
  nodes: EssentialNode[];
  onOpen: (id: CaseCategory) => void;
  onRetry: () => void;
}

const DISCLAIMER = "Mazhab Syafi'i (Malaysia) · Rujuk pegawai agama untuk kes khas.";

function Heading() {
  return (
    <h2 className="font-serif text-xl text-ink">Your next steps</h2>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section
      aria-label="Your next steps"
      className="rounded-card bg-linen p-4 shadow-soft"
    >
      <Heading />
      <div className="mt-3">{children}</div>
    </section>
  );
}

function DurationChip({ label }: { label: string }) {
  if (!label) return null;
  return (
    <span className="mt-2 inline-block rounded-pill bg-linen px-3 py-1 text-sm text-olive">
      {label}
    </span>
  );
}

function Skeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading your next steps"
      className="relative space-y-3 pl-8"
    >
      <span aria-hidden className="absolute bottom-6 left-[11px] top-6 w-px bg-stoneLine" />
      <div className="min-h-[96px] animate-pulse rounded-card bg-brass-soft" />
      <div className="min-h-[48px] animate-pulse rounded-card bg-parchment" />
      <div className="min-h-[48px] animate-pulse rounded-card bg-parchment" />
    </div>
  );
}

export default function EssentialsCard({
  status,
  nodes,
  onOpen,
  onRetry,
}: EssentialsCardProps) {
  if (status === 'loading') {
    return (
      <Shell>
        <Skeleton />
      </Shell>
    );
  }

  if (status === 'error') {
    return (
      <Shell>
        <div role="alert" className="rounded-card bg-terracotta-soft p-4">
          <p className="text-body text-ink">
            We could not load your next steps. Please try again in a moment.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 min-h-[44px] rounded-pill bg-sage px-5 text-body font-semibold text-linen transition-colors duration-calm hover:bg-sage-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            Try again
          </button>
        </div>
      </Shell>
    );
  }

  if (nodes.length === 0) {
    return (
      <Shell>
        <p className="text-body text-olive">
          Nothing to practise here yet. Please check back soon.
        </p>
        <p className="mt-3 text-sm text-olive">{DISCLAIMER}</p>
      </Shell>
    );
  }

  const visible = nodes.slice(0, 3);

  return (
    <Shell>
      <ol className="relative space-y-3 pl-8">
        <span aria-hidden className="absolute bottom-6 left-[11px] top-6 w-px bg-stoneLine" />
        {visible.map((node) => (
          <li key={node.scenarioId} className="relative">
            <span
              aria-hidden
              className={`absolute -left-8 top-1/2 h-[22px] w-[22px] -translate-y-1/2 rounded-pill border-2 bg-linen ${
                node.primary ? 'border-brass' : 'border-stoneLine'
              }`}
            />
            {node.primary ? (
              <button
                type="button"
                onClick={() => onOpen(node.scenarioId)}
                className="min-h-[48px] w-full rounded-card bg-brass-soft p-4 text-left shadow-soft transition-colors duration-calm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
              >
                <span className="block font-serif text-lg text-ink">{node.title}</span>
                <DurationChip label={node.durationLabel} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpen(node.scenarioId)}
                className="flex min-h-[48px] w-full flex-wrap items-center gap-2 rounded-card border border-stoneLine bg-linen px-4 py-3 text-left transition-colors duration-calm hover:bg-parchment focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
              >
                <span className="text-body text-ink">{node.title}</span>
                {node.durationLabel ? (
                  <span className="rounded-pill bg-parchment px-3 py-1 text-sm text-olive">
                    {node.durationLabel}
                  </span>
                ) : null}
              </button>
            )}
          </li>
        ))}
      </ol>
    </Shell>
  );
}

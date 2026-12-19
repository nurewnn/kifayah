'use client';

import { useState } from 'react';
import { BookOpen, ClipboardCheck, MessageSquareText, ShieldCheck } from 'lucide-react';
import type { TabId } from '@/types';
import PractiseTab from '@/components/practise/PractiseTab';
import QuickGuideTab from '@/components/quick-guide/QuickGuideTab';
import TanyaTab from '@/components/chat/TanyaTab';

const TABS: { id: TabId; label: string; sub: string; icon: typeof BookOpen }[] = [
  { id: 'practise', label: 'Practise', sub: 'Simulations & Kit', icon: BookOpen },
  { id: 'quick-guide', label: 'Quick Guide', sub: 'Real-Life Steps', icon: ClipboardCheck },
  { id: 'tanya', label: 'Tanya Kifayah', sub: 'Agentic Q&A', icon: MessageSquareText },
];

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<TabId>('practise');

  return (
    <div className="min-h-screen flex flex-col max-w-xl mx-auto bg-parchment shadow-sm sm:border-x sm:border-stoneLine">
      {/* Top Calm Sanctuary Header */}
      <header className="sticky top-0 z-30 bg-parchment/95 backdrop-blur border-b border-stoneLine px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="font-serif text-2xl font-semibold tracking-tight text-sage leading-none">
              Kifayah
            </h1>
            <p className="text-xs text-olive mt-0.5">Ready before it happens</p>
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sage-soft border border-sage/20 text-sage font-mono text-xs font-medium">
            <span className="w-2 h-2 rounded-full bg-sage" />
            Selangor · JAIS
          </div>
        </div>
      </header>

      {/* Active Tab Content */}
      <main className="flex-1 px-4 pt-4 pb-28">
        {activeTab === 'practise' && <PractiseTab />}
        {activeTab === 'quick-guide' && <QuickGuideTab />}
        {activeTab === 'tanya' && <TanyaTab />}

        {/* Permanent Mazhab & Adab Reassurance Footer */}
        <footer className="mt-8 pt-4 border-t border-stoneLine text-xs text-olive flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-sage shrink-0 mt-0.5" />
          <p>
            <span className="font-semibold text-ink">Mazhab Syafi&apos;i (Malaysia)</span> · Verified
            against Malaysian authorities (JPN, PDRM, KKM, JAIS, Pejabat Mufti WP).{' '}
            <span className="italic">Rujuk pegawai agama untuk kes khas.</span>
          </p>
        </footer>
      </main>

      {/* Sticky Phone-First Bottom Navigation (>=48px tap targets) */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 left-0 right-0 z-40 max-w-xl mx-auto bg-linen/95 backdrop-blur border-t border-stoneLine px-2 py-2"
      >
        <div className="grid grid-cols-3 gap-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-0.5 px-2 transition-colors ${
                  active
                    ? 'bg-sage text-linen font-semibold'
                    : 'text-olive hover:bg-parchment active:bg-stoneLine/40'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-xs leading-tight">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

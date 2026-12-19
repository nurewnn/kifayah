'use client';

import { useEffect, useState } from 'react';
import { BookOpen, ClipboardCheck, MessageSquareText, ShieldCheck } from 'lucide-react';
import type { TabId } from '@/types';
import PractiseTab from '@/components/practise/PractiseTab';
import QuickGuideTab from '@/components/quick-guide/QuickGuideTab';
import TanyaTab from '@/components/chat/TanyaTab';
import BottomNav from '@/components/shell/BottomNav';
import SplashScreen from '@/components/shell/SplashScreen';
import { markSplashShown, shouldShowSplash } from '@/lib/splash-gate';

const TABS: { id: TabId; label: string; icon: typeof BookOpen }[] = [
  { id: 'practise', label: 'Practise', icon: BookOpen },
  { id: 'quick-guide', label: 'Quick Guide', icon: ClipboardCheck },
  { id: 'tanya', label: 'Tanya Kifayah', icon: MessageSquareText },
];

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<TabId>('practise');
  // Decided after mount so server and first client render match.
  const [showSplash, setShowSplash] = useState(false);

  useEffect(() => {
    try {
      setShowSplash(shouldShowSplash(window.sessionStorage));
    } catch {
      setShowSplash(false);
    }
  }, []);

  const handleSplashDone = () => {
    try {
      markSplashShown(window.sessionStorage);
    } catch {
      // Storage unavailable: nothing to record.
    }
    setShowSplash(false);
  };

  return (
    <>
      {showSplash && <SplashScreen onDone={handleSplashDone} />}
      <div className="min-h-screen flex flex-col max-w-xl mx-auto bg-parchment sm:border-x sm:border-stoneLine">
        <header className="sticky top-0 z-20 bg-parchment/95 backdrop-blur border-b border-stoneLine px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="font-serif text-2xl font-semibold tracking-tight text-sage leading-none">
                Kifayah
              </h1>
              <p className="text-base text-olive mt-1">Ready before it happens</p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-pill bg-sage-soft border border-sage/20 text-sage text-sm font-medium">
              <span aria-hidden="true" className="w-2 h-2 rounded-full bg-sage" />
              Selangor · JAIS
            </span>
          </div>
        </header>

        <main className="flex-1 px-4 pt-4 pb-32 text-base">
          <div key={activeTab} className="fade-in">
            {activeTab === 'practise' && <PractiseTab />}
            {activeTab === 'quick-guide' && <QuickGuideTab />}
            {activeTab === 'tanya' && <TanyaTab />}
          </div>

          <footer className="mt-8 pt-4 border-t border-stoneLine text-sm text-olive flex items-start gap-2">
            <ShieldCheck aria-hidden="true" className="w-4 h-4 text-sage shrink-0 mt-1" />
            <p>Mazhab Syafi&apos;i (Malaysia) · Rujuk pegawai agama untuk kes khas.</p>
          </footer>
        </main>

        <BottomNav tabs={TABS} active={activeTab} onSelect={setActiveTab} />
      </div>
    </>
  );
}

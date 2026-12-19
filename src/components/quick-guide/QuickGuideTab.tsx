'use client';

/**
 * TAB 2: QUICK GUIDE (Owner: Jiah · Branch: feat/quick-guide)
 * Calm action companion: situation picker, document thumbnails, timeline of
 * phases, tick persistence (localStorage), and sharing as a formatted
 * WhatsApp message or a PDF. All facts come from quick-guide.selangor.json.
 */

import { Fragment, useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  Footprints,
  Copy,
  Download,
  Droplets,
  Flame,
  Home,
  Landmark,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Send,
  Stethoscope,
} from 'lucide-react';
import rawGuide from '@/data/quick-guide.selangor.json';
import type { CaseCategory, QuickGuideCase } from '@/types';
import NearbyPlaces from './NearbyPlaces';

const guides = rawGuide.guides as QuickGuideCase[];
type GuideText = Pick<QuickGuideCase, 'title' | 'leadAgency' | 'purificationRule' | 'documentsToPack' | 'actionSteps'>;
const msGuides = rawGuide.translations.ms as Record<CaseCategory, GuideText>;
const STORAGE_KEY = 'kifayah_quick_guide_ticks_v1';
const CONTACT_KEY = 'kifayah_quick_guide_contact_v1';
const LANG_KEY = 'kifayah_quick_guide_lang_v1';
type Lang = 'en' | 'ms';

const CASE_META: Record<CaseCategory, { label: string; msLabel: string; icon: typeof Home }> = {
  'natural-home': { label: 'At home', msLabel: 'Di rumah', icon: Home },
  'infectious-covid': { label: 'Infectious', msLabel: 'Berjangkit', icon: Stethoscope },
  'fire-rentung': { label: 'Fire', msLabel: 'Kebakaran', icon: Flame },
};

// Malaysia has no separate death hotline: MyGOV says to call 999 to have a death at home
// confirmed (999 connects to the ambulance, police and fire services). A hospital death is
// confirmed by the hospital, so no call button is shown for it.
const CALL_LABEL: Record<CaseCategory, { en: string; ms: string } | null> = {
  'natural-home': { en: 'Death at home? Call 999 to have it confirmed', ms: 'Kematian di rumah? Hubungi 999 untuk pengesahan' },
  'infectious-covid': null,
  'fire-rentung': { en: 'Fire? Call 999 for Fire and Rescue and the police', ms: 'Kebakaran? Hubungi 999 untuk Bomba dan polis' },
};

/* ---------- Document thumbnails (plain inline SVG, no imagery of the deceased) ---------- */

type DocKind = 'id' | 'book' | 'letter' | 'form';

function docKind(text: string): DocKind {
  if (/mykad|\bics?\b/i.test(text)) return 'id';
  if (/medical book|records/i.test(text)) return 'book';
  if (/letter|certification|confirmation/i.test(text)) return 'letter';
  return 'form';
}

function DocThumb({ kind }: { kind: DocKind }) {
  const common = { width: 44, height: 56, viewBox: '0 0 44 56', 'aria-hidden': true } as const;
  if (kind === 'id') {
    return (
      <svg {...common}>
        <rect x="1.5" y="13" width="41" height="30" rx="4" fill="#FFFDF9" stroke="#A6783C" strokeWidth="1.5" />
        <rect x="1.5" y="13" width="41" height="6" rx="3" fill="#A6783C" />
        <circle cx="13" cy="29" r="4.5" fill="#E7F0EC" stroke="#1E4D3B" strokeWidth="1.2" />
        <path d="M6 40c1.5-5 10.5-5 14 0" fill="#E7F0EC" stroke="#1E4D3B" strokeWidth="1.2" />
        <rect x="24" y="25" width="14" height="2.2" rx="1" fill="#1E4D3B" opacity=".7" />
        <rect x="24" y="30" width="11" height="2.2" rx="1" fill="#1E4D3B" opacity=".35" />
        <rect x="24" y="35" width="13" height="2.2" rx="1" fill="#1E4D3B" opacity=".35" />
      </svg>
    );
  }
  if (kind === 'book') {
    return (
      <svg {...common}>
        <rect x="6" y="6" width="32" height="44" rx="3" fill="#1E4D3B" />
        <rect x="9" y="6" width="2.5" height="44" fill="#143629" />
        <rect x="15" y="15" width="18" height="14" rx="2" fill="#F6EFE1" />
        <path d="M24 17.5v9M19.5 22h9" stroke="#9E5035" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="15" y="35" width="18" height="2.2" rx="1" fill="#F6EFE1" opacity=".7" />
        <rect x="15" y="40" width="12" height="2.2" rx="1" fill="#F6EFE1" opacity=".45" />
      </svg>
    );
  }
  if (kind === 'letter') {
    return (
      <svg {...common}>
        <path d="M8 4h21l8 8v40H8z" fill="#FFFDF9" stroke="#1E4D3B" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M29 4v8h8" fill="#E7F0EC" stroke="#1E4D3B" strokeWidth="1.5" strokeLinejoin="round" />
        <rect x="13" y="18" width="20" height="2.2" rx="1" fill="#1E4D3B" opacity=".6" />
        <rect x="13" y="24" width="16" height="2.2" rx="1" fill="#1E4D3B" opacity=".3" />
        <rect x="13" y="30" width="20" height="2.2" rx="1" fill="#1E4D3B" opacity=".3" />
        <circle cx="29" cy="43" r="4.5" fill="none" stroke="#A6783C" strokeWidth="1.5" />
        <path d="M27 43l1.6 1.6L31.2 41" fill="none" stroke="#A6783C" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="6" y="4" width="32" height="48" rx="3" fill="#FFFDF9" stroke="#9E5035" strokeWidth="1.5" />
      <rect x="6" y="4" width="32" height="9" rx="3" fill="#9E5035" />
      <rect x="11" y="19" width="22" height="2.2" rx="1" fill="#1A2421" opacity=".5" />
      <rect x="11" y="26" width="9" height="6" rx="1.2" fill="none" stroke="#9E5035" strokeWidth="1.2" />
      <rect x="23" y="26" width="10" height="6" rx="1.2" fill="none" stroke="#9E5035" strokeWidth="1.2" />
      <rect x="11" y="37" width="22" height="2.2" rx="1" fill="#1A2421" opacity=".3" />
      <rect x="11" y="42" width="14" height="2.2" rx="1" fill="#1A2421" opacity=".3" />
    </svg>
  );
}

/* ---------- Formatting for WhatsApp / PDF ---------- */

const escHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Renders WhatsApp-style *bold* and _italic_ markers for the on-screen preview.
function renderInline(line: string) {
  return line.split(/(\*[^*]+\*|_[^_]+_)/g).map((part, i) => {
    if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) {
      return <strong key={i}>{part.slice(1, -1)}</strong>;
    }
    if (part.length > 2 && part.startsWith('_') && part.endsWith('_')) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export default function QuickGuideTab() {
  const [selectedId, setSelectedId] = useState<CaseCategory>('natural-home');
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [openOverride, setOpenOverride] = useState<Record<string, boolean>>({});
  const [contact, setContact] = useState({ name: '', phone: '' });
  const [view, setView] = useState<'checklist' | 'guide'>('checklist');
  const [guideIdx, setGuideIdx] = useState<Record<string, number>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [lang, setLang] = useState<Lang>('en');
  const ms = lang === 'ms';
  const t = (en: string, my: string) => (ms ? my : en);
  const changeLang = (next: Lang) => {
    setLang(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setChecked(JSON.parse(saved));
      const savedContact = localStorage.getItem(CONTACT_KEY);
      if (savedContact) setContact(JSON.parse(savedContact));
      if (localStorage.getItem(LANG_KEY) === 'ms') setLang('ms');
    } catch {
      // Ignore storage errors in private browsing
    }
  }, []);

  // Tick keys always come from the English text, so ticks stay when the language changes.
  const baseGuide = guides.find((g) => g.id === selectedId) ?? guides[0];
  const guide: QuickGuideCase = ms ? { ...baseGuide, ...msGuides[baseGuide.id] } : baseGuide;
  const agencies = guide.leadAgency.split(/\s*→\s*/).filter(Boolean);
  const docKey = (i: number) => `${baseGuide.id}:doc:${baseGuide.documentsToPack[i]}`;
  const stepKey = (pi: number, ii: number) => `${baseGuide.id}:step:${baseGuide.actionSteps[pi].items[ii]}`;

  // Progress, derived from the checked keys (no extra stored state).
  const docKeys = guide.documentsToPack.map((_, i) => docKey(i));
  const phaseKeys = guide.actionSteps.map((p, pi) => p.items.map((_, ii) => stepKey(pi, ii)));
  const allKeys = [...docKeys, ...phaseKeys.flat()];
  const doneCount = allKeys.filter((k) => checked[k]).length;
  const percent = allKeys.length ? Math.round((doneCount / allKeys.length) * 100) : 0;
  const allDone = allKeys.length > 0 && doneCount === allKeys.length;
  const docsDone = docKeys.filter((k) => checked[k]).length;

  const currentPhaseIdx = phaseKeys.findIndex((keys) => keys.some((k) => !checked[k]));
  const isPhaseOpen = (idx: number) => {
    const k = `${guide.id}:${idx}`;
    return k in openOverride ? openOverride[k] : idx === currentPhaseIdx;
  };
  const togglePhase = (idx: number) =>
    setOpenOverride((prev) => ({ ...prev, [`${guide.id}:${idx}`]: !isPhaseOpen(idx) }));

  const persist = (next: Record<string, boolean>) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 2600);
  };

  const setItem = (key: string, value: boolean) => {
    const next = { ...checked, [key]: value };
    setChecked(next);
    persist(next);
    if (value) {
      try {
        navigator.vibrate?.(15);
      } catch {
        // Vibration not supported
      }
      const phaseIdx = phaseKeys.findIndex((keys) => keys.includes(key));
      if (phaseIdx >= 0 && phaseKeys[phaseIdx].every((k) => next[k])) {
        showToast(`${t('Stage complete', 'Peringkat selesai')}: ${guide.actionSteps[phaseIdx].phase.replace(/^\d+\.\s*/, '')}`);
      } else if (docKeys.includes(key) && docKeys.every((k) => next[k])) {
        showToast(t('All documents ready', 'Semua dokumen sedia'));
      }
    }
  };

  const toggleItem = (key: string) => setItem(key, !checked[key]);

  // "Guide me" mode: one card at a time (documents first, then each step).
  const cards = [
    { kind: 'docs' as const, label: t('Before you go', 'Sebelum pergi'), text: t('Gather these documents', 'Kumpulkan dokumen ini') },
    ...guide.actionSteps.flatMap((phase, pi) =>
      phase.items.map((item, ii) => ({
        kind: 'step' as const,
        label: phase.phase.replace(/^\d+\.\s*/, ''),
        text: item,
        key: stepKey(pi, ii),
      })),
    ),
  ];
  const firstOpenCard = cards.findIndex((c) =>
    c.kind === 'docs' ? docKeys.some((k) => !checked[k]) : !checked[c.key],
  );
  const cardIdx = Math.min(guideIdx[guide.id] ?? Math.max(firstOpenCard, 0), cards.length - 1);
  const card = cards[cardIdx];
  const goCard = (i: number) => setGuideIdx((prev) => ({ ...prev, [guide.id]: Math.max(0, Math.min(i, cards.length - 1)) }));
  const cardDone = (i: number) => {
    const c = cards[i];
    return c.kind === 'docs' ? docKeys.every((k) => checked[k]) : !!checked[c.key];
  };
  const doneAndNext = () => {
    if (card.kind === 'step') setItem(card.key, true);
    if (cardIdx < cards.length - 1) goCard(cardIdx + 1);
  };

  const contactKey = (i: number) => `${guide.id}:contact:${i}`;

  const updateContact = (field: 'name' | 'phone', value: string) => {
    setContact((prev) => {
      const next = { ...prev, [field]: value };
      try {
        localStorage.setItem(CONTACT_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };
  const contactLine = [contact.name.trim(), contact.phone.trim()].filter(Boolean).join(' · ');
  const telHref = contact.phone.replace(/[^\d+]/g, '');

  const resetProgress = () => {
    const next = { ...checked };
    allKeys.forEach((k) => delete next[k]);
    agencies.forEach((_, i) => delete next[contactKey(i)]);
    setChecked(next);
    setOpenOverride({});
    setGuideIdx((prev) => ({ ...prev, [guide.id]: 0 }));
    persist(next);
  };

  const mark = (key: string) => (checked[key] ? '✅' : '⬜');

  // WhatsApp message: bold headings, one item per line, ticks reflect progress.
  const buildChecklistText = () =>
    [
      `*KIFAYAH · ${t('Quick Guide', 'Panduan Pantas')}*`,
      `*${guide.title}* (Selangor)`,
      '',
      `*${t('Who to contact', 'Siapa perlu dihubungi')}*`,
      agencies.join(' → '),
      ...(contactLine ? [`${t('Mosque contact', 'Hubungan masjid')}: ${contactLine}`] : []),
      '',
      `*${t('Washing the body', 'Mandi jenazah')}*`,
      guide.purificationRule,
      '',
      `*${t('Documents to pack', 'Dokumen untuk dibawa')}* (${docsDone}/${docKeys.length})`,
      ...guide.documentsToPack.map((d, i) => `${mark(docKey(i))} ${d}`),
      '',
      ...guide.actionSteps.flatMap((phase, pi) => [
        `*${phase.phase}*`,
        ...phase.items.map((i, ii) => `${mark(stepKey(pi, ii))} ${i}`),
        '',
      ]),
      `${t('Progress', 'Kemajuan')}: ${doneCount}/${allKeys.length} (${percent}%)`,
    ].join('\n');

  const handleCopyWhatsApp = async () => {
    try {
      await navigator.clipboard.writeText(buildChecklistText());
      setCopyFailed(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
  };

  // WhatsApp cannot be told which chat to use or to send silently, so this opens
  // it with the text pre-filled and the user picks the family group.
  const handleSendWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(buildChecklistText())}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // Telegram share link: opens Telegram with the message ready; the user picks the chat.
  // Telegram does not read WhatsApp's *bold* / _italic_ markers, so they are removed.
  const handleSendTelegram = () => {
    const plain = buildChecklistText().replace(/\*([^*\n]+)\*/g, '$1').replace(/(^|\s)_([^_\n]+)_(?=\s|$)/g, '$1$2');
    const url = `https://t.me/share/url?url=${encodeURIComponent(window.location.origin)}&text=${encodeURIComponent(plain)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // Save as PDF: prints from a hidden iframe; the user picks "Save as PDF" in the dialog.
  const handleSavePdf = () => {
    const box = (key: string) => (checked[key] ? '<span class="bx on">&#10003;</span>' : '<span class="bx"></span>');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Kifayah ${t('Quick Guide', 'Panduan Pantas')} - ${escHtml(guide.title)}</title>
<style>
@page{size:A4;margin:14mm}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:15px/1.5 Georgia,serif;color:#1A2421;margin:0}
.hd{background:#1E4D3B;color:#FFFDF9;padding:18px 20px;border-radius:10px}
.hd small{letter-spacing:.14em;text-transform:uppercase;color:#E9C98F;font:600 11px Arial,sans-serif}
.hd h1{margin:4px 0 0;font-size:24px}
.hd p{margin:4px 0 0;font-size:13px;opacity:.85}
.note{margin:14px 0;padding:10px 14px;border-left:4px solid #A6783C;background:#F6EFE1;border-radius:4px}
h2{font-size:14px;letter-spacing:.06em;text-transform:uppercase;color:#1E4D3B;border-bottom:1px solid #E3DDD0;padding-bottom:4px;margin:20px 0 8px}
ul{list-style:none;margin:0;padding:0}
li{display:flex;gap:10px;align-items:flex-start;margin:6px 0;break-inside:avoid}
.bx{flex:none;width:16px;height:16px;border:1.5px solid #56645F;border-radius:4px;margin-top:3px;text-align:center;font:700 12px/14px Arial}
.bx.on{background:#1E4D3B;border-color:#1E4D3B;color:#fff}
</style></head><body>
<div class="hd"><small>Kifayah &middot; ${t('Quick Guide', 'Panduan Pantas')}</small><h1>${escHtml(guide.title)}</h1><p>Selangor &middot; ${escHtml(agencies.join(' → '))}</p></div>
<div class="note"><b>${t('Washing the body', 'Mandi jenazah')}:</b> ${escHtml(guide.purificationRule)}</div>
<h2>${t('Documents to pack', 'Dokumen untuk dibawa')} (${docsDone}/${docKeys.length})</h2>
<ul>${guide.documentsToPack.map((d, i) => `<li>${box(docKey(i))}<span>${escHtml(d)}</span></li>`).join('')}</ul>
${guide.actionSteps
  .map(
    (p, pi) =>
      `<h2>${escHtml(p.phase)}</h2><ul>${p.items
        .map((i, ii) => `<li>${box(stepKey(pi, ii))}<span>${escHtml(i)}</span></li>`)
        .join('')}</ul>`,
  )
  .join('')}
</body></html>`;
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden';
    frame.srcdoc = html;
    frame.onload = () => {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
      setTimeout(() => frame.remove(), 1500);
    };
    document.body.appendChild(frame);
  };

  const ringStyle = { strokeDasharray: `${percent} 100` };

  return (
    <div className="space-y-5" lang={lang}>
      {/* LANGUAGE (same style as the Practise tab) */}
      <div role="group" aria-label={t('Language', 'Bahasa')} className="flex gap-2">
        {(['en', 'ms'] as const).map((value) => (
          <button
            type="button"
            key={value}
            lang={value}
            aria-pressed={lang === value}
            onClick={() => changeLang(value)}
            className={`rounded-xl border px-4 py-2 min-h-[44px] ${lang === value ? 'bg-sage text-linen' : 'bg-linen text-ink'}`}
          >
            {value === 'ms' ? 'Bahasa Melayu' : 'English'}
          </button>
        ))}
      </div>
      <style>{'@keyframes fadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}'}</style>
      {/* HERO: situation + progress */}
      <section className="rounded-3xl bg-sage text-linen p-5 space-y-4 shadow-sm" aria-live="polite">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-xs uppercase tracking-wider text-brass-soft/80">
              {t('Action Companion', 'Teman Tindakan')}
            </p>
            <h2 className="font-serif text-2xl font-semibold leading-tight mt-1">{guide.title}</h2>
            <p className="inline-flex items-center gap-1 mt-2 text-sm text-linen/80">
              <MapPin className="w-4 h-4" /> Selangor
            </p>
            <p className="mt-2 text-base text-linen/90 leading-snug">
              {t('Take a breath. Follow the steps in order and tick them off as you go.', 'Tarik nafas. Ikut langkah mengikut turutan dan tandakan setiap satu.')}
            </p>
          </div>
          <div className="relative w-[72px] h-[72px] shrink-0">
            <svg viewBox="0 0 36 36" className="w-[72px] h-[72px] -rotate-90" aria-hidden>
              <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3" stroke="#143629" />
              <circle
                cx="18"
                cy="18"
                r="15.5"
                fill="none"
                strokeWidth="3"
                strokeLinecap="round"
                pathLength={100}
                style={ringStyle}
                stroke="#E9C98F"
                className="motion-safe:transition-all motion-safe:duration-500"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center font-mono text-base font-semibold">
              {percent}%
            </span>
          </div>
        </div>

        {CALL_LABEL[guide.id] && (
          <a
            href="tel:999"
            className="w-full min-h-[48px] rounded-xl bg-terracotta text-linen text-base font-semibold flex items-center justify-center gap-2 px-3 text-center leading-tight hover:opacity-90 motion-safe:transition-opacity"
          >
            <Phone className="w-5 h-5 shrink-0" />
            {ms ? CALL_LABEL[guide.id]?.ms : CALL_LABEL[guide.id]?.en}
          </a>
        )}

        <div className="grid grid-cols-3 gap-2" role="tablist" aria-label={t('Situation', 'Situasi')}>
          {guides.map((g) => {
            const active = g.id === guide.id;
            const meta = CASE_META[g.id];
            const Icon = meta.icon;
            return (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedId(g.id)}
                className={`min-h-[64px] rounded-2xl px-2 py-2 flex flex-col items-center justify-center gap-1 text-base font-semibold motion-safe:transition-all motion-safe:duration-200 active:scale-[0.98] ${
                  active
                    ? 'bg-linen text-sage shadow'
                    : 'bg-sage-dark/60 text-linen/90 hover:bg-sage-dark'
                }`}
              >
                <Icon className="w-5 h-5" />
                {ms ? meta.msLabel : meta.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 text-base">
          <p className="leading-snug">
            {allDone
              ? t('All ticked. May Allah ease this for your family.', 'Semua sudah ditanda. Semoga Allah permudahkan urusan keluarga anda.')
              : `${doneCount} ${t('of', 'daripada')} ${allKeys.length} ${t('done', 'selesai')}${
                  currentPhaseIdx >= 0 ? ` · ${t('Next', 'Seterusnya')}: ${guide.actionSteps[currentPhaseIdx].phase}` : ''
                }`}
          </p>
          {doneCount > 0 && (
            <button
              type="button"
              onClick={resetProgress}
              aria-label={t('Reset progress for this situation', 'Set semula kemajuan situasi ini')}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-sage-dark/60 flex items-center justify-center hover:bg-sage-dark motion-safe:transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </section>

      {/* WHO TO CALL: route chips */}
      <section className="rounded-2xl bg-linen border border-stoneLine p-4 space-y-3">
        <h3 className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-brass font-semibold">
          <Landmark className="w-4 h-4" /> {t('Who to contact, in order', 'Siapa perlu dihubungi, ikut turutan')}
        </h3>
        <p className="text-sm text-olive -mt-1">{t('Tap each one once you have contacted them.', 'Tekan setiap satu selepas anda menghubungi mereka.')}</p>
        <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-2">
          {agencies.map((a, i) => (
            <Fragment key={`${a}-${i}`}>
              <li>
                <button
                  type="button"
                  onClick={() => toggleItem(contactKey(i))}
                  aria-pressed={!!checked[contactKey(i)]}
                  className={`min-h-[40px] inline-flex items-center gap-2 rounded-full border pl-1.5 pr-3 py-1 text-base text-left motion-safe:transition-all motion-safe:duration-200 active:scale-[0.97] ${
                    checked[contactKey(i)]
                      ? 'bg-sage-soft border-sage/40 text-olive line-through'
                      : 'bg-brass-soft border-brass/30 text-ink hover:border-brass'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full text-linen font-mono text-xs font-semibold flex items-center justify-center ${
                      checked[contactKey(i)] ? 'bg-sage' : 'bg-brass'
                    }`}
                  >
                    {checked[contactKey(i)] ? <Check className="w-3.5 h-3.5" /> : i + 1}
                  </span>
                  {a}
                </button>
              </li>
              {i < agencies.length - 1 && (
                <span aria-hidden className="text-brass">
                  →
                </span>
              )}
            </Fragment>
          ))}
        </ol>
        <div className="flex items-start gap-3 rounded-xl bg-terracotta-soft border border-terracotta/20 p-3">
          <Droplets className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
          <p className="text-base text-ink leading-snug">{guide.purificationRule}</p>
        </div>
      </section>

      {/* VIEW TOGGLE */}
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-parchment border border-stoneLine p-1" role="tablist" aria-label={t('View', 'Paparan')}>
        {([
          { id: 'checklist', label: t('Full checklist', 'Senarai penuh'), icon: ListChecks },
          { id: 'guide', label: t('Guide me', 'Bimbing saya'), icon: Footprints },
        ] as const).map((v) => {
          const Icon = v.icon;
          const active = view === v.id;
          return (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setView(v.id)}
              className={`min-h-[48px] rounded-xl flex items-center justify-center gap-2 text-base font-semibold motion-safe:transition-all motion-safe:duration-200 ${
                active ? 'bg-sage text-linen shadow-sm' : 'text-ink hover:bg-linen'
              }`}
            >
              <Icon className="w-5 h-5" />
              {v.label}
            </button>
          );
        })}
      </div>

      {view === 'guide' && (
        <section className="rounded-3xl bg-linen border-2 border-brass/60 p-5 space-y-4 shadow-sm" aria-live="polite">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-xs uppercase tracking-wider text-brass font-semibold">
              {t('Card', 'Kad')} {cardIdx + 1} {t('of', 'daripada')} {cards.length} · {card.label}
            </p>
            {cardDone(cardIdx) && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sage-soft text-sage text-sm font-semibold px-2 py-0.5">
                <Check className="w-4 h-4" /> {t('Done', 'Selesai')}
              </span>
            )}
          </div>

          <p key={`${guide.id}-${cardIdx}`} className="font-serif text-2xl leading-snug text-ink motion-safe:animate-[fadeIn_.25s_ease-out]">
            {card.text}
          </p>

          {card.kind === 'docs' && (
            <ul className="space-y-1.5">
              {guide.documentsToPack.map((doc, di) => {
                const key = docKey(di);
                const isDone = !!checked[key];
                return (
                  <li key={doc}>
                    <button
                      type="button"
                      onClick={() => toggleItem(key)}
                      aria-pressed={isDone}
                      className={`w-full min-h-[48px] flex items-start gap-3 text-left text-base rounded-xl px-2 py-2 motion-safe:transition-colors ${
                        isDone ? 'bg-sage-soft' : 'bg-parchment hover:bg-brass-soft'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 ${
                          isDone ? 'bg-sage border-sage text-linen' : 'border-olive/50 bg-linen'
                        }`}
                      >
                        {isDone && <Check className="w-4 h-4" />}
                      </span>
                      <span className={`leading-snug ${isDone ? 'line-through text-olive' : 'text-ink'}`}>{doc}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => goCard(cardIdx - 1)}
              disabled={cardIdx === 0}
              aria-label={t('Previous card', 'Kad sebelum')}
              className="min-w-[48px] min-h-[52px] rounded-xl border border-stoneLine bg-parchment text-ink flex items-center justify-center disabled:opacity-40"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={doneAndNext}
              className="flex-1 min-h-[52px] rounded-xl bg-sage text-linen text-base font-semibold flex items-center justify-center gap-2 hover:bg-sage-dark motion-safe:transition-colors"
            >
              {card.kind === 'docs'
                ? t('Next step', 'Langkah seterusnya')
                : cardIdx === cards.length - 1
                  ? t('Mark done', 'Tanda selesai')
                  : t('Done, next step', 'Selesai, seterusnya')}
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-wrap justify-center gap-1.5" aria-label={t('Jump to a card', 'Pergi ke kad')}>
            {cards.map((c, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goCard(i)}
                aria-label={`${t('Card', 'Kad')} ${i + 1}: ${c.text}`}
                aria-current={i === cardIdx}
                className="w-6 h-6 flex items-center justify-center"
              >
                <span
                  className={`block rounded-full motion-safe:transition-all ${
                    i === cardIdx ? 'w-3.5 h-3.5 bg-brass' : cardDone(i) ? 'w-2.5 h-2.5 bg-sage' : 'w-2.5 h-2.5 bg-stoneLine'
                  }`}
                />
              </button>
            ))}
          </div>
        </section>
      )}

      {view === 'checklist' && (
      <>
      {/* DOCUMENTS: thumbnail cards */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between px-1">
          <h3 className="font-serif text-xl font-semibold text-ink">{t('Documents to pack', 'Dokumen untuk dibawa')}</h3>
          <span className="font-mono text-sm text-olive">
            {docsDone}/{docKeys.length}
          </span>
        </div>
        <ul className="space-y-2">
          {guide.documentsToPack.map((doc, di) => {
            const key = docKey(di);
            const isDone = !!checked[key];
            return (
              <li key={doc}>
                <button
                  type="button"
                  onClick={() => toggleItem(key)}
                  aria-pressed={isDone}
                  className={`w-full min-h-[72px] flex items-center gap-3 text-left rounded-2xl border p-3 motion-safe:transition-all motion-safe:duration-200 active:scale-[0.99] ${
                    isDone ? 'bg-sage-soft border-sage/40' : 'bg-linen border-stoneLine hover:border-brass/50'
                  }`}
                >
                  <span
                    className={`relative shrink-0 w-14 h-16 rounded-xl flex items-center justify-center ${
                      isDone ? 'bg-linen' : 'bg-parchment'
                    }`}
                  >
                    <DocThumb kind={docKind(baseGuide.documentsToPack[di])} />
                    {isDone && (
                      <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-sage text-linen flex items-center justify-center">
                        <Check className="w-4 h-4" />
                      </span>
                    )}
                  </span>
                  <span className={`flex-1 text-base leading-snug ${isDone ? 'text-olive line-through' : 'text-ink'}`}>
                    {doc}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* TIMELINE */}
      <section className="space-y-3">
        <h3 className="font-serif text-xl font-semibold text-ink px-1">{t('Step by step', 'Langkah demi langkah')}</h3>
        <ol className="relative space-y-3">
          {guide.actionSteps.map((phase, idx) => {
            const keys = phaseKeys[idx];
            const done = keys.filter((k) => checked[k]).length;
            const complete = done === keys.length;
            const open = isPhaseOpen(idx);
            const isCurrent = idx === currentPhaseIdx;
            const last = idx === guide.actionSteps.length - 1;
            return (
              <li key={phase.phase} className="relative pl-12">
                {!last && (
                  <span
                    aria-hidden
                    className={`absolute left-[17px] top-9 bottom-[-12px] w-0.5 ${
                      complete ? 'bg-sage' : 'bg-stoneLine'
                    }`}
                  />
                )}
                <span
                  className={`absolute left-0 top-3 w-9 h-9 rounded-full flex items-center justify-center font-mono text-sm font-semibold border-2 ${
                    complete
                      ? 'bg-sage border-sage text-linen'
                      : isCurrent
                        ? 'bg-brass border-brass text-linen'
                        : 'bg-linen border-stoneLine text-olive'
                  }`}
                >
                  {complete ? <Check className="w-4 h-4" /> : idx + 1}
                </span>
                <div
                  className={`rounded-2xl border bg-linen overflow-hidden ${
                    isCurrent ? 'border-brass shadow-sm' : 'border-stoneLine'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => togglePhase(idx)}
                    aria-expanded={open}
                    className="w-full min-h-[56px] flex items-center gap-2 p-3.5 text-left"
                  >
                    <span className="flex-1 min-w-0">
                      <span className="block text-base font-semibold text-ink leading-snug">
                        {phase.phase.replace(/^\d+\.\s*/, '')}
                      </span>
                      <span className="block font-mono text-xs text-olive mt-0.5">
                        {complete ? t('Complete', 'Selesai') : `${done}/${keys.length} ${t('done', 'selesai')}`}
                        {isCurrent ? ` · ${t('Current', 'Semasa')}` : ''}
                      </span>
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-olive shrink-0 motion-safe:transition-transform motion-safe:duration-200 ${
                        open ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {open && (
                    <ul className="px-2.5 pb-3 space-y-1">
                      {phase.items.map((item, ii) => {
                        const key = stepKey(idx, ii);
                        const isDone = !!checked[key];
                        return (
                          <li key={item}>
                            <button
                              type="button"
                              onClick={() => toggleItem(key)}
                              aria-pressed={isDone}
                              className={`w-full min-h-[44px] flex items-start gap-3 text-left text-base rounded-xl px-2 py-2 motion-safe:transition-colors ${
                                isDone ? 'bg-sage-soft' : 'hover:bg-parchment'
                              }`}
                            >
                              <span
                                className={`mt-0.5 w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 motion-safe:transition-all motion-safe:duration-200 ${
                                  isDone ? 'bg-sage border-sage text-linen' : 'border-olive/50 bg-linen'
                                }`}
                              >
                                {isDone && <Check className="w-4 h-4" />}
                              </span>
                              <span className={`leading-snug ${isDone ? 'line-through text-olive' : 'text-ink'}`}>
                                {item}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>
      </>
      )}

      {/* KARIAH CONTACT: saved on this device only */}
      <section className="rounded-2xl bg-linen border border-stoneLine p-4 space-y-3">
        <div>
          <h3 className="font-serif text-xl font-semibold text-ink">{t('Your local mosque contact', 'Hubungan masjid kariah anda')}</h3>
          <p className="text-base text-olive mt-0.5">{t('Save it now, while it is calm. Kept on this device only.', 'Simpan sekarang, ketika keadaan tenang. Disimpan dalam peranti ini sahaja.')}</p>
        </div>
        <input
          type="text"
          value={contact.name}
          onChange={(e) => updateContact('name', e.target.value)}
          placeholder={t('Name or mosque, e.g. Al-Falah Mosque committee', 'Nama atau masjid, cth. AJK Masjid Al-Falah')}
          aria-label={t('Mosque contact name', 'Nama hubungan masjid')}
          className="w-full min-h-[48px] rounded-xl border border-stoneLine bg-parchment px-3 text-base text-ink placeholder:text-olive/70"
        />
        <div className="flex gap-2">
          <input
            type="tel"
            inputMode="tel"
            value={contact.phone}
            onChange={(e) => updateContact('phone', e.target.value)}
            placeholder={t('Phone number', 'Nombor telefon')}
            aria-label={t('Mosque contact phone number', 'Nombor telefon masjid')}
            className="flex-1 min-w-0 min-h-[48px] rounded-xl border border-stoneLine bg-parchment px-3 text-base text-ink placeholder:text-olive/70"
          />
          {telHref && (
            <a
              href={`tel:${telHref}`}
              aria-label={t('Call saved mosque contact', 'Hubungi masjid yang disimpan')}
              className="min-w-[48px] min-h-[48px] rounded-xl bg-sage text-linen flex items-center justify-center hover:bg-sage-dark motion-safe:transition-colors"
            >
              <Phone className="w-5 h-5" />
            </a>
          )}
        </div>
      </section>

      {/* NEARBY: location-based places (OpenStreetMap) */}
      <NearbyPlaces caseId={guide.id} ms={ms} />

      {/* SHARE: WhatsApp preview + PDF */}
      <section className="rounded-3xl bg-parchment border border-stoneLine p-4 space-y-4">
        <div>
          <h3 className="font-serif text-xl font-semibold text-ink">{t('Share with family', 'Kongsi dengan keluarga')}</h3>
          <p className="text-base text-olive mt-0.5">
            {t('This is how the message will look. Ticked items are included.', 'Beginilah rupa mesej. Item yang ditanda turut disertakan.')}
          </p>
        </div>

        {/* Chat bubble preview */}
        <div className="rounded-2xl bg-[#E7F0EC] border border-sage/20 p-3">
          <div className="max-h-64 overflow-y-auto rounded-xl rounded-tl-sm bg-linen border border-stoneLine p-3 text-base leading-snug text-ink space-y-0.5 shadow-sm">
            {buildChecklistText()
              .split('\n')
              .map((line, i) =>
                line === '' ? <div key={i} className="h-2" /> : <p key={i}>{renderInline(line)}</p>,
              )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleSendWhatsApp}
            className="min-h-[48px] rounded-xl bg-sage text-linen text-base font-semibold flex items-center justify-center gap-2 hover:bg-sage-dark motion-safe:transition-colors"
          >
            <MessageCircle className="w-5 h-5" />
            WhatsApp
          </button>
          <button
            type="button"
            onClick={handleSendTelegram}
            className="min-h-[48px] rounded-xl bg-[#229ED9] text-white text-base font-semibold flex items-center justify-center gap-2 hover:opacity-90 motion-safe:transition-opacity"
          >
            <Send className="w-5 h-5" />
            Telegram
          </button>
        </div>
        <button
          type="button"
          onClick={handleCopyWhatsApp}
          className="w-full min-h-[48px] rounded-xl border border-sage text-sage text-base font-semibold flex items-center justify-center gap-2 hover:bg-sage-soft motion-safe:transition-colors"
        >
          {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
          {copied ? t('Copied. Paste it in WhatsApp or Telegram', 'Disalin. Tampal di WhatsApp atau Telegram') : t('Copy message', 'Salin mesej')}
        </button>
        {copyFailed && (
          <p role="alert" className="text-base text-terracotta">
            {t('Could not copy automatically. Please use the WhatsApp or Telegram button, or Save as PDF, instead.', 'Tidak dapat menyalin secara automatik. Sila guna butang WhatsApp atau Telegram, atau Simpan sebagai PDF.')}
          </p>
        )}

        {/* PDF preview card */}
        <div className="flex items-center gap-3 rounded-2xl bg-linen border border-stoneLine p-3">
          <svg width="56" height="72" viewBox="0 0 56 72" aria-hidden className="shrink-0">
            <rect x="2" y="2" width="52" height="68" rx="4" fill="#FFFDF9" stroke="#E3DDD0" strokeWidth="1.5" />
            <rect x="2" y="2" width="52" height="16" rx="4" fill="#1E4D3B" />
            <rect x="8" y="7" width="24" height="3" rx="1.5" fill="#E9C98F" />
            <rect x="8" y="12" width="34" height="2.5" rx="1.2" fill="#FFFDF9" opacity=".8" />
            <rect x="8" y="24" width="40" height="7" rx="2" fill="#F6EFE1" />
            {[38, 46, 54, 62].map((y) => (
              <Fragment key={y}>
                <rect x="8" y={y - 2.5} width="5" height="5" rx="1" fill="none" stroke="#56645F" strokeWidth="1" />
                <rect x="17" y={y - 1.2} width={y % 16 === 6 ? 22 : 28} height="2.4" rx="1.2" fill="#1A2421" opacity=".35" />
              </Fragment>
            ))}
          </svg>
          <div className="flex-1 min-w-0">
            <p className="text-base font-semibold text-ink leading-tight">{t('Printable checklist (PDF)', 'Senarai semak boleh cetak (PDF)')}</p>
            <p className="text-base text-olive leading-snug">
              {t('A4 page with tick boxes. Attach it to WhatsApp yourself.', 'Halaman A4 dengan kotak tanda. Lampirkan sendiri di WhatsApp.')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSavePdf}
          className="w-full min-h-[48px] rounded-xl bg-brass text-linen text-base font-semibold flex items-center justify-center gap-2 hover:opacity-90 motion-safe:transition-opacity"
        >
          <Download className="w-5 h-5" />
          {t('Save as PDF', 'Simpan sebagai PDF')}
        </button>
      </section>

      {toast && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 rounded-full bg-sage text-linen px-4 py-2.5 text-base font-semibold shadow-lg flex items-center gap-2 motion-safe:animate-[fadeIn_.2s_ease-out]"
        >
          <Check className="w-5 h-5" /> {toast}
        </div>
      )}

    </div>
  );
}

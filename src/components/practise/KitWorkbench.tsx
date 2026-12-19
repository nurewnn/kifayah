'use client';

import { useState } from 'react';
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import styles from './scene.module.css';

type Item = { id: string; name: string; purpose: string };

const ITEM_META: Record<string, { badgeEn: string; badgeBm: string }> = {
  'kain-kafan': { badgeEn: 'Natural Death · 3L / 5L', badgeBm: 'Kematian Biasa · 3L / 5L' },
  'air-mutlak': { badgeEn: 'Natural Death Only', badgeBm: 'Kematian Biasa Sahaja' },
  'daun-bidara': { badgeEn: 'Sunnah Wash', badgeBm: 'Basuhan Sunnah' },
  'kapur-barus': { badgeEn: 'Final Rinse', badgeBm: 'Bilasan Akhir' },
  'kapas-sarung-tangan': { badgeEn: 'Hygiene & Dignity', badgeBm: 'Kebersihan & Adab' },
  'debu-tayammum': { badgeEn: 'COVID-19 & Fire Uzur', badgeBm: 'Keuzuran COVID-19 & Rentung' },
};

/**
 * Bespoke offline-safe vector artwork for each physical preparation item.
 * Zero broken external hotlinks, calm Islamic editorial palette, crisp at any zoom.
 */
function KitItemIllustration({ id, size = 96 }: { id: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" aria-hidden="true">
      {id === 'kain-kafan' && (
        <g>
          {/* Neatly folded 3/5 layers of white unsewn kain kafan */}
          <rect x="18" y="72" width="84" height="22" rx="7" fill="#EFE9DB" stroke="#1E4D3B" strokeWidth="2.6" />
          <rect x="22" y="52" width="76" height="22" rx="7" fill="#F8F5EE" stroke="#1E4D3B" strokeWidth="2.6" />
          <rect x="26" y="32" width="68" height="22" rx="7" fill="#FFFDF9" stroke="#A6783C" strokeWidth="2.6" />
          <line x1="36" y1="43" x2="84" y2="43" stroke="#D8D2C5" strokeWidth="2" strokeDasharray="4 4" />
          <rect x="44" y="22" width="32" height="16" rx="8" fill="#1E4D3B" />
          <text x="60" y="33" textAnchor="middle" fill="#FFFDF9" fontSize="8.5" fontWeight="700" fontFamily="monospace">
            3L / 5L
          </text>
        </g>
      )}

      {id === 'air-mutlak' && (
        <g>
          {/* Clean water basin + gentle droplets */}
          <path d="M22 60H98Q92 94 60 94Q28 94 22 60Z" fill="#1E4D3B" stroke="#1A2421" strokeWidth="2.5" />
          <ellipse cx="60" cy="60" rx="38" ry="10" fill="#CBE6DC" stroke="#1E4D3B" strokeWidth="2.5" />
          <ellipse cx="60" cy="60" rx="22" ry="5" fill="none" stroke="#1E4D3B" strokeWidth="1.6" strokeOpacity="0.45" />
          <path d="M60 22Q49 38 60 44Q71 38 60 22Z" fill="#7DC2A5" stroke="#1E4D3B" strokeWidth="2" />
          <circle cx="44" cy="36" r="3" fill="#7DC2A5" />
          <circle cx="77" cy="34" r="2.5" fill="#A6783C" />
        </g>
      )}

      {id === 'daun-bidara' && (
        <g>
          {/* Botanical sprig of daun bidara */}
          <path d="M30 92Q56 64 88 28" stroke="#1E4D3B" strokeWidth="3" strokeLinecap="round" />
          <path d="M48 70Q24 58 32 38Q56 44 48 70Z" fill="#7DC2A5" stroke="#1E4D3B" strokeWidth="2.4" />
          <path d="M66 52Q46 32 62 18Q82 32 66 52Z" fill="#1E4D3B" stroke="#1E4D3B" strokeWidth="2.2" />
          <path d="M64 60Q90 50 96 70Q74 82 64 60Z" fill="#A6783C" fillOpacity="0.82" stroke="#1E4D3B" strokeWidth="2.4" />
          <circle cx="41" cy="51" r="2.5" fill="#FFFDF9" />
          <circle cx="79" cy="65" r="2.5" fill="#FFFDF9" />
        </g>
      )}

      {id === 'kapur-barus' && (
        <g>
          {/* Ceramic saucer + white camphor cubes + soft aroma curls */}
          <ellipse cx="60" cy="84" rx="40" ry="11" fill="#EFE9DB" stroke="#A6783C" strokeWidth="2.5" />
          <rect x="36" y="60" width="22" height="20" rx="4" fill="#FFFDF9" stroke="#1E4D3B" strokeWidth="2.4" />
          <rect x="61" y="56" width="22" height="22" rx="4" fill="#FFFDF9" stroke="#1E4D3B" strokeWidth="2.4" />
          <rect x="49" y="44" width="20" height="18" rx="4" fill="#F6F3EC" stroke="#A6783C" strokeWidth="2.4" />
          <path d="M46 32Q42 25 48 20M62 30Q58 22 64 17M76 34Q72 27 78 22" stroke="#7DC2A5" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {id === 'kapas-sarung-tangan' && (
        <g>
          {/* Soft rolled cotton + hygienic glove */}
          <circle cx="38" cy="74" r="15" fill="#FFFDF9" stroke="#A6783C" strokeWidth="2.4" />
          <circle cx="52" cy="68" r="14" fill="#F8F5EE" stroke="#A6783C" strokeWidth="2.4" />
          <circle cx="48" cy="80" r="12" fill="#FFFDF9" stroke="#A6783C" strokeWidth="2.2" />
          {/* Clean glove */}
          <rect x="64" y="48" width="32" height="40" rx="10" fill="#E7F0EC" stroke="#1E4D3B" strokeWidth="2.5" />
          <path d="M70 50V32M77 48V28M84 48V30M91 52V37" stroke="#1E4D3B" strokeWidth="4.2" strokeLinecap="round" />
        </g>
      )}

      {id === 'debu-tayammum' && (
        <g>
          {/* Earthenware brass-trimmed tayammum bowl + clean fine dust */}
          <path d="M24 62H96L85 90H35Z" fill="#A6783C" stroke="#1A2421" strokeWidth="2.5" strokeLinejoin="round" />
          <ellipse cx="60" cy="62" rx="36" ry="10" fill="#EFE9DB" stroke="#1A2421" strokeWidth="2.4" />
          <path d="M34 62Q60 36 86 62Z" fill="#D8C29D" stroke="#A6783C" strokeWidth="1.8" />
          <circle cx="52" cy="46" r="2.4" fill="#A6783C" />
          <circle cx="67" cy="43" r="2" fill="#1E4D3B" />
          <circle cx="60" cy="34" r="2.2" fill="#A6783C" />
        </g>
      )}
    </svg>
  );
}

export default function KitWorkbench({ items, ms }: { items: Item[]; ms: boolean }) {
  const [selected, setSelected] = useState(0);
  const [zoom, setZoom] = useState(1);
  const item = items[selected] ?? items[0];
  const meta = ITEM_META[item.id];

  return (
    <div className={styles.workbench}>
      {/* Workbench Header + Zoom Controls */}
      <header className="flex items-start justify-between gap-2 mb-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-brass font-semibold">
            {ms ? 'Meja Persediaan (Item Sahaja)' : 'Preparation Workbench (Items Only)'}
          </p>
          <p className="text-xs text-olive mt-0.5">
            {ms
              ? 'Pilih mana-mana kelengkapan untuk lihat kegunaan dan hukumnya.'
              : 'Tap any item to inspect its purpose and when it is used.'}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-full bg-linen border border-stoneLine p-1">
          <button
            type="button"
            disabled={zoom >= 1.5}
            aria-label={ms ? 'Zum masuk' : 'Zoom in'}
            onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.25).toFixed(2))))}
            className="w-8 h-8 rounded-full flex items-center justify-center text-sage hover:bg-sage-soft disabled:opacity-35"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={zoom <= 1}
            aria-label={ms ? 'Zum keluar' : 'Zoom out'}
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
            className="w-8 h-8 rounded-full flex items-center justify-center text-sage hover:bg-sage-soft disabled:opacity-35"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label={ms ? 'Tetapkan semula zum' : 'Reset zoom'}
            onClick={() => setZoom(1)}
            className="w-8 h-8 rounded-full flex items-center justify-center text-olive hover:bg-parchment"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Elevated Inspector Stage */}
      <div className="rounded-2xl bg-linen border border-stoneLine p-3.5 mb-3 space-y-3" aria-live="polite">
        <div className={styles.inspectorStage}>
          <div className={styles.inspectorArt} style={{ transform: `scale(${zoom})` }}>
            <KitItemIllustration id={item.id} size={118} />
          </div>
          {meta && (
            <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-brass-soft border border-brass/30 font-mono text-[10.5px] font-semibold text-ink">
              {ms ? meta.badgeBm : meta.badgeEn}
            </span>
          )}
        </div>

        <div>
          <h3 className="font-serif text-lg font-semibold text-ink">{item.name}</h3>
          <p className="text-sm text-olive mt-1 leading-relaxed">{item.purpose}</p>
        </div>
      </div>

      {/* Tactile Pickable Kit Grid */}
      <div className="grid grid-cols-2 min-[420px]:grid-cols-3 gap-2">
        {items.map((part, index) => {
          const isActive = selected === index;
          return (
            <button
              key={part.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => {
                setSelected(index);
                setZoom(1);
              }}
              className={`min-h-[96px] rounded-xl border p-2.5 flex flex-col items-center justify-center gap-1.5 text-center transition-all ${
                isActive
                  ? 'bg-sage-soft border-sage shadow-sm ring-1 ring-sage/30'
                  : 'bg-linen border-stoneLine hover:border-sage/40'
              }`}
            >
              <KitItemIllustration id={part.id} size={50} />
              <span className="text-[11.5px] font-semibold text-ink leading-tight">
                {part.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

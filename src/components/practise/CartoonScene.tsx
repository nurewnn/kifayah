'use client';

import { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import styles from './scene.module.css';

const CAPTIONS: Record<string, [string, string]> = {
  'a1-right': [
    'Call 999 or a clinic first for official medical confirmation.',
    'Hubungi 999 atau klinik dahulu untuk Surat Pengesahan Kematian.',
  ],
  'a2-right': [
    'Bring original MyKads & medical book to Balai Polis for Borang JPN.LM02.',
    'Bawa MyKad asal & buku rawatan ke Balai Polis untuk Borang JPN.LM02.',
  ],
  'a3-right': [
    'Register at JPN within 7 working days to receive the official Sijil Kematian.',
    'Daftar di JPN dalam 7 hari bekerja untuk Sijil Kematian rasmi.',
  ],
  'b1-right': [
    'Hospital KKM manages containment — tayammum over the outer sealed bag.',
    'Hospital KKM mengurus kawalan — tayammum atas beg mayat bertutup.',
  ],
  'b2-right': [
    'Offer calm du\'a and solat jenazah — never open the sealed bag or coffin.',
    'Berdoa dengan tenang dan solat jenazah — jangan buka beg atau keranda.',
  ],
  'c1-right': [
    'Bomba & PDRM transfer remains to the Hospital Forensic Unit for DNA matching.',
    'Bomba & PDRM serah ke Unit Forensik Hospital untuk pengecaman DNA.',
  ],
  'c2-right': [
    'Under Mazhab Syafi\'i uzur, tayammum replaces water mandi for deep burns.',
    'Mengikut keuzuran Mazhab Syafi\'i, tayammum menggantikan mandi air.',
  ],
  m1: [
    'Step 1 · Close the curtain gently, cover aurat, and make niat.',
    'Langkah 1 · Tutup tirai, jaga aurat, dan pasang niat memandikan jenazah.',
  ],
  m2: [
    'Step 2 · Wear clean gloves & cotton for gentle istinja\' cleansing.',
    'Langkah 2 · Pakai sarung tangan & kapas untuk istinja\' dengan cermat.',
  ],
  m3: [
    'Step 3 · Perform wuduk gently without forcing water into mouth or nose.',
    'Langkah 3 · Ambilkan wuduk dengan lembut dan penuh adab.',
  ],
  m4: [
    'Step 4 · Wash right side first with clean water & daun bidara (odd counts).',
    'Langkah 4 · Basuh sebelah kanan dahulu dengan air mutlak & daun bidara.',
  ],
  m5: [
    'Step 5 · Final kapur barus rinse, pat dry gently with a clean white towel.',
    'Langkah 5 · Bilasan akhir air kapur barus dan lap kering dengan tuala bersih.',
  ],
};

export default function CartoonScene({ id, ms }: { id: string; ms: boolean }) {
  const [playing, setPlaying] = useState(true);
  const caption = CAPTIONS[id]?.[Number(ms)] ?? (ms ? 'Simulasi langkah berpandu' : 'Guided step visual');

  return (
    <figure className={styles.stage} aria-label={caption} data-playing={playing}>
      <svg viewBox="0 0 480 230" aria-hidden="true" className={styles.sceneSvg}>
        <defs>
          <radialGradient id={`glow-${id}`} cx="78%" cy="22%" r="55%">
            <stop offset="0%" stopColor="#A6783C" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#16372A" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Subtle geometric sanctuary backdrop */}
        <rect width="480" height="230" fill="#16372A" />
        <rect width="480" height="230" fill={`url(#glow-${id})`} />
        {/* Delicate Islamic geometric architectural lines */}
        <path
          d="M0 185 H480 M40 0 V185 M440 0 V185"
          stroke="#FFFDF9"
          strokeOpacity="0.06"
          strokeWidth="1"
        />
        <circle cx="420" cy="40" r="24" stroke="#EAD07A" strokeOpacity="0.16" fill="none" />

        {/* SCENE: a1-right — 3:00 AM Natural Home Death & Calling 999 */}
        {id === 'a1-right' && (
          <g>
            {/* Crescent moon */}
            <path
              d="M396 28a18 18 0 1 0 18 26 14 14 0 1 1-18-26Z"
              fill="#EAD07A"
              className={styles.glowSoft}
            />
            {/* Calm Malaysian home silhouette */}
            <path d="M56 172V114L132 68L208 114V172Z" fill="#234F3E" stroke="#7DC2A5" strokeOpacity="0.35" strokeWidth="2" />
            <path d="M44 116L132 62L220 116" fill="none" stroke="#EAD07A" strokeWidth="3.5" strokeLinecap="round" />
            {/* Warm lit bedroom window */}
            <rect x="108" y="114" width="48" height="34" rx="5" fill="#F6EFE1" className={styles.glowSoft} />
            <path d="M132 114V148M108 131H156" stroke="#1E4D3B" strokeWidth="2.5" />
            <rect x="74" y="132" width="22" height="40" rx="3" fill="#132B21" />

            {/* Phone + animated call signal waves */}
            <g className={styles.floatSlow}>
              <rect x="278" y="68" width="76" height="106" rx="14" fill="#FFFDF9" stroke="#1A2421" strokeWidth="3" />
              <rect x="286" y="80" width="60" height="76" rx="8" fill="#E7F0EC" />
              <circle cx="316" cy="112" r="16" fill="#1E4D3B" />
              <text x="316" y="117" textAnchor="middle" fill="#FFFDF9" fontSize="13" fontWeight="700" fontFamily="monospace">
                999
              </text>
              <text x="316" y="143" textAnchor="middle" fill="#1E4D3B" fontSize="9.5" fontWeight="700">
                DOCTOR
              </text>
            </g>
            <circle cx="316" cy="112" r="24" fill="none" stroke="#EAD07A" strokeWidth="2.5" className={styles.pulseRing} />
            <circle cx="316" cy="112" r="34" fill="none" stroke="#7DC2A5" strokeWidth="2" className={styles.pulseRing} />
          </g>
        )}

        {/* SCENE: a2-right — Balai Polis & Borang JPN.LM02 Permit */}
        {id === 'a2-right' && (
          <g>
            {/* Document checklist folder */}
            <g className={styles.slideIn}>
              <rect x="72" y="54" width="126" height="114" rx="12" fill="#EFE9DB" stroke="#A6783C" strokeWidth="2.5" />
              <rect x="88" y="72" width="54" height="32" rx="5" fill="#1E4D3B" />
              <text x="115" y="92" textAnchor="middle" fill="#FFFDF9" fontSize="10" fontWeight="700" fontFamily="monospace">
                MyKad
              </text>
              <rect x="88" y="116" width="94" height="8" rx="4" fill="#1E4D3B" fillOpacity="0.3" />
              <rect x="88" y="132" width="76" height="8" rx="4" fill="#1E4D3B" fillOpacity="0.2" />
              <text x="88" y="156" fill="#56645F" fontSize="9.5" fontWeight="700">
                + CLINIC LETTER
              </text>
            </g>

            {/* Arrow connector */}
            <path d="M214 110H254M246 102L256 110L246 118" stroke="#EAD07A" strokeWidth="3" strokeLinecap="round" fill="none" />

            {/* Official Borang JPN.LM02 Permit Card */}
            <g className={styles.floatSlow}>
              <rect x="272" y="48" width="144" height="122" rx="12" fill="#FFFDF9" stroke="#1E4D3B" strokeWidth="3" />
              <rect x="272" y="48" width="144" height="28" rx="10" fill="#1E4D3B" />
              <text x="344" y="66" textAnchor="middle" fill="#FFFDF9" fontSize="10.5" fontWeight="700" fontFamily="monospace">
                PDRM · PERMIT
              </text>
              <text x="344" y="102" textAnchor="middle" fill="#1E4D3B" fontSize="16" fontWeight="800" fontFamily="monospace">
                JPN.LM02
              </text>
              <text x="344" y="120" textAnchor="middle" fill="#56645F" fontSize="10">
                Permit Mengubur
              </text>
              <circle cx="386" cy="144" r="14" fill="#F6EFE1" stroke="#A6783C" strokeWidth="2.5" />
              <path d="M380 144L384 148L392 140" stroke="#1E4D3B" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            </g>
          </g>
        )}

        {/* SCENE: a3-right — JPN 7 Working Days Official Death Certificate */}
        {id === 'a3-right' && (
          <g>
            {/* 7-Day Calendar Card */}
            <g className={styles.slideIn}>
              <rect x="74" y="52" width="150" height="118" rx="12" fill="#FFFDF9" stroke="#1E4D3B" strokeWidth="2.5" />
              <rect x="74" y="52" width="150" height="30" rx="10" fill="#A6783C" />
              <text x="149" y="71" textAnchor="middle" fill="#FFFDF9" fontSize="11" fontWeight="700" fontFamily="monospace">
                WITHIN 7 DAYS
              </text>
              {[1, 2, 3, 4, 5, 6, 7].map((d, i) => {
                const cx = 100 + (i % 4) * 32;
                const cy = 108 + Math.floor(i / 4) * 34;
                return (
                  <g key={d}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r="12"
                      fill={d === 7 ? '#1E4D3B' : '#F6F3EC'}
                      stroke={d === 7 ? '#EAD07A' : '#E3DDD0'}
                      strokeWidth="2"
                    />
                    <text
                      x={cx}
                      y={cy + 4}
                      textAnchor="middle"
                      fill={d === 7 ? '#FFFDF9' : '#1A2421'}
                      fontSize="11"
                      fontWeight="700"
                    >
                      {d}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* Official Sijil Kematian */}
            <g className={styles.floatSlow}>
              <rect x="262" y="52" width="152" height="118" rx="12" fill="#FFFDF9" stroke="#A6783C" strokeWidth="2.5" />
              <text x="338" y="80" textAnchor="middle" fill="#A6783C" fontSize="10" fontWeight="700" fontFamily="monospace">
                JPN MALAYSIA · FREE
              </text>
              <text x="338" y="106" textAnchor="middle" fill="#1E4D3B" fontSize="15" fontWeight="700">
                Sijil Kematian
              </text>
              <rect x="290" y="122" width="96" height="7" rx="3.5" fill="#E3DDD0" />
              <rect x="304" y="138" width="68" height="7" rx="3.5" fill="#E3DDD0" />
            </g>
          </g>
        )}

        {/* SCENE: b1-right — Hospital KKM Containment + Tayammum */}
        {id === 'b1-right' && (
          <g>
            {/* Hospital wing */}
            <rect x="64" y="58" width="158" height="114" rx="12" fill="#234F3E" stroke="#7DC2A5" strokeOpacity="0.4" strokeWidth="2" />
            <rect x="130" y="72" width="26" height="26" rx="6" fill="#E7F0EC" />
            <path d="M143 77V93M135 85H151" stroke="#1E4D3B" strokeWidth="3.5" strokeLinecap="round" />
            {/* Calm ECG waveform */}
            <path
              d="M82 132H112L122 114L134 148L144 126L152 132H204"
              fill="none"
              stroke="#7DC2A5"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={styles.glowSoft}
            />
            <text x="143" y="160" textAnchor="middle" fill="#E7F0EC" fontSize="10" fontFamily="monospace">
              KKM HOSPITAL SOP
            </text>

            {/* Containment Shield + Tayammum badge */}
            <g className={styles.floatSlow}>
              <path
                d="M340 50L396 70V116C396 146 372 164 340 176C308 164 284 146 284 116V70L340 50Z"
                fill="#FFFDF9"
                stroke="#A6783C"
                strokeWidth="3"
              />
              <text x="340" y="108" textAnchor="middle" fill="#1E4D3B" fontSize="13" fontWeight="800" fontFamily="monospace">
                SEALED
              </text>
              <text x="340" y="128" textAnchor="middle" fill="#A6783C" fontSize="11.5" fontWeight="700">
                TAYAMMUM
              </text>
              <text x="340" y="144" textAnchor="middle" fill="#56645F" fontSize="9.5">
                Hifz al-Nafs
              </text>
            </g>
          </g>
        )}

        {/* SCENE: b2-right — Serene Masjid Mihrab & Du'a */}
        {id === 'b2-right' && (
          <g>
            {/* Masjid pointed arch mihrab */}
            <path
              d="M174 176V96Q240 34 306 96V176Z"
              fill="#234F3E"
              stroke="#EAD07A"
              strokeWidth="2.5"
            />
            <path
              d="M196 176V104Q240 60 284 104V176Z"
              fill="#183A2D"
              stroke="#7DC2A5"
              strokeOpacity="0.4"
              strokeWidth="1.5"
            />
            {/* Hanging warm lantern */}
            <g className={styles.floatSlow}>
              <line x1="240" y1="68" x2="240" y2="96" stroke="#EAD07A" strokeWidth="2" />
              <path d="M228 96H252L247 122H233Z" fill="#EAD07A" fillOpacity="0.9" />
              <circle cx="240" cy="109" r="22" fill="#EAD07A" fillOpacity="0.18" className={styles.glowSoft} />
            </g>
            {/* Prayer mat silhouette */}
            <path d="M188 174L292 174L312 196H168Z" fill="#A6783C" fillOpacity="0.8" />
            <path d="M194 186H286" stroke="#FFFDF9" strokeOpacity="0.65" strokeWidth="2" />
          </g>
        )}

        {/* SCENE: c1-right — Bomba, PDRM & Hospital Forensic DNA */}
        {id === 'c1-right' && (
          <g>
            {/* PDRM / Bomba Response Card */}
            <g className={styles.slideIn}>
              <rect x="66" y="64" width="152" height="102" rx="12" fill="#234F3E" stroke="#EAD07A" strokeWidth="2" />
              <text x="142" y="98" textAnchor="middle" fill="#EAD07A" fontSize="13" fontWeight="800" fontFamily="monospace">
                BOMBA &amp; PDRM
              </text>
              <text x="142" y="122" textAnchor="middle" fill="#FFFDF9" fontSize="11">
                Forensic Transfer
              </text>
              <rect x="94" y="138" width="96" height="8" rx="4" fill="#7DC2A5" fillOpacity="0.4" />
            </g>

            {/* Forensic DNA identification visual */}
            <g className={styles.floatSlow}>
              <rect x="264" y="54" width="152" height="118" rx="12" fill="#FFFDF9" stroke="#1E4D3B" strokeWidth="2.5" />
              <path
                d="M294 82C312 82 312 114 330 114C348 114 348 82 366 82C384 82 384 114 394 114"
                fill="none"
                stroke="#1E4D3B"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M294 114C312 114 312 82 330 82C348 82 348 114 366 114C384 114 384 82 394 82"
                fill="none"
                stroke="#A6783C"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <text x="340" y="142" textAnchor="middle" fill="#1E4D3B" fontSize="11.5" fontWeight="700" fontFamily="monospace">
                DNA &amp; POST-MORTEM
              </text>
              <text x="340" y="158" textAnchor="middle" fill="#56645F" fontSize="9.5">
                Forensic Release Required
              </text>
            </g>
          </g>
        )}

        {/* SCENE: c2-right — Tayammum Bowl & Shafi'i Uzur Concession */}
        {id === 'c2-right' && (
          <g>
            <g className={styles.floatSlow}>
              <ellipse cx="240" cy="148" rx="72" ry="12" fill="#0E241C" fillOpacity="0.5" />
              <path d="M174 112H306L290 148H190Z" fill="#A6783C" stroke="#FFFDF9" strokeWidth="2.5" />
              <ellipse cx="240" cy="112" rx="66" ry="14" fill="#EFE9DB" stroke="#A6783C" strokeWidth="2.5" />
              {/* Clean fine mineral dust mound */}
              <path d="M196 112Q240 84 284 112Z" fill="#D9C39E" />
              <circle cx="222" cy="94" r="3" fill="#EAD07A" className={styles.glowSoft} />
              <circle cx="256" cy="90" r="2.5" fill="#EAD07A" className={styles.glowSoft} />
              <circle cx="240" cy="82" r="2" fill="#FFFDF9" className={styles.glowSoft} />
            </g>
            <text x="240" y="60" textAnchor="middle" fill="#EAD07A" fontSize="12" fontWeight="700" fontFamily="monospace">
              MAZHAB SYAFI&apos;I · TAYAMMUM CONCESSION
            </text>
          </g>
        )}

        {/* SCENE: m1 — Privacy Curtain & Niat */}
        {id === 'm1' && (
          <g>
            <line x1="100" y1="54" x2="380" y2="54" stroke="#EAD07A" strokeWidth="4" strokeLinecap="round" />
            <g className={styles.curtainDraw}>
              <rect x="116" y="56" width="248" height="114" rx="6" fill="#EFE9DB" stroke="#1E4D3B" strokeWidth="2.5" />
              {[156, 198, 240, 282, 324].map((x) => (
                <line key={x} x1={x} y1="58" x2={x} y2="168" stroke="#D5CCB8" strokeWidth="2" />
              ))}
            </g>
            <text x="240" y="40" textAnchor="middle" fill="#EAD07A" fontSize="11.5" fontWeight="700" fontFamily="monospace">
              PRIVACY · AURAT COVERED · NIAT
            </text>
          </g>
        )}

        {/* SCENE: m2 — Clean Gloves & Cotton (Istinja') */}
        {id === 'm2' && (
          <g>
            <g className={styles.floatSlow}>
              <rect x="116" y="60" width="108" height="106" rx="16" fill="#FFFDF9" stroke="#7DC2A5" strokeWidth="2.5" />
              {/* Soft cotton cloud */}
              <circle cx="156" cy="112" r="18" fill="#EFE9DB" />
              <circle cx="176" cy="106" r="20" fill="#F6F3EC" />
              <circle cx="186" cy="118" r="15" fill="#EFE9DB" />
              <text x="170" y="150" textAnchor="middle" fill="#1E4D3B" fontSize="10.5" fontWeight="700">
                COTTON
              </text>
            </g>
            <g className={styles.floatSlow}>
              <rect x="256" y="60" width="108" height="106" rx="16" fill="#FFFDF9" stroke="#A6783C" strokeWidth="2.5" />
              <rect x="292" y="84" width="36" height="44" rx="10" fill="#E7F0EC" stroke="#1E4D3B" strokeWidth="2.5" />
              <path d="M298 96V78M306 94V74M314 94V76M322 98V82" stroke="#1E4D3B" strokeWidth="4" strokeLinecap="round" />
              <text x="310" y="150" textAnchor="middle" fill="#1E4D3B" fontSize="10.5" fontWeight="700">
                GLOVES
              </text>
            </g>
          </g>
        )}

        {/* SCENE: m3 & m4 — Gentle Wuduk / Water & Daun Bidara Wash */}
        {(id === 'm3' || id === 'm4') && (
          <g>
            {/* Clean water basin */}
            <path d="M150 120H330Q320 164 240 164Q160 164 150 120Z" fill="#2D725D" stroke="#FFFDF9" strokeWidth="2.5" />
            <ellipse cx="240" cy="120" rx="90" ry="14" fill="#CBE6DC" stroke="#FFFDF9" strokeWidth="2" />
            <ellipse cx="240" cy="120" rx="46" ry="7" fill="none" stroke="#1E4D3B" strokeWidth="2" className={styles.ripple} />
            {/* Animated gentle water drops */}
            <path d="M240 58Q226 78 240 84Q254 78 240 58Z" fill="#9EDAC8" className={styles.waterDrop} />
            {id === 'm4' && (
              <>
                {/* Botanical daun bidara leaves */}
                <g className={styles.floatSlow}>
                  <path d="M312 72Q338 56 350 82Q324 98 312 72Z" fill="#7DC2A5" stroke="#FFFDF9" strokeWidth="1.5" />
                  <path d="M342 92Q368 82 374 106Q348 116 342 92Z" fill="#EAD07A" stroke="#FFFDF9" strokeWidth="1.5" />
                </g>
                <text x="128" y="88" fill="#EAD07A" fontSize="12" fontWeight="700" fontFamily="monospace">
                  RIGHT FIRST · 3/5/7×
                </text>
              </>
            )}
          </g>
        )}

        {/* SCENE: m5 — Final Kapur Barus Rinse & Clean Folded Towel */}
        {id === 'm5' && (
          <g>
            {/* Folded clean white towels */}
            <g className={styles.slideIn}>
              <rect x="96" y="128" width="150" height="24" rx="8" fill="#FFFDF9" stroke="#1E4D3B" strokeWidth="2.5" />
              <rect x="104" y="104" width="134" height="24" rx="8" fill="#F6F3EC" stroke="#1E4D3B" strokeWidth="2.5" />
              <rect x="114" y="82" width="114" height="22" rx="8" fill="#FFFDF9" stroke="#A6783C" strokeWidth="2.5" />
            </g>
            {/* Camphor (Kapur Barus) dish */}
            <g className={styles.floatSlow}>
              <ellipse cx="334" cy="144" rx="54" ry="12" fill="#EFE9DB" stroke="#A6783C" strokeWidth="2.5" />
              <rect x="308" y="122" width="22" height="18" rx="4" fill="#FFFDF9" stroke="#1E4D3B" strokeWidth="2" />
              <rect x="334" y="118" width="22" height="20" rx="4" fill="#FFFDF9" stroke="#1E4D3B" strokeWidth="2" />
              <text x="334" y="96" textAnchor="middle" fill="#EAD07A" fontSize="11" fontWeight="700" fontFamily="monospace">
                KAPUR BARUS
              </text>
            </g>
          </g>
        )}
      </svg>

      <figcaption className={styles.captionPill}>{caption}</figcaption>
      <button
        type="button"
        className={styles.playBtn}
        onClick={() => setPlaying((v) => !v)}
        aria-pressed={playing}
      >
        {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        {playing ? (ms ? 'Jeda' : 'Pause') : ms ? 'Main' : 'Play'}
      </button>
    </figure>
  );
}

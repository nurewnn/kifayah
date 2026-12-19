'use client';

/**
 * Nearby places (Owner: Jiah · Branch: feat/quick-guide)
 * 1. Gets the browser location only after the user taps.
 * 2. Shows an in-app Google Maps preview of the nearest places of the chosen type
 *    (works without an API key), plus an "Open in Google Maps" button.
 * 3. Lists the closest places with distance and phone from OpenStreetMap
 *    (Nominatim search). If that service fails, the map preview still works.
 * Map data is not verified by Kifayah; the UI says so.
 */

import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Church,
  ExternalLink,
  Hospital,
  LoaderCircle,
  MapPin,
  Navigation,
  Phone,
  Search,
  ShieldAlert,
} from 'lucide-react';
import type { CaseCategory } from '@/types';

type PlaceKind = 'police' | 'hospital' | 'masjid' | 'jpn';

interface Place {
  id: string;
  name: string;
  lat: number;
  lon: number;
  phone?: string;
  distanceKm: number;
}

const KINDS: Record<
  PlaceKind,
  {
    label: string;
    short: string;
    msLabel: string;
    msShort: string;
    icon: typeof MapPin;
    /** Nominatim searches (run in order, ~1s apart). */
    searches: Record<string, string>[];
    /** Which category/type results to keep. */
    accept: RegExp;
    mapsQuery: string;
  }
> = {
  police: {
    label: 'Police station',
    msLabel: 'balai polis',
    msShort: 'Polis',
    short: 'Police',
    icon: ShieldAlert,
    searches: [{ amenity: 'police' }],
    accept: /^amenity\/police$/,
    mapsQuery: 'balai polis',
  },
  hospital: {
    label: 'Hospital / Clinic',
    msLabel: 'hospital / klinik',
    msShort: 'Hospital',
    short: 'Hospital',
    icon: Hospital,
    searches: [{ amenity: 'hospital' }, { amenity: 'clinic' }],
    accept: /^amenity\/(hospital|clinic|doctors)$/,
    mapsQuery: 'hospital',
  },
  masjid: {
    label: 'Mosque / Prayer hall',
    msLabel: 'masjid / surau',
    msShort: 'Masjid',
    short: 'Mosque',
    icon: Church,
    searches: [{ amenity: 'mosque' }, { q: 'surau' }],
    accept: /^(amenity\/place_of_worship|building\/mosque|landuse\/religious)$/,
    mapsQuery: 'masjid',
  },
  jpn: {
    label: 'National Registration office',
    msLabel: 'pejabat JPN',
    msShort: 'JPN',
    short: 'Registry',
    icon: Building2,
    searches: [{ q: 'Jabatan Pendaftaran Negara' }],
    accept: /^(office|amenity|building)\//,
    mapsQuery: 'Jabatan Pendaftaran Negara',
  },
};

const KINDS_BY_CASE: Record<CaseCategory, PlaceKind[]> = {
  'natural-home': ['police', 'masjid', 'hospital', 'jpn'],
  'infectious-covid': ['hospital', 'jpn', 'masjid'],
  'fire-rentung': ['police', 'hospital', 'jpn', 'masjid'],
};

// Default map centre when no location is shared: Shah Alam, Selangor.
const SELANGOR_CENTRE = { lat: 3.0733, lon: 101.5185 };
const RADIUS_M = 10000;
const MAX_RESULTS = 2;

type Coords = { lat: number; lon: number };
type LocStatus = 'idle' | 'locating' | 'ok' | 'denied' | 'unavailable' | 'timeout' | 'insecure' | 'unsupported';
type ListStatus = 'idle' | 'loading' | 'ready' | 'error';

function haversineKm(a: Coords, b: Coords) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

const inSelangorArea = (c: Coords) => c.lat > 2.55 && c.lat < 3.9 && c.lon > 100.7 && c.lon < 101.95;
const telHref = (phone: string) => `tel:${phone.split(/[;,/]/)[0].replace(/[^\d+]/g, '')}`;
const fmtDist = (km: number) => (km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`);

// Google Maps links (no API key needed).
const embedSearch = (kind: PlaceKind, c: Coords | null) =>
  c
    ? `https://maps.google.com/maps?q=${encodeURIComponent(`${KINDS[kind].mapsQuery} near ${c.lat},${c.lon}`)}&z=14&output=embed`
    : `https://maps.google.com/maps?q=${encodeURIComponent(`${KINDS[kind].mapsQuery} Selangor`)}&z=11&output=embed`;
const embedPlace = (p: Place) =>
  `https://maps.google.com/maps?q=${encodeURIComponent(`${p.name} @${p.lat},${p.lon}`)}&ll=${p.lat},${p.lon}&z=16&output=embed`;
const openSearch = (kind: PlaceKind, c: Coords | null) =>
  c
    ? `https://www.google.com/maps/search/${encodeURIComponent(KINDS[kind].mapsQuery)}/@${c.lat},${c.lon},14z`
    : `https://www.google.com/maps/search/${encodeURIComponent(`${KINDS[kind].mapsQuery} Selangor`)}`;
const openPlace = (p: Place) =>
  `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lon}`;
const directionsHref = (p: Place) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`;

const LOC_MESSAGES_MS: Partial<Record<LocStatus, string>> = {
  denied: 'Kebenaran lokasi disekat. Tekan ikon kunci di sebelah alamat web, benarkan Lokasi, kemudian cuba lagi.',
  unavailable: 'Peranti anda tidak dapat mencari lokasi. Hidupkan Lokasi / GPS dan cuba lagi.',
  timeout: 'Mencari lokasi mengambil masa terlalu lama. Sila cuba lagi, sebaiknya dekat tingkap atau dengan Wi-Fi dihidupkan.',
  insecure: 'Lokasi hanya berfungsi pada pautan selamat (https://) atau localhost. Buka aplikasi melalui pautan https.',
  unsupported: 'Pelayar ini tidak boleh berkongsi lokasi.',
};

const LOC_MESSAGES: Partial<Record<LocStatus, string>> = {
  denied: 'Location permission was blocked. Tap the lock icon next to the web address, allow Location, then try again.',
  unavailable: 'Your device could not find its location. Turn on Location / GPS and try again.',
  timeout: 'Finding your location took too long. Please try again, ideally near a window or with Wi-Fi on.',
  insecure:
    'Location only works on a secure (https://) link or on localhost. Open the app through its https link to use your location.',
  unsupported: 'This browser cannot share location.',
};

// Nominatim fair use: at most ~1 request per second, only on user action.
const NOMINATIM = 'https://nominatim.openstreetmap.org/search';
const REQUEST_TIMEOUT_MS = 8000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Fails fast instead of letting a slow server keep the spinner going.
async function fetchJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  signal.addEventListener('abort', onAbort);
  const timer = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);
  try {
    const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: ctrl.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return (await r.json()) as T;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', onAbort);
  }
}

interface NominatimRow {
  place_id: number;
  osm_type: string;
  osm_id: number;
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
  category?: string;
  type?: string;
  extratags?: Record<string, string> | null;
}

async function fetchPlaces(kind: PlaceKind, origin: Coords, signal: AbortSignal): Promise<Place[]> {
  const deg = RADIUS_M / 111000;
  const viewbox = `${origin.lon - deg},${origin.lat + deg},${origin.lon + deg},${origin.lat - deg}`;
  const { searches, accept } = KINDS[kind];

  const rows: NominatimRow[] = [];
  let anyOk = false;
  for (let i = 0; i < searches.length; i++) {
    if (i > 0) await sleep(1100);
    const params = new URLSearchParams({
      ...searches[i],
      format: 'jsonv2',
      limit: '15',
      viewbox,
      bounded: '1',
      extratags: '1',
      countrycodes: 'my',
      'accept-language': 'ms,en',
    });
    try {
      rows.push(...(await fetchJson<NominatimRow[]>(`${NOMINATIM}?${params}`, signal)));
      anyOk = true;
    } catch (e) {
      if (signal.aborted) throw e;
    }
  }
  if (!anyOk) throw new Error('Place list unavailable');

  const seen = new Set<string>();
  const places: Place[] = [];
  for (const row of rows) {
    const name = row.name?.trim();
    const tag = `${row.category}/${row.type}`;
    if (!name || !accept.test(tag)) continue;
    const lat = Number(row.lat);
    const lon = Number(row.lon);
    const dedupe = `${name.toLowerCase()}|${lat.toFixed(3)}|${lon.toFixed(3)}`;
    if (seen.has(dedupe) || seen.has(`${row.osm_type}${row.osm_id}`)) continue;
    seen.add(dedupe);
    seen.add(`${row.osm_type}${row.osm_id}`);
    places.push({
      id: `${row.osm_type}/${row.osm_id}`,
      name,
      lat,
      lon,
      phone: row.extratags?.['phone'] || row.extratags?.['contact:phone'] || undefined,
      distanceKm: haversineKm(origin, { lat, lon }),
    });
  }
  return places.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, MAX_RESULTS);
}
interface GeoMatch {
  id: string;
  label: string;
  lat: number;
  lon: number;
}

// Example Selangor areas offered as one-tap searches.
const AREA_CHIPS = ['Shah Alam', 'Petaling Jaya', 'Klang', 'Kajang', 'Gombak', 'Sepang'];

// Turns a typed place into coordinates with OpenStreetMap Nominatim.
// Biased to Selangor, limited to Malaysia. Called only on submit (fair-use policy).
async function geocode(q: string): Promise<GeoMatch[]> {
  const params = new URLSearchParams({
    q,
    format: 'jsonv2',
    countrycodes: 'my',
    limit: '5',
    viewbox: '100.7,3.9,101.95,2.55',
    bounded: '0',
    'accept-language': 'ms,en',
  });
  const rows = await fetchJson<NominatimRow[]>(`${NOMINATIM}?${params}`, new AbortController().signal);
  return rows.map((row) => ({
    id: String(row.place_id),
    label: row.display_name.split(',').slice(0, 3).join(',').trim(),
    lat: Number(row.lat),
    lon: Number(row.lon),
  }));
}

export default function NearbyPlaces({ caseId, ms = false }: { caseId: CaseCategory; ms?: boolean }) {
  const t = (en: string, my: string) => (ms ? my : en);
  const kindLabel = (k: PlaceKind) => (ms ? KINDS[k].msLabel : KINDS[k].label.toLowerCase());
  const kinds = KINDS_BY_CASE[caseId];
  const [kind, setKind] = useState<PlaceKind>(kinds[0]);
  const [loc, setLoc] = useState<LocStatus>('idle');
  const [coords, setCoords] = useState<Coords | null>(null);
  const [listStatus, setListStatus] = useState<ListStatus>('idle');
  const [results, setResults] = useState<Partial<Record<PlaceKind, Place[]>>>({});
  const [selected, setSelected] = useState<Place | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const [originLabel, setOriginLabel] = useState('');
  const [query, setQuery] = useState('');
  const [geoStatus, setGeoStatus] = useState<'idle' | 'searching' | 'none' | 'error'>('idle');
  const [matches, setMatches] = useState<GeoMatch[]>([]);

  const activeKind = kinds.includes(kind) ? kind : kinds[0];
  const list = results[activeKind];

  const mapSrc = selected ? embedPlace(selected) : embedSearch(activeKind, coords);
  const mapOpenHref = selected ? openPlace(selected) : openSearch(activeKind, coords);

  // Reset the map spinner whenever the map URL changes.
  useEffect(() => setMapLoaded(false), [mapSrc]);
  useEffect(() => () => abortRef.current?.abort(), []);

  const loadList = async (k: PlaceKind, origin: Coords) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const timer = setTimeout(() => ctrl.abort(), 25000);
    setListStatus('loading');
    try {
      const places = await fetchPlaces(k, origin, ctrl.signal);
      if (abortRef.current !== ctrl) return;
      setResults((prev) => ({ ...prev, [k]: places }));
      setListStatus('ready');
    } catch {
      if (abortRef.current !== ctrl) return;
      setListStatus('error');
    } finally {
      clearTimeout(timer);
    }
  };

  // Sets the point we search around, from GPS or from a typed place.
  const setOrigin = (origin: Coords, label: string) => {
    setCoords(origin);
    setOriginLabel(label);
    setLoc('ok');
    setSelected(null);
    setResults({});
    void loadList(activeKind, origin);
  };

  const searchPlace = async (text: string) => {
    const q = text.trim();
    if (q.length < 3) return;
    setQuery(q);
    setGeoStatus('searching');
    setMatches([]);
    try {
      const found = await geocode(q);
      if (found.length === 0) {
        setGeoStatus('none');
        return;
      }
      setMatches(found);
      setGeoStatus('idle');
      setOrigin({ lat: found[0].lat, lon: found[0].lon }, found[0].label);
    } catch {
      setGeoStatus('error');
    }
  };

  const locate = () => {
    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setLoc('insecure');
      return;
    }
    if (!('geolocation' in navigator)) {
      setLoc('unsupported');
      return;
    }
    setLoc('locating');
    setSelected(null);
    const onOk = (pos: GeolocationPosition) => {
      setMatches([]);
      setOrigin({ lat: pos.coords.latitude, lon: pos.coords.longitude }, 'your current location');
    };
    const onErr = (err: GeolocationPositionError, retried: boolean) => {
      // A quick low-accuracy try sometimes times out indoors; retry once with GPS.
      if (!retried && err.code !== err.PERMISSION_DENIED) {
        navigator.geolocation.getCurrentPosition(onOk, (e2) => onErr(e2, true), {
          enableHighAccuracy: true,
          timeout: 20000,
          maximumAge: 0,
        });
        return;
      }
      setLoc(err.code === err.PERMISSION_DENIED ? 'denied' : err.code === err.TIMEOUT ? 'timeout' : 'unavailable');
    };
    navigator.geolocation.getCurrentPosition(onOk, (e) => onErr(e, false), {
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 120000,
    });
  };

  const pickKind = (k: PlaceKind) => {
    setKind(k);
    setSelected(null);
    if (coords && !results[k]) void loadList(k, coords);
    else if (coords) setListStatus('ready');
  };

  const locMessage = (ms ? LOC_MESSAGES_MS : LOC_MESSAGES)[loc];

  return (
    <section className="rounded-2xl bg-linen border border-stoneLine p-4 space-y-3" aria-live="polite">
      <div>
        <h3 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink">
          <MapPin className="w-5 h-5 text-sage" /> {t('Near you now', 'Berdekatan anda')}
        </h3>
        <p className="text-base text-olive mt-0.5">
          {t('Find the closest places for this situation. Your location is only used when you tap the button.', 'Cari tempat paling dekat untuk situasi ini. Lokasi anda hanya digunakan apabila anda menekan butang.')}
        </p>
      </div>

      {/* Place type tabs */}
      <div
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${kinds.length}, minmax(0, 1fr))` }}
        role="tablist"
        aria-label={t('Place type', 'Jenis tempat')}
      >
        {kinds.map((k) => {
          const Icon = KINDS[k].icon;
          const active = k === activeKind;
          return (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => pickKind(k)}
              className={`min-h-[56px] rounded-xl border px-1 py-1.5 flex flex-col items-center justify-center gap-0.5 text-base font-semibold motion-safe:transition-colors ${
                active ? 'bg-sage text-linen border-sage' : 'bg-parchment text-ink border-stoneLine hover:border-sage/50'
              }`}
            >
              <Icon className="w-5 h-5" />
              {ms ? KINDS[k].msShort : KINDS[k].short}
            </button>
          );
        })}
      </div>

      {/* Location button / status */}
      {loc !== 'ok' && (
        <button
          type="button"
          onClick={locate}
          disabled={loc === 'locating'}
          className="w-full min-h-[48px] rounded-xl bg-sage text-linen text-base font-semibold flex items-center justify-center gap-2 hover:bg-sage-dark disabled:opacity-80 motion-safe:transition-colors"
        >
          {loc === 'locating' ? (
            <LoaderCircle className="w-5 h-5 animate-spin motion-reduce:animate-none" />
          ) : (
            <Navigation className="w-5 h-5" />
          )}
          {loc === 'locating' ? t('Finding your location…', 'Mencari lokasi anda…') : loc === 'idle' ? t('Use my location', 'Guna lokasi saya') : t('Try my location again', 'Cuba lokasi saya semula')}
        </button>
      )}
      {/* Or type a place */}
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          void searchPlace(query);
        }}
        className="space-y-2"
      >
        <label htmlFor="nearby-place" className="block text-base font-semibold text-ink">
          {t('Or check near another place', 'Atau semak berdekatan tempat lain')}
        </label>
        <div className="flex gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-5 h-5 text-olive absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="nearby-place"
              type="search"
              inputMode="search"
              autoComplete="off"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('e.g. Bangi, Seksyen 7, a hospital name', 'cth. Bangi, Seksyen 7, nama hospital')}
              className="w-full min-h-[48px] rounded-xl border border-stoneLine bg-parchment pl-10 pr-3 text-base text-ink placeholder:text-olive/70 focus:outline-none focus:ring-2 focus:ring-sage/40 focus:border-sage"
            />
          </div>
          <button
            type="submit"
            disabled={query.trim().length < 3 || geoStatus === 'searching'}
            className="shrink-0 min-h-[48px] min-w-[48px] px-4 rounded-xl bg-brass text-linen text-base font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            {geoStatus === 'searching' ? (
              <LoaderCircle className="w-5 h-5 animate-spin motion-reduce:animate-none" />
            ) : (
              t('Find', 'Cari')
            )}
          </button>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" aria-label={t('Quick areas', 'Kawasan pantas')}>
          {AREA_CHIPS.map((area) => (
            <button
              key={area}
              type="button"
              onClick={() => void searchPlace(`${area}, Selangor`)}
              className="shrink-0 min-h-[44px] px-3 rounded-full border border-stoneLine bg-parchment text-base text-ink hover:border-brass/60"
            >
              {area}
            </button>
          ))}
        </div>
        {geoStatus === 'none' && (
          <p role="alert" className="text-base text-terracotta">
            {t('No place found for', 'Tiada tempat ditemui untuk')} &ldquo;{query}&rdquo;. {t('Try adding the town, e.g.', 'Cuba tambah nama bandar, cth.')} &ldquo;Seksyen 7 Shah Alam&rdquo;.
          </p>
        )}
        {geoStatus === 'error' && (
          <p role="alert" className="text-base text-terracotta">
            {t('Place search is not responding. Please try again in a moment, or use Open in Google Maps below.', 'Carian tempat tidak bertindak balas. Sila cuba sebentar lagi, atau guna Buka di Google Maps di bawah.')}
          </p>
        )}
        {matches.length > 1 && (
          <div className="space-y-1">
            <p className="text-sm text-olive">{t('Not the right place? Pick another match:', 'Bukan tempat yang betul? Pilih padanan lain:')}</p>
            <div className="flex flex-wrap gap-2">
              {matches.map((m) => {
                const active = coords?.lat === m.lat && coords?.lon === m.lon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setOrigin({ lat: m.lat, lon: m.lon }, m.label)}
                    aria-pressed={active}
                    className={`min-h-[44px] px-3 rounded-lg border text-sm text-left ${
                      active ? 'bg-sage-soft border-sage text-sage font-semibold' : 'bg-parchment border-stoneLine text-ink'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </form>

      {loc === 'ok' && originLabel && (
        <p className="flex items-center gap-2 rounded-xl bg-sage-soft border border-sage/20 px-3 py-2 text-base text-ink">
          <MapPin className="w-4 h-4 text-sage shrink-0" />
          <span className="min-w-0">
            {t('Showing', 'Menunjukkan')} {kindLabel(activeKind)} {t('near', 'berdekatan')} <strong>{originLabel}</strong>
          </span>
        </p>
      )}

      {locMessage && (
        <p role="alert" className="rounded-xl bg-terracotta-soft border border-terracotta/20 p-3 text-base text-ink">
          {locMessage} {t('The map below shows Selangor in the meantime.', 'Peta di bawah menunjukkan Selangor buat sementara.')}
        </p>
      )}
      {loc === 'ok' && coords && !inSelangorArea(coords) && (
        <p className="rounded-xl bg-brass-soft border border-brass/30 p-3 text-base text-ink">
          {t('You seem to be outside Selangor. The steps in this guide are for Selangor. Please check with your local authorities.', 'Anda kelihatan berada di luar Selangor. Langkah dalam panduan ini untuk Selangor. Sila semak dengan pihak berkuasa tempatan anda.')}
        </p>
      )}

      {/* In-app map preview */}
      <div className="rounded-xl overflow-hidden border border-stoneLine bg-parchment">
        <div className="relative w-full h-56">
          {!mapLoaded && (
            <div className="absolute inset-0 flex items-center justify-center gap-2 text-base text-olive">
              <LoaderCircle className="w-5 h-5 animate-spin motion-reduce:animate-none" /> {t('Loading map…', 'Memuatkan peta…')}
            </div>
          )}
          <iframe
            key={mapSrc}
            src={mapSrc}
            title={selected ? `${t('Map of', 'Peta')} ${selected.name}` : `${t('Map of nearby', 'Peta')} ${kindLabel(activeKind)}`}
            className="absolute inset-0 w-full h-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            onLoad={() => setMapLoaded(true)}
          />
        </div>
        <div className="flex items-center justify-between gap-2 p-2.5 bg-linen border-t border-stoneLine">
          <p className="text-sm text-olive min-w-0 truncate">
            {selected
              ? selected.name
              : coords
                ? `${kindLabel(activeKind)} ${t('near', 'berdekatan')} ${originLabel || t('you', 'anda')}`
                : `${kindLabel(activeKind)} ${t('in Selangor', 'di Selangor')}`}
          </p>
          <a
            href={mapOpenHref}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 min-h-[44px] px-3 rounded-lg border border-sage text-sage text-base font-semibold inline-flex items-center gap-1.5 hover:bg-sage-soft"
          >
            <ExternalLink className="w-4 h-4" /> {t('Open in Google Maps', 'Buka di Google Maps')}
          </a>
        </div>
      </div>

      {/* Nearest list (OpenStreetMap) */}
      {loc === 'ok' && listStatus === 'loading' && (
        <p className="flex items-center gap-2 text-base text-olive min-h-[44px]">
          <LoaderCircle className="w-5 h-5 animate-spin motion-reduce:animate-none" />
          {t('Listing the closest', 'Menyenaraikan')} {kindLabel(activeKind)}{t('…', ' terdekat…')}
        </p>
      )}
      {loc === 'ok' && listStatus === 'error' && (
        <div role="alert" className="rounded-xl bg-parchment border border-stoneLine p-3 space-y-1">
          <p className="text-base text-ink">
            {t('The list service is busy right now. The map above still shows nearby places.', 'Perkhidmatan senarai sibuk sekarang. Peta di atas masih menunjukkan tempat berdekatan.')}
          </p>
          {coords && (
            <button
              type="button"
              onClick={() => void loadList(activeKind, coords)}
              className="min-h-[44px] text-base font-semibold text-sage underline"
            >
              {t('Try the list again', 'Cuba senarai semula')}
            </button>
          )}
        </div>
      )}
      {loc === 'ok' && listStatus === 'ready' && list && list.length === 0 && (
        <p className="rounded-xl bg-parchment border border-stoneLine p-3 text-base text-ink">
          {t('No', 'Tiada')} {kindLabel(activeKind)} {t('within', 'dalam')} {RADIUS_M / 1000} km {t('in the map data. Use the map above or open Google Maps.', 'dalam data peta. Guna peta di atas atau buka Google Maps.')}
        </p>
      )}
      {loc === 'ok' && listStatus === 'ready' && list && list.length > 0 && (
        <ul className="space-y-2">
          {list.map((p) => {
            const isSel = selected?.id === p.id;
            return (
              <li
                key={p.id}
                className={`rounded-xl border p-3 space-y-2 ${isSel ? 'border-sage bg-sage-soft' : 'border-stoneLine bg-parchment'}`}
              >
                <button
                  type="button"
                  onClick={() => setSelected(isSel ? null : p)}
                  aria-pressed={isSel}
                  className="w-full min-h-[44px] flex items-start justify-between gap-2 text-left"
                >
                  <span className="text-base font-semibold text-ink leading-snug">{p.name}</span>
                  <span className="shrink-0 font-mono text-sm text-sage">{fmtDist(p.distanceKm)}</span>
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={directionsHref(p)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] rounded-lg bg-sage text-linen text-base font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Navigation className="w-4 h-4" /> {t('Directions', 'Arah')}
                  </a>
                  {p.phone ? (
                    <a
                      href={telHref(p.phone)}
                      className="min-h-[44px] rounded-lg border border-sage text-sage text-base font-semibold flex items-center justify-center gap-1.5"
                    >
                      <Phone className="w-4 h-4" /> {t('Call', 'Hubungi')}
                    </a>
                  ) : (
                    <span className="min-h-[44px] rounded-lg border border-stoneLine text-olive text-sm flex items-center justify-center text-center px-1">
                      {t('No number listed', 'Tiada nombor')}
                    </span>
                  )}
                </div>
                {p.phone && <p className="font-mono text-sm text-olive">{p.phone}</p>}
              </li>
            );
          })}
        </ul>
      )}

      {loc === 'ok' && (
        <button type="button" onClick={locate} className="min-h-[44px] text-base font-semibold text-sage underline">
          {t('Refresh my location', 'Kemas kini lokasi saya')}
        </button>
      )}

    </section>
  );
}

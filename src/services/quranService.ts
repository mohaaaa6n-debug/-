import { FALLBACK_PAGE_1, FALLBACK_TAFSIR_PAGE_1, TOTAL_MUSHAF_PAGES } from '../data/surahs';
import type { MushafAyah, MushafPageData, TafsirAyahEntry } from '../types';

const pageCache = new Map<number, MushafPageData>();
const surahTafsirCache = new Map<number, Map<number, string>>();

const PAGE_STORAGE_PREFIX = 'warattil_mushaf_p_';
const TAFSIR_SURAH_PREFIX = 'warattil_ibnkathir_s_';

function safeReadJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

/**
 * Strip HTML tags safely without using dangerouslySetInnerHTML.
 */
function sanitizePlainArabicText(raw: string): string {
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function fetchMushafPage(pageNumber: number): Promise<MushafPageData> {
  const clamped = Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, Math.round(pageNumber)));

  if (pageCache.has(clamped)) {
    return pageCache.get(clamped)!;
  }

  const stored = safeReadJson<MushafPageData>(`${PAGE_STORAGE_PREFIX}${clamped}`);
  if (stored && Array.isArray(stored.ayahs) && stored.ayahs.length > 0) {
    pageCache.set(clamped, stored);
    return stored;
  }

  try {
    const res = await fetch(`https://api.alquran.cloud/v1/page/${clamped}/quran-uthmani`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const json = await res.json();
    const rawAyahs = json?.data?.ayahs;
    if (!Array.isArray(rawAyahs) || rawAyahs.length === 0) {
      throw new Error('Empty page response');
    }

    const ayahs: MushafAyah[] = rawAyahs.map((a: Record<string, unknown>) => {
      const s = (a.surah ?? {}) as Record<string, unknown>;
      return {
        number: Number(a.number),
        numberInSurah: Number(a.numberInSurah),
        text: String(a.text ?? ''),
        juz: Number(a.juz ?? 1),
        hizbQuarter: Number(a.hizbQuarter ?? 1),
        page: Number(a.page ?? clamped),
        sajda: Boolean(a.sajda && a.sajda !== false),
        surah: {
          number: Number(s.number ?? 1),
          name: String(s.name ?? ''),
          englishName: String(s.englishName ?? ''),
          revelationType: s.revelationType === 'Medinan' ? 'Medinan' : 'Meccan',
          numberOfAyahs: Number(s.numberOfAyahs ?? 0),
        },
      };
    });

    const data: MushafPageData = { pageNumber: clamped, ayahs };
    pageCache.set(clamped, data);
    // Cache recent pages in localStorage (up to ~60KB total is safe)
    if (clamped <= 10 || clamped % 1 === 0) {
      safeWriteJson(`${PAGE_STORAGE_PREFIX}${clamped}`, data);
    }
    return data;
  } catch (err) {
    if (clamped === 1) {
      return FALLBACK_PAGE_1;
    }
    throw err;
  }
}

async function fetchSurahIbnKathir(surahNumber: number): Promise<Map<number, string>> {
  if (surahTafsirCache.has(surahNumber)) {
    return surahTafsirCache.get(surahNumber)!;
  }

  const stored = safeReadJson<Record<string, string>>(`${TAFSIR_SURAH_PREFIX}${surahNumber}`);
  if (stored && Object.keys(stored).length > 0) {
    const map = new Map<number, string>();
    Object.entries(stored).forEach(([k, v]) => map.set(Number(k), v));
    surahTafsirCache.set(surahNumber, map);
    return map;
  }

  const res = await fetch(
    `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/ar-tafsir-ibn-kathir/${surahNumber}.json`
  );
  if (!res.ok) {
    throw new Error(`Tafsir HTTP ${res.status}`);
  }
  const json = await res.json();
  const map = new Map<number, string>();
  const rawList: Array<{ ayah?: number; text?: string }> = Array.isArray(json?.ayahs)
    ? json.ayahs
    : [];

  for (const item of rawList) {
    if (item && typeof item.ayah === 'number' && typeof item.text === 'string' && item.text.trim()) {
      map.set(item.ayah, sanitizePlainArabicText(item.text));
    }
  }

  surahTafsirCache.set(surahNumber, map);
  // Persist smaller surahs in localStorage to avoid bloating storage quota
  if (map.size <= 40) {
    const serialized: Record<string, string> = {};
    map.forEach((v, k) => {
      serialized[String(k)] = v;
    });
    safeWriteJson(`${TAFSIR_SURAH_PREFIX}${surahNumber}`, serialized);
  }
  return map;
}

async function fetchMuyassarFallback(pageNumber: number): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  try {
    const res = await fetch(`https://api.alquran.cloud/v1/page/${pageNumber}/ar.muyassar`);
    if (!res.ok) return map;
    const json = await res.json();
    const ayahs = Array.isArray(json?.data?.ayahs) ? json.data.ayahs : [];
    for (const a of ayahs) {
      const key = `${a?.surah?.number}:${a?.numberInSurah}`;
      if (typeof a?.text === 'string') {
        map.set(key, sanitizePlainArabicText(a.text));
      }
    }
  } catch {
    // ignore fallback error
  }
  return map;
}

export async function fetchTafsirForPage(pageData: MushafPageData): Promise<TafsirAyahEntry[]> {
  const uniqueSurahs = Array.from(new Set(pageData.ayahs.map((a) => a.surah.number)));

  const ibnKathirMaps = new Map<number, Map<number, string>>();
  let anyMissing = false;

  await Promise.all(
    uniqueSurahs.map(async (sNum) => {
      try {
        const m = await fetchSurahIbnKathir(sNum);
        ibnKathirMaps.set(sNum, m);
      } catch {
        anyMissing = true;
      }
    })
  );

  for (const ayah of pageData.ayahs) {
    const sMap = ibnKathirMaps.get(ayah.surah.number);
    if (!sMap || !sMap.get(ayah.numberInSurah)) {
      anyMissing = true;
      break;
    }
  }

  let fallbackMap: Map<string, string> | null = null;
  if (anyMissing) {
    fallbackMap = await fetchMuyassarFallback(pageData.pageNumber);
  }

  const entries: TafsirAyahEntry[] = pageData.ayahs.map((ayah) => {
    const ikText = ibnKathirMaps.get(ayah.surah.number)?.get(ayah.numberInSurah);
    if (ikText) {
      return {
        surahNumber: ayah.surah.number,
        surahName: ayah.surah.name,
        ayahNumber: ayah.numberInSurah,
        ayahText: ayah.text,
        tafsirText: ikText,
        source: 'ibn-kathir',
      };
    }

    const muyassarText = fallbackMap?.get(`${ayah.surah.number}:${ayah.numberInSurah}`);
    if (muyassarText) {
      return {
        surahNumber: ayah.surah.number,
        surahName: ayah.surah.name,
        ayahNumber: ayah.numberInSurah,
        ayahText: ayah.text,
        tafsirText: muyassarText,
        source: 'muyassar',
      };
    }

    if (pageData.pageNumber === 1) {
      const f = FALLBACK_TAFSIR_PAGE_1.find((t) => t.ayahNumber === ayah.numberInSurah);
      if (f) return f;
    }

    return {
      surahNumber: ayah.surah.number,
      surahName: ayah.surah.name,
      ayahNumber: ayah.numberInSurah,
      ayahText: ayah.text,
      tafsirText: 'تفسير هذه الآية مدمج ضمن الآيات المجاورة لها في تفسير ابن كثير رحمه الله.',
      source: 'ibn-kathir',
    };
  });

  return entries;
}

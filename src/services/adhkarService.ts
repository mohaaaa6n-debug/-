import type { AdhkarCategoryGroup, NawawiHadithFull } from '../types';
import { NAWAWI_NOTES } from '../data/nawawiNotes';

const ADHKAR_CACHE_KEY = 'warattil_adhkar_hisn_v1';
const NAWAWI_CACHE_KEY = 'warattil_nawawi_v1';

interface RawAdhkarGroup {
  id?: number;
  category?: string;
  array?: Array<{ id?: number; text?: string; count?: number }>;
}

interface RawHadithEntry {
  hadithnumber?: number;
  text?: string;
}

const FALLBACK_ADHKAR: AdhkarCategoryGroup[] = [
  {
    id: 1,
    category: 'أذكار الصباح والمساء',
    items: [
      { id: 1, text: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.', count: 1 },
      { id: 2, text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ.', count: 100 },
      { id: 3, text: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.', count: 10 },
      { id: 4, text: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ.', count: 3 },
      { id: 5, text: 'رَضِيتُ بِاللَّهِ رَبَّاً، وَبِالْإِسْلَامِ دِيناً، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيَّاً.', count: 3 },
    ],
  },
  {
    id: 2,
    category: 'أذكار النوم',
    items: [
      { id: 1, text: 'بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ.', count: 1 },
      { id: 2, text: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا.', count: 1 },
      { id: 3, text: 'سُبْحَانَ اللَّهِ (33)، وَالْحَمْدُ لِلَّهِ (33)، وَاللَّهُ أَكْبَرُ (34).', count: 1 },
    ],
  },
  {
    id: 3,
    category: 'أذكار الدخول والخروج من المنزل',
    items: [
      { id: 1, text: 'دعاء الخروج من المنزل: بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ.', count: 1 },
      { id: 2, text: 'دعاء الدخول إلى المنزل: بِسْمِ اللَّهِ وَلَجْنَا، وَبِسْمِ اللَّهِ خَرَجْنَا، وَعَلَى رَبِّنَا تَوَكَّلْنَا، ثُمَّ لِيُسَلِّمْ عَلَى أَهْلِهِ.', count: 1 },
    ],
  },
  {
    id: 4,
    category: 'أذكار دخول والخروج من الخلاء',
    items: [
      { id: 1, text: 'دعاء دخول الخلاء: بِسْمِ اللَّهِ، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ.', count: 1 },
      { id: 2, text: 'دعاء الخروج من الخلاء: غُفْرَانَكَ.', count: 1 },
    ],
  },
  {
    id: 5,
    category: 'دعاء الركوب والسفر',
    items: [
      { id: 1, text: 'بِسْمِ اللَّهِ، الْحَمْدُ لِلَّهِ، سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ.', count: 1 },
    ],
  },
];

export async function fetchAllAdhkar(): Promise<AdhkarCategoryGroup[]> {
  try {
    const cached = localStorage.getItem(ADHKAR_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as AdhkarCategoryGroup[];
      if (Array.isArray(parsed) && parsed.length > 20) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }

  try {
    const res = await fetch('https://cdn.jsdelivr.net/gh/rn0x/Adhkar-json@main/adhkar.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const raw = (await res.json()) as RawAdhkarGroup[];
    if (!Array.isArray(raw) || raw.length === 0) throw new Error('Invalid adhkar JSON');

    const normalized: AdhkarCategoryGroup[] = raw
      .filter((g) => g && typeof g.category === 'string' && Array.isArray(g.array) && g.array.length > 0)
      .map((g, idx) => ({
        id: Number(g.id ?? idx + 1),
        category: String(g.category).trim(),
        items: (g.array ?? [])
          .filter((item) => item && typeof item.text === 'string' && item.text.trim().length > 0)
          .map((item, iIdx) => ({
            id: Number(item.id ?? iIdx + 1),
            text: String(item.text).trim(),
            count: Math.max(1, Number(item.count ?? 1)),
          })),
      }));

    try {
      localStorage.setItem(ADHKAR_CACHE_KEY, JSON.stringify(normalized));
    } catch {
      // ignore quota
    }
    return normalized;
  } catch {
    return FALLBACK_ADHKAR;
  }
}

export async function fetchNawawiHadiths(): Promise<NawawiHadithFull[]> {
  let rawMap = new Map<number, string>();

  try {
    const cached = localStorage.getItem(NAWAWI_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as Array<{ hadithnumber: number; text: string }>;
      if (Array.isArray(parsed) && parsed.length >= 40) {
        parsed.forEach((h) => rawMap.set(Number(h.hadithnumber), String(h.text)));
      }
    }
  } catch {
    // ignore
  }

  if (rawMap.size === 0) {
    try {
      const res = await fetch(
        'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-nawawi.min.json'
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const list: RawHadithEntry[] = Array.isArray(json?.hadiths) ? json.hadiths : [];
      if (list.length > 0) {
        const cleanList = list
          .filter((h) => typeof h.hadithnumber === 'number' && typeof h.text === 'string')
          .map((h) => ({
            hadithnumber: Number(h.hadithnumber),
            text: String(h.text).trim(),
          }));
        cleanList.forEach((h) => rawMap.set(h.hadithnumber, h.text));
        try {
          localStorage.setItem(NAWAWI_CACHE_KEY, JSON.stringify(cleanList));
        } catch {
          // ignore
        }
      }
    } catch {
      // handled gracefully below
    }
  }

  return NAWAWI_NOTES.map((note) => ({
    number: note.number,
    title: note.title,
    source: note.source,
    text: rawMap.get(note.number) ?? '',
    explanation: note.explanation,
    benefits: note.benefits,
  }));
}

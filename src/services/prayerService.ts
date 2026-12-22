import type { AdhanSettings, PrayerKey } from '../types';

export interface PrayerTimings {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

export interface PresetCity {
  label: string;
  city: string;
  country: string;
  method: number;
}

export const PRESET_CITIES: PresetCity[] = [
  { label: 'القاهرة، مصر', city: 'Cairo', country: 'Egypt', method: 5 },
  { label: 'الإسكندرية، مصر', city: 'Alexandria', country: 'Egypt', method: 5 },
  { label: 'الجيزة، مصر', city: 'Giza', country: 'Egypt', method: 5 },
  { label: 'مكة المكرمة، السعودية', city: 'Makkah', country: 'Saudi Arabia', method: 4 },
  { label: 'المدينة المنورة، السعودية', city: 'Madinah', country: 'Saudi Arabia', method: 4 },
  { label: 'الرياض، السعودية', city: 'Riyadh', country: 'Saudi Arabia', method: 4 },
  { label: 'جدة، السعودية', city: 'Jeddah', country: 'Saudi Arabia', method: 4 },
  { label: 'دبي، الإمارات', city: 'Dubai', country: 'United Arab Emirates', method: 16 },
  { label: 'عمّان، الأردن', city: 'Amman', country: 'Jordan', method: 23 },
  { label: 'الكويت، الكويت', city: 'Kuwait', country: 'Kuwait', method: 9 },
  { label: 'القدس، فلسطين', city: 'Jerusalem', country: 'Palestine', method: 3 },
  { label: 'الدوحة، قطر', city: 'Doha', country: 'Qatar', method: 10 },
  { label: 'الدار البيضاء، المغرب', city: 'Casablanca', country: 'Morocco', method: 21 },
  { label: 'الجزائر، الجزائر', city: 'Algiers', country: 'Algeria', method: 19 },
  { label: 'تونس، تونس', city: 'Tunis', country: 'Tunisia', method: 18 },
  { label: 'الخرطوم، السودان', city: 'Khartoum', country: 'Sudan', method: 5 },
  { label: 'بغداد، العراق', city: 'Baghdad', country: 'Iraq', method: 3 },
  { label: 'لندن، بريطانيا', city: 'London', country: 'United Kingdom', method: 3 },
];

export const ADHAN_SOUNDS: Array<{
  id: AdhanSettings['soundId'];
  label: string;
  url: string;
}> = [
  { id: 'makkah', label: 'أذان الحرم المكي', url: 'https://www.islamcan.com/audio/adhan/azan1.mp3' },
  { id: 'madinah', label: 'أذان المسجد النبوي', url: 'https://www.islamcan.com/audio/adhan/azan2.mp3' },
  { id: 'calm', label: 'أذان هادئ خاشع', url: 'https://www.islamcan.com/audio/adhan/azan3.mp3' },
];

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  Fajr: 'الفجر',
  Sunrise: 'الشروق',
  Dhuhr: 'الظهر',
  Asr: 'العصر',
  Maghrib: 'المغرب',
  Isha: 'العشاء',
};

const CACHE_KEY = 'warattil_prayer_timings_v1';

function cleanTime(raw: string): string {
  return String(raw ?? '').split(' ')[0].trim();
}

export async function fetchPrayerTimings(adhan: AdhanSettings): Promise<PrayerTimings> {
  const today = new Date().toISOString().slice(0, 10);
  const cacheSig = adhan.useGPS
    ? `gps_${adhan.latitude?.toFixed(2)}_${adhan.longitude?.toFixed(2)}_${adhan.method}_${today}`
    : `${adhan.city}_${adhan.country}_${adhan.method}_${today}`;

  try {
    const cachedRaw = localStorage.getItem(CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw) as { sig: string; timings: PrayerTimings };
      if (cached.sig === cacheSig && cached.timings?.Fajr) {
        return cached.timings;
      }
    }
  } catch {
    // ignore
  }

  let url: string;
  if (adhan.useGPS && typeof adhan.latitude === 'number' && typeof adhan.longitude === 'number') {
    const ts = Math.floor(Date.now() / 1000);
    url = `https://api.aladhan.com/v1/timings/${ts}?latitude=${adhan.latitude}&longitude=${adhan.longitude}&method=${adhan.method}`;
  } else {
    url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(adhan.city)}&country=${encodeURIComponent(adhan.country)}&method=${adhan.method}`;
  }

  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const t = json?.data?.timings;
  if (!t?.Fajr) throw new Error('Invalid timings response');

  const timings: PrayerTimings = {
    Fajr: cleanTime(t.Fajr),
    Sunrise: cleanTime(t.Sunrise),
    Dhuhr: cleanTime(t.Dhuhr),
    Asr: cleanTime(t.Asr),
    Maghrib: cleanTime(t.Maghrib),
    Isha: cleanTime(t.Isha),
  };

  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ sig: cacheSig, timings }));
  } catch {
    // ignore
  }
  return timings;
}

export function getNextPrayer(timings: PrayerTimings): {
  key: Exclude<PrayerKey, 'Sunrise'>;
  name: string;
  timeStr: string;
  remainingSeconds: number;
} {
  const order: Array<Exclude<PrayerKey, 'Sunrise'>> = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  const now = new Date();
  const nowSecs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  for (const key of order) {
    const [hh, mm] = timings[key].split(':').map(Number);
    const targetSecs = hh * 3600 + mm * 60;
    if (targetSecs > nowSecs) {
      return {
        key,
        name: PRAYER_LABELS[key],
        timeStr: timings[key],
        remainingSeconds: targetSecs - nowSecs,
      };
    }
  }

  const [fH, fM] = timings.Fajr.split(':').map(Number);
  const tomorrowFajr = 24 * 3600 + fH * 3600 + fM * 60;
  return {
    key: 'Fajr',
    name: PRAYER_LABELS.Fajr,
    timeStr: timings.Fajr,
    remainingSeconds: tomorrowFajr - nowSecs,
  };
}

export function formatTime12Ar(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const suffix = h >= 12 ? 'م' : 'ص';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const pad = (n: number) => String(n).padStart(2, '0');
  const toAr = (s: string) => s.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
  return `${toAr(String(h12))}:${toAr(pad(m))} ${suffix}`;
}

export function formatCountdown(totalSecs: number): string {
  const s = Math.max(0, Math.floor(totalSecs));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const toAr = (str: string) => str.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
  return `${toAr(pad(hrs))}:${toAr(pad(mins))}:${toAr(pad(secs))}`;
}

/**
 * Fallback soft harmonic Web Audio chime when external Adhan MP3 cannot play offline.
 */
export function playGentleAdhanChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [440, 523.25, 659.25, 587.33];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.45;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.9);
    });
  } catch {
    // ignore Web Audio failures
  }
}

export function getMinshawiAudioUrls(
  globalAyahNumber: number,
  surahNumber: number,
  ayahInSurah: number,
  style: 'murattal' | 'mujawwad'
): string[] {
  const sPad = String(surahNumber).padStart(3, '0');
  const aPad = String(ayahInSurah).padStart(3, '0');
  if (style === 'mujawwad') {
    return [
      `https://cdn.islamic.network/quran/audio/64/ar.minshawimujawwad/${globalAyahNumber}.mp3`,
      `https://everyayah.com/data/Minshawy_Mujawwad_192kbps/${sPad}${aPad}.mp3`,
      `https://cdn.islamic.network/quran/audio/128/ar.minshawi/${globalAyahNumber}.mp3`,
    ];
  }
  return [
    `https://cdn.islamic.network/quran/audio/128/ar.minshawi/${globalAyahNumber}.mp3`,
    `https://everyayah.com/data/Minshawy_Murattal_128kbps/${sPad}${aPad}.mp3`,
  ];
}

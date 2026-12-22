import type { AppSettings, DailyPrayerCompletion, DailyWirdRecord } from '../types';

const SETTINGS_KEY = 'warattil_settings_v1';
const WIRD_HISTORY_KEY = 'warattil_wird_history_v1';
const ADHKAR_PROGRESS_PREFIX = 'warattil_adhkar_prog_';
const PRAYER_COMPLETION_PREFIX = 'warattil_prayers_done_';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  quranFontSize: 28,
  tafsirFontSize: 16,
  lastReadPage: 1,
  bookmarks: [1],
  readHadiths: [],
  savedHadiths: [],
  completedTajweed: [],
  completedFiqh: [],
  completedSeerah: [],
  minshawiStyle: 'murattal',
  adhan: {
    enabled: false,
    city: 'Cairo',
    country: 'Egypt',
    cityLabel: 'القاهرة، مصر',
    method: 5,
    useGPS: false,
    soundId: 'makkah',
    volume: 0.9,
    prayersEnabled: {
      Fajr: true,
      Dhuhr: true,
      Asr: true,
      Maghrib: true,
      Isha: true,
    },
    prayerFollowUpEnabled: true,
    prayerFollowUpMinutes: 15,
  },
  morningNotification: {
    enabled: true,
    time: '07:00',
  },
};

export function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createEmptyWird(date: string): DailyWirdRecord {
  return {
    date,
    quranJuz: 0,
    quranChecked: false,
    adhkarChecked: false,
    salawatCount: 0,
    salawatTarget: 100,
    salawatChecked: false,
    hawqalaCount: 0,
    hawqalaTarget: 100,
    hawqalaChecked: false,
    customTasks: [],
  };
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      adhan: {
        ...DEFAULT_SETTINGS.adhan,
        ...(parsed.adhan ?? {}),
        prayersEnabled: {
          ...DEFAULT_SETTINGS.adhan.prayersEnabled,
          ...(parsed.adhan?.prayersEnabled ?? {}),
        },
      },
      morningNotification: {
        ...DEFAULT_SETTINGS.morningNotification,
        ...(parsed.morningNotification ?? {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadWirdHistory(): Record<string, DailyWirdRecord> {
  try {
    const raw = localStorage.getItem(WIRD_HISTORY_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, DailyWirdRecord>;
  } catch {
    return {};
  }
}

export function saveWirdHistory(history: Record<string, DailyWirdRecord>): void {
  try {
    localStorage.setItem(WIRD_HISTORY_KEY, JSON.stringify(history));
  } catch {
    // ignore
  }
}

export function loadAdhkarProgress(date: string): Record<string, number> {
  try {
    const raw = localStorage.getItem(`${ADHKAR_PROGRESS_PREFIX}${date}`);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, number>;
  } catch {
    return {};
  }
}

export function saveAdhkarProgress(date: string, progress: Record<string, number>): void {
  try {
    localStorage.setItem(`${ADHKAR_PROGRESS_PREFIX}${date}`, JSON.stringify(progress));
  } catch {
    // ignore
  }
}

export function loadPrayerCompletion(date: string): DailyPrayerCompletion {
  try {
    const raw = localStorage.getItem(`${PRAYER_COMPLETION_PREFIX}${date}`);
    if (!raw) return {};
    return JSON.parse(raw) as DailyPrayerCompletion;
  } catch {
    return {};
  }
}

export function savePrayerCompletion(date: string, completion: DailyPrayerCompletion): void {
  try {
    localStorage.setItem(`${PRAYER_COMPLETION_PREFIX}${date}`, JSON.stringify(completion));
  } catch {
    // ignore
  }
}

export function formatHijriDate(dateStr?: string): string {
  try {
    const d = dateStr ? new Date(`${dateStr}T12:00:00`) : new Date();
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(d);
  } catch {
    return '';
  }
}

export function formatGregorianDate(dateStr?: string): string {
  try {
    const d = dateStr ? new Date(`${dateStr}T12:00:00`) : new Date();
    return new Intl.DateTimeFormat('ar-EG', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(d);
  } catch {
    return dateStr ?? '';
  }
}

export function getLastNDays(days: number): string[] {
  const result: string[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    result.push(`${y}-${m}-${day}`);
  }
  return result;
}

export type AppTab = 'mushaf' | 'adhkar' | 'learning' | 'prophets' | 'adhan' | 'wird';

export type LearningSectionId =
  | 'hub'
  | 'tajweed'
  | 'fiqh'
  | 'sahih'
  | 'nawawi'
  | 'riyad'
  | 'asma'
  | 'muhlikat'
  | 'hearts'
  | 'quiz';

export type ThemeMode = 'light' | 'dark';

export interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  revelationType: 'Meccan' | 'Medinan';
  numberOfAyahs: number;
  startPage: number;
}

export interface JuzMeta {
  number: number;
  name: string;
  startPage: number;
}

export interface MushafAyah {
  number: number;
  numberInSurah: number;
  text: string;
  juz: number;
  hizbQuarter: number;
  page: number;
  sajda: boolean;
  surah: {
    number: number;
    name: string;
    englishName: string;
    revelationType: 'Meccan' | 'Medinan';
    numberOfAyahs: number;
  };
}

export interface MushafPageData {
  pageNumber: number;
  ayahs: MushafAyah[];
}

export interface TafsirAyahEntry {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  ayahText: string;
  tafsirText: string;
  source: 'ibn-kathir' | 'muyassar';
}

export interface AdhkarEntry {
  id: number;
  text: string;
  count: number;
}

export interface AdhkarCategoryGroup {
  id: number;
  category: string;
  items: AdhkarEntry[];
}

export interface NawawiNote {
  number: number;
  title: string;
  source: string;
  explanation: string;
  benefits: string[];
}

export interface NawawiHadithFull {
  number: number;
  title: string;
  text: string;
  source: string;
  explanation: string;
  benefits: string[];
}

export interface CustomWirdTask {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

export interface DailyWirdRecord {
  date: string; // YYYY-MM-DD
  quranJuz: number;
  quranChecked: boolean;
  adhkarChecked: boolean;
  adhkarNote?: string;
  salawatCount: number;
  salawatTarget: number;
  salawatChecked: boolean;
  hawqalaCount: number;
  hawqalaTarget: number;
  hawqalaChecked: boolean;
  customTasks: CustomWirdTask[];
}

export interface TajweedRuleItem {
  name: string;
  letters?: string;
  meaning: string;
  example: string;
  howToRead: string;
}

export interface TajweedLesson {
  id: number;
  title: string;
  level: string;
  summary: string;
  explanation: string[];
  rules: TajweedRuleItem[];
  goldenTip: string;
  quiz: {
    question: string;
    options: string[];
    correctIndex: number;
    feedback: string;
  };
}

export interface FiqhTopic {
  id: string;
  title: string;
  summary: string;
  points: Array<{
    label: string;
    detail: string;
  }>;
  note?: string;
}

export interface FiqhChapter {
  id: string;
  title: string;
  subtitle: string;
  topics: FiqhTopic[];
}

export type PrayerKey = 'Fajr' | 'Sunrise' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export type FardPrayerKey = Exclude<PrayerKey, 'Sunrise'>;

export type DailyPrayerCompletion = Partial<Record<FardPrayerKey, boolean>>;

export interface AdhanSettings {
  enabled: boolean;
  city: string;
  country: string;
  cityLabel: string;
  method: number; // Aladhan method ID (5 = Egypt, 4 = Makkah, 3 = MWL)
  useGPS: boolean;
  latitude?: number;
  longitude?: number;
  soundId: 'makkah' | 'madinah' | 'calm';
  volume: number; // 0..1
  prayersEnabled: {
    Fajr: boolean;
    Dhuhr: boolean;
    Asr: boolean;
    Maghrib: boolean;
    Isha: boolean;
  };
  lastPlayedPrayerKey?: string; // e.g. "2026-12-22_Fajr"
  prayerFollowUpEnabled: boolean;
  prayerFollowUpMinutes: number; // 10, 15, 20, 30
  lastFollowUpPrayerKey?: string; // e.g. "2026-12-22_Fajr_followup"
}

export interface MorningNotificationSettings {
  enabled: boolean;
  time: string; // HH:MM e.g. "07:00"
  lastShownDate?: string; // YYYY-MM-DD
}

export interface MorningMessage {
  id: number;
  greeting: string;
  message: string;
  dhikr: string;
}

export interface SeerahStage {
  id: string;
  order: number;
  title: string;
  period: string;
  era: 'pre-prophethood' | 'makkan' | 'madinan';
  summary: string;
  highlights: Array<{
    label: string;
    detail: string;
  }>;
  lesson: string;
}

export interface PropheticDailyAspect {
  id: string;
  title: string;
  subtitle: string;
  narration: string;
  points: string[];
  takeaway: string;
}

export interface PropheticWifeProfile {
  id: string;
  order: number;
  name: string;
  epithet: string;
  marriageYear: string;
  virtues: string;
  momentWithProphet: string;
  wisdom: string;
}

export interface PropheticCompanionProfile {
  id: string;
  order: number;
  name: string;
  title: string;
  bondWithProphet: string;
  memorableStory: string;
  lesson: string;
}

export interface SahihHadith {
  id: number;
  category: string;
  narrator: string;
  source: 'متفق عليه (البخاري ومسلم)' | 'رواه البخاري' | 'رواه مسلم';
  title: string;
  text: string;
  explanation: string;
  benefits: string[];
}

export interface ProphetStory {
  id: string;
  order: number;
  name: string;
  title: string;
  period: string;
  isFeatured?: boolean;
  shortSummary: string;
  kidsStory: string[];
  keyLessons: string[];
  moral: string;
}

export interface AppSettings {
  theme: ThemeMode;
  quranFontSize: number;
  tafsirFontSize: number;
  lastReadPage: number;
  bookmarks: number[];
  readHadiths: number[];
  savedHadiths: number[];
  completedTajweed: number[];
  completedFiqh: string[];
  completedSeerah: string[];
  minshawiStyle: 'murattal' | 'mujawwad';
  adhan: AdhanSettings;
  morningNotification: MorningNotificationSettings;
}

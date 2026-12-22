import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Headphones,
  List,
  Mic,
  MicOff,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  Square,
  X,
} from 'lucide-react';
import { JUZ_LIST, SURAHS, TOTAL_MUSHAF_PAGES, toArabicNumerals } from '../data/surahs';
import { getMinshawiAudioUrls } from '../services/prayerService';
import { fetchMushafPage, fetchTafsirForPage } from '../services/quranService';
import { evaluateRecitation, type RecitationEvaluation } from '../services/recitationService';
import type { MushafAyah, MushafPageData, TafsirAyahEntry } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface MushafViewProps {
  currentPage: number;
  onChangePage: (page: number) => void;
  bookmarks: number[];
  onToggleBookmark: (page: number) => void;
  quranFontSize: number;
  onChangeQuranFontSize: (size: number) => void;
  tafsirFontSize: number;
  onChangeTafsirFontSize: (size: number) => void;
  completedWirdCount: number;
  totalWirdCount: number;
  onOpenWird: () => void;
  onMarkQuranProgress: () => void;
  quranWirdChecked: boolean;
  minshawiStyle: 'murattal' | 'mujawwad';
  onChangeMinshawiStyle: (style: 'murattal' | 'mujawwad') => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const BASMALAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
const BASMALAH_ALT = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';

function stripLeadingBasmalah(text: string, surahNumber: number, ayahNumber: number): string {
  if (surahNumber === 1 || surahNumber === 9 || ayahNumber !== 1) return text;
  const trimmed = text.trim();
  if (trimmed.startsWith(BASMALAH)) {
    return trimmed.slice(BASMALAH.length).trim();
  }
  if (trimmed.startsWith(BASMALAH_ALT)) {
    return trimmed.slice(BASMALAH_ALT.length).trim();
  }
  const parts = trimmed.split(/\s+/);
  if (parts.length > 4 && parts[0].includes('سْم') && parts[3].includes('حِيم')) {
    return parts.slice(4).join(' ').trim();
  }
  return text;
}

export function MushafView({
  currentPage,
  onChangePage,
  bookmarks,
  onToggleBookmark,
  quranFontSize,
  onChangeQuranFontSize,
  tafsirFontSize,
  onChangeTafsirFontSize,
  completedWirdCount,
  totalWirdCount,
  onOpenWird,
  onMarkQuranProgress,
  quranWirdChecked,
  minshawiStyle,
  onChangeMinshawiStyle,
}: MushafViewProps) {
  const [pageData, setPageData] = useState<MushafPageData | null>(null);
  const [tafsirEntries, setTafsirEntries] = useState<TafsirAyahEntry[]>([]);
  const [loadingPage, setLoadingPage] = useState(true);
  const [loadingTafsir, setLoadingTafsir] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedAyahKey, setSelectedAyahKey] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<'both' | 'mushaf' | 'tafsir'>('both');
  const [indexOpen, setIndexOpen] = useState(false);
  const [indexTab, setIndexTab] = useState<'surahs' | 'juz' | 'bookmarks'>('surahs');
  const [indexSearch, setIndexSearch] = useState('');
  const [pageInput, setPageInput] = useState(String(currentPage));
  const [reloadNonce, setReloadNonce] = useState(0);

  // Audio playback state (Al-Minshawi)
  const [listenMode, setListenMode] = useState(false);
  const [playingAyahNumber, setPlayingAyahNumber] = useState<number | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioFallbackIndexRef = useRef(0);
  const currentUrlsRef = useRef<string[]>([]);

  // Recitation Mic state (Hide text + STT correction)
  const [isReciting, setIsReciting] = useState(false);
  const [hideTextForRecitation, setHideTextForRecitation] = useState(false);
  const [showFirstWordHint, setShowFirstWordHint] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [recitationResult, setRecitationResult] = useState<RecitationEvaluation | null>(null);
  const [recitationError, setRecitationError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const tafsirRefs = useRef<Map<string, HTMLElement>>(new Map());
  const tafsirContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPageInput(String(currentPage));
  }, [currentPage]);

  // Stop audio and recitation cleanly on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // Load page & Ibn Kathir Tafsir
  useEffect(() => {
    let active = true;
    setLoadingPage(true);
    setLoadingTafsir(true);
    setErrorMsg(null);
    setSelectedAyahKey(null);
    setRecitationResult(null);
    setLiveTranscript('');
    setRecitationError(null);
    setHideTextForRecitation(false);
    if (recognitionRef.current && isReciting) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsReciting(false);
    }

    fetchMushafPage(currentPage)
      .then((data) => {
        if (!active) return;
        setPageData(data);
        setLoadingPage(false);
        return fetchTafsirForPage(data);
      })
      .then((tafsir) => {
        if (!active || !tafsir) return;
        setTafsirEntries(tafsir);
        setLoadingTafsir(false);
      })
      .catch(() => {
        if (!active) return;
        setErrorMsg('تعذر تحميل الصفحة الآن. يرجى التحقق من الاتصال بالإنترنت والمحاولة مجدداً.');
        setLoadingPage(false);
        setLoadingTafsir(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, reloadNonce]);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsAudioPlaying(false);
    setAudioLoading(false);
    setPlayingAyahNumber(null);
    setAudioError(null);
  }, []);

  const playAyah = useCallback(
    (ayah: MushafAyah, styleOverride?: 'murattal' | 'mujawwad') => {
      const style = styleOverride ?? minshawiStyle;
      const urls = getMinshawiAudioUrls(
        ayah.number,
        ayah.surah.number,
        ayah.numberInSurah,
        style
      );
      currentUrlsRef.current = urls;
      audioFallbackIndexRef.current = 0;
      setAudioError(null);
      setAudioLoading(true);
      setPlayingAyahNumber(ayah.number);
      setSelectedAyahKey(`${ayah.surah.number}:${ayah.numberInSurah}`);

      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const audio = audioRef.current;
      audio.playbackRate = playbackRate;
      audio.src = urls[0];

      audio.oncanplay = () => setAudioLoading(false);
      audio.onplay = () => {
        setIsAudioPlaying(true);
        setAudioLoading(false);
      };
      audio.onpause = () => setIsAudioPlaying(false);
      audio.onerror = () => {
        const nextIdx = audioFallbackIndexRef.current + 1;
        if (nextIdx < currentUrlsRef.current.length) {
          audioFallbackIndexRef.current = nextIdx;
          audio.src = currentUrlsRef.current[nextIdx];
          audio.play().catch(() => {
            setAudioLoading(false);
            setIsAudioPlaying(false);
            setAudioError('تعذر تشغيل التلاوة الآن. تحقق من الاتصال بالإنترنت.');
          });
        } else {
          setAudioLoading(false);
          setIsAudioPlaying(false);
          setAudioError('تعذر تحميل تلاوة هذه الآية بصوت الشيخ المنشاوي حالياً.');
        }
      };
      audio.onended = () => {
        if (!pageData) return;
        const idx = pageData.ayahs.findIndex((a) => a.number === ayah.number);
        if (idx >= 0 && idx < pageData.ayahs.length - 1) {
          playAyah(pageData.ayahs[idx + 1], style);
        } else {
          setIsAudioPlaying(false);
          setPlayingAyahNumber(null);
        }
      };

      audio.play().catch(() => {
        setAudioLoading(false);
        setIsAudioPlaying(false);
        setAudioError('اضغط زر التشغيل للاستماع إلى الآية.');
      });
    },
    [minshawiStyle, pageData, playbackRate]
  );

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  const togglePlayPause = () => {
    if (!pageData || pageData.ayahs.length === 0) return;
    if (playingAyahNumber === null) {
      playAyah(pageData.ayahs[0]);
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    if (isAudioPlaying) {
      audio.pause();
    } else {
      audio.play().catch(() => {});
    }
  };

  const playOffsetAyah = (offset: number) => {
    if (!pageData || pageData.ayahs.length === 0) return;
    const currentIdx = pageData.ayahs.findIndex((a) => a.number === playingAyahNumber);
    const targetIdx = currentIdx === -1 ? 0 : currentIdx + offset;
    if (targetIdx >= 0 && targetIdx < pageData.ayahs.length) {
      playAyah(pageData.ayahs[targetIdx]);
    }
  };

  // Full cleaned expected page text for recitation check
  const expectedPageText = useMemo(() => {
    if (!pageData) return '';
    return pageData.ayahs
      .map((a) => stripLeadingBasmalah(a.text, a.surah.number, a.numberInSurah))
      .join(' ');
  }, [pageData]);

  const firstWordHint = useMemo(() => {
    if (!pageData) return '';
    return pageData.ayahs
      .map((a) => {
        const clean = stripLeadingBasmalah(a.text, a.surah.number, a.numberInSurah);
        const words = clean.split(/\s+/);
        return `${words[0] ?? ''} ... ﴿${toArabicNumerals(a.numberInSurah)}﴾`;
      })
      .join('  ');
  }, [pageData]);

  const startRecitationMic = () => {
    if (!pageData) return;
    stopAudio();
    setRecitationError(null);
    setRecitationResult(null);
    setLiveTranscript('');
    // Hide the text immediately when pressing Mic!
    setHideTextForRecitation(true);
    setShowFirstWordHint(false);

    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionInstance }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setRecitationError(
        'متصفحك لا يدعم التعرّف الصوتي المباشر. يمكنك استخدام Chrome على أندرويد أو الكمبيوتر لتفعيل التصحيح التلقائي، بينما تم إخفاء النص الآن لتسمّع بنفسك وتضغط «إظهار النص» للمراجعة.'
      );
      setIsReciting(true);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'ar-SA';
      rec.continuous = true;
      rec.interimResults = true;
      let latestFull = '';

      rec.onresult = (event) => {
        let full = '';
        for (let i = 0; i < event.results.length; i++) {
          full += `${event.results[i][0].transcript} `;
        }
        latestFull = full.trim();
        setLiveTranscript(latestFull);
      };

      rec.onerror = (event) => {
        if (event.error === 'not-allowed') {
          setRecitationError('يرجى السماح بالوصول إلى الميكروفون من إعدادات المتصفح لبدء التسميع.');
          setIsReciting(false);
        } else if (event.error === 'no-speech') {
          setRecitationError('لم يُلتقط صوت بعد — اقرأ بوضوح بالقرب من الميكروفون.');
        }
      };

      rec.onend = () => {
        setIsReciting(false);
        if (latestFull.trim().length > 0) {
          setRecitationResult(evaluateRecitation(expectedPageText, latestFull));
          setHideTextForRecitation(false);
        }
      };

      recognitionRef.current = rec;
      rec.start();
      setIsReciting(true);
    } catch {
      setRecitationError('تعذر تشغيل الميكروفون حالياً. يمكنك المراجعة بإظهار النص يدوياً.');
      setIsReciting(false);
    }
  };

  const stopRecitationMic = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setIsReciting(false);
    setHideTextForRecitation(false);
    if (liveTranscript.trim().length > 0) {
      setRecitationResult(evaluateRecitation(expectedPageText, liveTranscript));
    }
  };

  const clearRecitationMode = () => {
    stopRecitationMic();
    setRecitationResult(null);
    setLiveTranscript('');
    setRecitationError(null);
    setHideTextForRecitation(false);
  };

  // Group ayahs by surah on the current Mushaf page
  const surahGroups = useMemo(() => {
    if (!pageData) return [];
    const groups: Array<{
      surah: MushafAyah['surah'];
      ayahs: MushafAyah[];
    }> = [];
    for (const ayah of pageData.ayahs) {
      const last = groups[groups.length - 1];
      if (!last || last.surah.number !== ayah.surah.number) {
        groups.push({ surah: ayah.surah, ayahs: [ayah] });
      } else {
        last.ayahs.push(ayah);
      }
    }
    return groups;
  }, [pageData]);

  const pageMeta = useMemo(() => {
    if (!pageData || pageData.ayahs.length === 0) return null;
    const first = pageData.ayahs[0];
    const juz = first.juz;
    const hizb = Math.ceil(first.hizbQuarter / 4);
    const surahNames = Array.from(
      new Set(pageData.ayahs.map((a) => a.surah.name.replace(/^سُورَةُ\s*/, '')))
    );
    return { juz, hizb, surahNames };
  }, [pageData]);

  const playingAyahMeta = useMemo(() => {
    if (!pageData || playingAyahNumber === null) return null;
    return pageData.ayahs.find((a) => a.number === playingAyahNumber) ?? null;
  }, [pageData, playingAyahNumber]);

  const isBookmarked = bookmarks.includes(currentPage);

  const handleAyahClick = (ayah: MushafAyah) => {
    const key = `${ayah.surah.number}:${ayah.numberInSurah}`;
    setSelectedAyahKey(key);

    if (listenMode) {
      playAyah(ayah);
      return;
    }

    if (mobilePane === 'mushaf') {
      setMobilePane('tafsir');
    }
    requestAnimationFrame(() => {
      const el = tafsirRefs.current.get(key);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  };

  const handlePageJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(pageInput, 10);
    if (!Number.isNaN(num) && num >= 1 && num <= TOTAL_MUSHAF_PAGES) {
      onChangePage(num);
    } else {
      setPageInput(String(currentPage));
    }
  };

  const filteredSurahs = useMemo(() => {
    const q = indexSearch.trim().toLowerCase();
    if (!q) return SURAHS;
    return SURAHS.filter(
      (s) =>
        s.name.includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        String(s.number) === q
    );
  }, [indexSearch]);

  const hasFallbackMuyassar = tafsirEntries.some((t) => t.source === 'muyassar');

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-6 pb-28 md:pb-12">
      {/* Quiet Editorial Toolbar Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-4 border-b border-[#E2DACB] dark:border-[#2C352F]">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setIndexOpen(true)}
            className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#14532D] hover:bg-[#0F3F22] dark:bg-[#2E7D52] dark:hover:bg-[#389462] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <List className="w-4 h-4" />
            <span>فهرس السور</span>
          </button>

          <form onSubmit={handlePageJumpSubmit} className="inline-flex items-center gap-1.5">
            <label
              htmlFor="mushaf-page-input"
              className="text-xs text-[#57534E] dark:text-[#A8A29E] whitespace-nowrap"
            >
              صفحة
            </label>
            <input
              id="mushaf-page-input"
              type="number"
              min={1}
              max={TOTAL_MUSHAF_PAGES}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              className="w-16 h-10 px-2 text-center text-sm font-medium tabular-nums rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-[#1C1917] dark:text-[#EFECE6] focus:outline-none focus:ring-2 focus:ring-[#14532D]"
            />
            <span className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums whitespace-nowrap">
              / {toArabicNumerals(TOTAL_MUSHAF_PAGES)}
            </span>
          </form>

          {pageMeta && (
            <div className="hidden xl:flex items-center gap-2 text-xs text-[#57534E] dark:text-[#A8A29E]">
              <span aria-hidden="true">·</span>
              <span>{pageMeta.surahNames.join('، ')}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">الجزء {toArabicNumerals(pageMeta.juz)}</span>
            </div>
          )}
        </div>

        {/* Audio (Minshawi), Recitation Mic, Font, Bookmark, Wird, Install */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Minshawi Headphones Listen Toggle */}
          <button
            type="button"
            onClick={() => {
              const next = !listenMode;
              setListenMode(next);
              if (next && pageData && pageData.ayahs.length > 0 && !isAudioPlaying) {
                playAyah(pageData.ayahs[0]);
              }
            }}
            aria-label="الاستماع بصوت الشيخ المنشاوي"
            className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              listenMode || isAudioPlaying
                ? 'border-[#14532D] bg-[#14532D] text-white dark:border-[#4ADE80] dark:bg-[#2E7D52]'
                : 'border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-[#14532D] dark:text-[#6EE7A0] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]'
            }`}
          >
            <Headphones className="w-3.5 h-3.5" />
            <span>سماع (المنشاوي)</span>
          </button>

          {/* Recitation Mic Button (hides Quran text!) */}
          <button
            type="button"
            onClick={() => {
              if (isReciting || hideTextForRecitation) {
                stopRecitationMic();
              } else {
                startRecitationMic();
              }
            }}
            aria-label="مايك التسميع وإخفاء النص"
            className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isReciting || hideTextForRecitation
                ? 'border-red-700 bg-red-700 text-white'
                : 'border-[#9A7432]/45 bg-[#9A7432]/10 text-[#7A5A22] dark:border-[#C9A45C]/45 dark:text-[#E5C989] hover:bg-[#9A7432]/18'
            }`}
          >
            {isReciting || hideTextForRecitation ? (
              <>
                <MicOff className="w-3.5 h-3.5" />
                <span>إيقاف وتصحيح</span>
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5" />
                <span>تسميع (إخفاء النص)</span>
              </>
            )}
          </button>

          {/* Font size control */}
          <div className="inline-flex items-center rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] overflow-hidden">
            <button
              type="button"
              onClick={() => {
                onChangeQuranFontSize(Math.max(22, quranFontSize - 2));
                onChangeTafsirFontSize(Math.max(14, tafsirFontSize - 1));
              }}
              aria-label="تصغير الخط"
              className="min-h-[36px] min-w-[34px] inline-flex items-center justify-center text-[#57534E] dark:text-[#A8A29E] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                onChangeQuranFontSize(Math.min(40, quranFontSize + 2));
                onChangeTafsirFontSize(Math.min(22, tafsirFontSize + 1));
              }}
              aria-label="تكبير الخط"
              className="min-h-[36px] min-w-[34px] inline-flex items-center justify-center text-[#57534E] dark:text-[#A8A29E] border-r border-[#E2DACB] dark:border-[#2C352F] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onToggleBookmark(currentPage)}
            aria-label={isBookmarked ? 'إزالة العلامة المرجعية' : 'حفظ علامة مرجعية'}
            className={`min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border text-xs font-medium transition-colors ${
              isBookmarked
                ? 'border-[#9A7432] bg-[#9A7432]/10 text-[#7A5A22] dark:border-[#C9A45C] dark:text-[#E5C989]'
                : 'border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-[#57534E] dark:text-[#A8A29E] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
          </button>

          <button
            type="button"
            onClick={onOpenWird}
            className="min-h-[38px] inline-flex items-center px-3 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-[#1C1917] dark:text-[#EFECE6] hover:bg-[#EFEAE0] dark:hover:bg-[#202722] text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums"
          >
            ورد اليوم {toArabicNumerals(completedWirdCount)}/{toArabicNumerals(totalWirdCount)}
          </button>

          <PWAInstallButton />
        </div>
      </div>

      {/* Minshawi Audio Player Strip (shown when listening mode or audio active) */}
      {(listenMode || playingAyahNumber !== null) && (
        <div className="mb-4 px-4 py-3 rounded-xl border border-[#14532D]/30 dark:border-[#4ADE80]/30 bg-[#ECFDF3]/70 dark:bg-[#15241B] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Headphones className="w-4 h-4 text-[#14532D] dark:text-[#6EE7A0] shrink-0" />
            <div className="text-xs min-w-0">
              <div className="font-semibold text-[#14532D] dark:text-[#6EE7A0] truncate">
                الشيخ محمد صديق المنشاوي ({minshawiStyle === 'murattal' ? 'مرتّل' : 'مجوّد'})
              </div>
              <div className="text-[#57534E] dark:text-[#A8A29E] truncate tabular-nums">
                {playingAyahMeta
                  ? `${playingAyahMeta.surah.name.replace(/^سُورَةُ\s*/, 'سورة ')} · الآية ${toArabicNumerals(playingAyahMeta.numberInSurah)}`
                  : 'اضغط على أي آية في الصفحة للاستماع إليها'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  onChangeMinshawiStyle('murattal');
                  if (playingAyahMeta) playAyah(playingAyahMeta, 'murattal');
                }}
                className={`px-2 py-1 rounded ${
                  minshawiStyle === 'murattal'
                    ? 'bg-[#14532D] text-white dark:bg-[#2E7D52]'
                    : 'text-[#57534E] dark:text-[#A8A29E]'
                }`}
              >
                مرتّل
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeMinshawiStyle('mujawwad');
                  if (playingAyahMeta) playAyah(playingAyahMeta, 'mujawwad');
                }}
                className={`px-2 py-1 rounded ${
                  minshawiStyle === 'mujawwad'
                    ? 'bg-[#14532D] text-white dark:bg-[#2E7D52]'
                    : 'text-[#57534E] dark:text-[#A8A29E]'
                }`}
              >
                مجوّد
              </button>
            </div>

            <select
              value={playbackRate}
              onChange={(e) => setPlaybackRate(Number(e.target.value))}
              aria-label="سرعة التلاوة"
              className="h-8 px-1.5 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-xs tabular-nums"
            >
              <option value={0.75}>٠٫٧٥x</option>
              <option value={1}>١x</option>
              <option value={1.25}>١٫٢٥x</option>
            </select>

            <button
              type="button"
              onClick={() => playOffsetAyah(-1)}
              aria-label="الآية السابقة"
              className="w-8 h-8 rounded-lg bg-white dark:bg-[#181D1A] border border-[#E2DACB] dark:border-[#2C352F] inline-flex items-center justify-center"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={togglePlayPause}
              aria-label={isAudioPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
              className="w-9 h-9 rounded-lg bg-[#14532D] dark:bg-[#2E7D52] text-white inline-flex items-center justify-center"
            >
              {audioLoading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : isAudioPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => playOffsetAyah(1)}
              aria-label="الآية التالية"
              className="w-8 h-8 rounded-lg bg-white dark:bg-[#181D1A] border border-[#E2DACB] dark:border-[#2C352F] inline-flex items-center justify-center"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                stopAudio();
                setListenMode(false);
              }}
              aria-label="إغلاق مشغل الصوت"
              className="w-8 h-8 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 inline-flex items-center justify-center text-[#57534E] dark:text-[#A8A29E]"
            >
              <Square className="w-3.5 h-3.5" />
            </button>
          </div>

          {audioError && (
            <p className="w-full text-[11px] text-red-700 dark:text-red-300">{audioError}</p>
          )}
        </div>
      )}

      {/* Recitation Correction Result Banner */}
      {recitationResult && !hideTextForRecitation && (
        <div className="mb-4 p-4 rounded-xl border border-[#14532D]/35 dark:border-[#4ADE80]/30 bg-white dark:bg-[#181D1A] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-editorial text-lg font-bold text-[#14532D] dark:text-[#6EE7A0]">
                نتيجة تصحيح التلاوة
              </h3>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E] tabular-nums">
                نسبة المطابقة: <strong>{toArabicNumerals(recitationResult.accuracyPct)}٪</strong> (
                {toArabicNumerals(recitationResult.correctCount)} من{' '}
                {toArabicNumerals(recitationResult.totalCount)} كلمة) · الأخضر صحيح والأحمر يحتاج مراجعة
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={startRecitationMic}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-[#14532D] text-white text-xs font-medium"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>إعادة التسميع</span>
              </button>
              <button
                type="button"
                onClick={clearRecitationMode}
                className="min-h-[36px] px-3 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] text-xs"
              >
                إغلاق
              </button>
            </div>
          </div>

          <p className="font-quran text-xl leading-[2.1] flex flex-wrap gap-x-1.5 gap-y-1">
            {recitationResult.words.map((w, i) => (
              <span
                key={i}
                className={
                  w.status === 'correct'
                    ? 'text-[#14532D] dark:text-[#6EE7A0]'
                    : 'text-red-700 dark:text-red-300 underline decoration-red-500/70 underline-offset-4 bg-red-500/8 rounded px-1'
                }
              >
                {w.original}
              </span>
            ))}
          </p>
        </div>
      )}

      {/* Mobile Pane Switcher */}
      <div className="lg:hidden flex items-center gap-1 p-1 mb-4 rounded-xl bg-[#EFEAE0] dark:bg-[#181D1A] border border-[#E2DACB] dark:border-[#2C352F]">
        {(
          [
            { id: 'both', label: 'المصحف والتفسير' },
            { id: 'mushaf', label: 'المصحف فقط' },
            { id: 'tafsir', label: 'التفسير فقط' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMobilePane(tab.id)}
            className={`flex-1 min-h-[38px] px-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              mobilePane === tab.id
                ? 'bg-white dark:bg-[#202722] text-[#14532D] dark:text-[#6EE7A0] shadow-xs'
                : 'text-[#57534E] dark:text-[#A8A29E]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Error State */}
      {errorMsg && (
        <div className="mb-6 p-6 rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-center">
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mb-4">{errorMsg}</p>
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#14532D] text-white text-sm font-medium hover:bg-[#0F3F22]"
          >
            <RefreshCw className="w-4 h-4" />
            <span>إعادة المحاولة</span>
          </button>
        </div>
      )}

      {/* Main 2-Column Reading Spread (Mushaf Page + Ibn Kathir Tafsir) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Mushaf Column */}
        <section
          aria-label="صفحة المصحف الشريف"
          className={`${
            mobilePane === 'tafsir' ? 'hidden lg:flex' : 'flex'
          } lg:col-span-6 flex-col rounded-2xl border border-[#D8CEBC] dark:border-[#2C352F] bg-[#FFFDF8] dark:bg-[#161B18] mushaf-frame overflow-hidden`}
        >
          {/* Mushaf Page Top Strip */}
          <div className="px-5 py-3 border-b border-[#E7DEC9] dark:border-[#2C352F] flex items-center justify-between text-xs text-[#57534E] dark:text-[#A8A29E]">
            <span className="font-medium tabular-nums">
              {pageMeta ? `الجزء ${toArabicNumerals(pageMeta.juz)}` : 'المصحف الشريف'}
            </span>
            <span className="font-editorial text-sm font-bold text-[#14532D] dark:text-[#6EE7A0]">
              {pageMeta ? pageMeta.surahNames.join(' · ') : 'القرآن الكريم'}
            </span>
            <span className="tabular-nums">ص {toArabicNumerals(currentPage)}</span>
          </div>

          {/* Mushaf Script Body (Hidden during Recitation Mic mode!) */}
          <div className="flex-1 p-5 sm:p-7 md:p-8 flex flex-col justify-start">
            {loadingPage ? (
              <div className="space-y-4 py-10 animate-pulse">
                <div className="h-8 bg-[#EFEAE0] dark:bg-[#202722] rounded-lg w-2/3 mx-auto" />
                <div className="h-5 bg-[#EFEAE0] dark:bg-[#202722] rounded w-full" />
                <div className="h-5 bg-[#EFEAE0] dark:bg-[#202722] rounded w-11/12" />
                <div className="h-5 bg-[#EFEAE0] dark:bg-[#202722] rounded w-full" />
              </div>
            ) : hideTextForRecitation ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4 space-y-5">
                <div className="w-16 h-16 rounded-2xl bg-red-700/10 text-red-700 dark:bg-red-500/15 dark:text-red-300 inline-flex items-center justify-center">
                  <Mic className="w-8 h-8" />
                </div>

                <div>
                  <h3 className="font-editorial text-2xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                    تم إخفاء النص للتسميع من حفظك
                  </h3>
                  <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-1">
                    {isReciting
                      ? 'الميكروفون يستمع الآن — اتلُ الآيات بوضوح ثم اضغط «إيقاف وتصحيح التلاوة».'
                      : 'اضغط «إظهار النص والمراجعة» لعرض الآيات.'}
                  </p>
                </div>

                {showFirstWordHint && (
                  <p className="font-quran text-lg text-[#9A7432] dark:text-[#E5C989] bg-[#F4EFE3] dark:bg-[#202722] rounded-xl px-4 py-3 leading-loose max-w-md">
                    {firstWordHint}
                  </p>
                )}

                {liveTranscript && (
                  <div className="w-full max-w-md rounded-xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] p-3.5 text-right">
                    <div className="text-[11px] text-[#78716C] dark:text-[#A8A29E] mb-1">
                      ما تم سماعه منك:
                    </div>
                    <p className="text-sm text-[#1C1917] dark:text-[#EFECE6] leading-relaxed">
                      {liveTranscript}
                    </p>
                  </div>
                )}

                {recitationError && (
                  <p className="text-xs text-red-700 dark:text-red-300 max-w-md leading-relaxed">
                    {recitationError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowFirstWordHint((v) => !v)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-xs font-medium"
                  >
                    {showFirstWordHint ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    <span>{showFirstWordHint ? 'إخفاء التلميح' : 'تلميح أول كلمة'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={stopRecitationMic}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-semibold"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>إيقاف وتصحيح التلاوة</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <p className="text-[11px] text-[#78716C] dark:text-[#A8A29E] text-center">
                  {listenMode
                    ? 'وضع الاستماع مفعّل — اضغط على أي آية للاستماع لها بصوت الشيخ المنشاوي'
                    : 'اضغط على أي آية لعرض تفسيرها، أو فعّل سماعة «سماع (المنشاوي)» للاستماع'}
                </p>

                {surahGroups.map((group) => {
                  const startsAtFirstAyah = group.ayahs[0]?.numberInSurah === 1;
                  const showBasmalah =
                    startsAtFirstAyah && group.surah.number !== 1 && group.surah.number !== 9;
                  return (
                    <div key={group.surah.number}>
                      {startsAtFirstAyah && (
                        <div className="mb-5 text-center">
                          <div className="py-2.5 px-4 border-y border-[#9A7432]/40 dark:border-[#C9A45C]/35 bg-[#F4EFE3]/70 dark:bg-[#1E2420] rounded-lg">
                            <h2 className="font-editorial text-xl md:text-2xl font-bold text-[#14532D] dark:text-[#6EE7A0]">
                              {group.surah.name}
                            </h2>
                            <p className="text-[11px] text-[#78716C] dark:text-[#A8A29E] mt-0.5">
                              {group.surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} ·{' '}
                              {toArabicNumerals(group.surah.numberOfAyahs)} آية
                            </p>
                          </div>
                          {showBasmalah && (
                            <p
                              className="font-quran text-[#1C1917] dark:text-[#EFECE6] mt-4"
                              style={{ fontSize: `${Math.max(22, quranFontSize - 2)}px`, lineHeight: 2 }}
                            >
                              بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                            </p>
                          )}
                        </div>
                      )}

                      <p
                        dir="rtl"
                        className="font-quran text-right sm:text-justify text-[#1C1917] dark:text-[#F1EFEA]"
                        style={{
                          fontSize: `${quranFontSize}px`,
                          lineHeight: 2.15,
                        }}
                      >
                        {group.ayahs.map((ayah) => {
                          const key = `${ayah.surah.number}:${ayah.numberInSurah}`;
                          const isSelected = selectedAyahKey === key;
                          const isPlayingThis = playingAyahNumber === ayah.number;
                          const displayText = stripLeadingBasmalah(
                            ayah.text,
                            ayah.surah.number,
                            ayah.numberInSurah
                          );
                          return (
                            <span
                              key={ayah.number}
                              onClick={() => handleAyahClick(ayah)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  handleAyahClick(ayah);
                                }
                              }}
                              title={
                                listenMode
                                  ? 'اضغط للاستماع بصوت الشيخ المنشاوي'
                                  : 'اضغط لعرض تفسير هذه الآية'
                              }
                              className={`inline cursor-pointer rounded px-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] ${
                                isPlayingThis
                                  ? 'bg-[#14532D]/18 dark:bg-[#4ADE80]/22'
                                  : isSelected
                                  ? 'bg-[#14532D]/10 dark:bg-[#4ADE80]/14'
                                  : 'hover:bg-[#9A7432]/10 dark:hover:bg-[#C9A45C]/12'
                              }`}
                            >
                              {displayText}{' '}
                              <span className="inline-flex items-center justify-center mx-1 font-editorial text-[#9A7432] dark:text-[#C9A45C] text-[0.78em] tabular-nums select-none">
                                ﴿{toArabicNumerals(ayah.numberInSurah)}﴾
                              </span>{' '}
                            </span>
                          );
                        })}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Mushaf Footer Navigation */}
          <div className="px-4 py-3 border-t border-[#E7DEC9] dark:border-[#2C352F] bg-[#F4EFE3]/45 dark:bg-[#181D1A] flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => onChangePage(Math.max(1, currentPage - 1))}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#202722] text-[#1C1917] dark:text-[#EFECE6] text-xs font-medium hover:bg-[#EFEAE0] dark:hover:bg-[#29322C] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <ChevronRight className="w-4 h-4" />
              <span>الصفحة السابقة</span>
            </button>

            <button
              type="button"
              onClick={onMarkQuranProgress}
              className={`min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap ${
                quranWirdChecked
                  ? 'bg-[#14532D]/12 text-[#14532D] dark:bg-[#4ADE80]/15 dark:text-[#6EE7A0]'
                  : 'text-[#57534E] dark:text-[#A8A29E] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]'
              }`}
            >
              {quranWirdChecked ? <Check className="w-3.5 h-3.5" /> : <BookOpen className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {quranWirdChecked ? 'تم تسجيل ورد القرآن' : 'أضف لورد اليوم'}
              </span>
            </button>

            <button
              type="button"
              disabled={currentPage >= TOTAL_MUSHAF_PAGES}
              onClick={() => onChangePage(Math.min(TOTAL_MUSHAF_PAGES, currentPage + 1))}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#202722] text-[#1C1917] dark:text-[#EFECE6] text-xs font-medium hover:bg-[#EFEAE0] dark:hover:bg-[#29322C] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <span>الصفحة التالية</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Tafsir Ibn Kathir Column */}
        <section
          aria-label="تفسير ابن كثير للصفحة"
          className={`${
            mobilePane === 'mushaf' ? 'hidden lg:flex' : 'flex'
          } lg:col-span-6 flex-col rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] overflow-hidden lg:max-h-[calc(100vh-11rem)]`}
        >
          <div className="px-5 py-3 border-b border-[#E2DACB] dark:border-[#2C352F] flex items-center justify-between gap-2 shrink-0">
            <div>
              <h2 className="font-editorial text-lg font-bold text-[#1C1917] dark:text-[#EFECE6]">
                تفسير ابن كثير
              </h2>
              <p className="text-[11px] text-[#78716C] dark:text-[#A8A29E]">
                تفسير آيات الصفحة {toArabicNumerals(currentPage)} · اضغط أيقونة السماعة للاستماع بصوت المنشاوي
                {hasFallbackMuyassar ? ' (مع استكمال من الميسّر)' : ''}
              </p>
            </div>
            {selectedAyahKey && (
              <button
                type="button"
                onClick={() => setSelectedAyahKey(null)}
                className="text-xs text-[#14532D] dark:text-[#6EE7A0] hover:underline whitespace-nowrap shrink-0"
              >
                عرض الكل
              </button>
            )}
          </div>

          <div
            ref={tafsirContainerRef}
            className="flex-1 overflow-y-auto reading-scroll p-5 md:p-6 space-y-6"
          >
            {loadingTafsir ? (
              <div className="space-y-5 animate-pulse">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="space-y-2 pb-5 border-b border-[#EFEAE0] dark:border-[#2C352F]">
                    <div className="h-4 bg-[#EFEAE0] dark:bg-[#202722] rounded w-1/3" />
                    <div className="h-3.5 bg-[#EFEAE0] dark:bg-[#202722] rounded w-full" />
                    <div className="h-3.5 bg-[#EFEAE0] dark:bg-[#202722] rounded w-11/12" />
                  </div>
                ))}
              </div>
            ) : tafsirEntries.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E]">
                لا يوجد تفسير محمّل لهذه الصفحة حالياً.
              </div>
            ) : (
              tafsirEntries.map((entry) => {
                const key = `${entry.surahNumber}:${entry.ayahNumber}`;
                const isHighlighted = selectedAyahKey === key;
                const matchingAyah = pageData?.ayahs.find(
                  (a) => a.surah.number === entry.surahNumber && a.numberInSurah === entry.ayahNumber
                );
                const isThisPlaying = matchingAyah && playingAyahNumber === matchingAyah.number && isAudioPlaying;
                return (
                  <article
                    key={key}
                    ref={(el) => {
                      if (el) tafsirRefs.current.set(key, el);
                      else tafsirRefs.current.delete(key);
                    }}
                    className={`pb-6 border-b border-[#EFEAE0] dark:border-[#262E29] last:border-b-0 last:pb-0 transition-colors rounded-xl ${
                      isHighlighted ? 'bg-[#14532D]/5 dark:bg-[#4ADE80]/8 p-4 -mx-2' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2 text-xs text-[#78716C] dark:text-[#A8A29E]">
                      <span className="font-medium text-[#14532D] dark:text-[#6EE7A0]">
                        {entry.surahName.replace(/^سُورَةُ\s*/, 'سورة ')} · الآية{' '}
                        {toArabicNumerals(entry.ayahNumber)}
                      </span>
                      <div className="flex items-center gap-2">
                        {matchingAyah && (
                          <button
                            type="button"
                            onClick={() => (isThisPlaying ? stopAudio() : playAyah(matchingAyah))}
                            aria-label="الاستماع للآية بصوت الشيخ المنشاوي"
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] transition-colors ${
                              isThisPlaying
                                ? 'border-[#14532D] bg-[#14532D] text-white dark:bg-[#2E7D52]'
                                : 'border-[#E2DACB] dark:border-[#2C352F] text-[#14532D] dark:text-[#6EE7A0] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]'
                            }`}
                          >
                            {isThisPlaying ? <Pause className="w-3 h-3" /> : <Headphones className="w-3 h-3" />}
                            <span>{isThisPlaying ? 'إيقاف' : 'المنشاوي'}</span>
                          </button>
                        )}
                        <span>{entry.source === 'ibn-kathir' ? 'ابن كثير' : 'الميسّر'}</span>
                      </div>
                    </div>

                    <p className="font-quran text-[#1C1917] dark:text-[#EFECE6] text-base leading-relaxed mb-3 bg-[#F8F5EE] dark:bg-[#111412] rounded-lg px-3.5 py-2">
                      ﴿ {stripLeadingBasmalah(entry.ayahText, entry.surahNumber, entry.ayahNumber)} ﴾
                    </p>

                    <div
                      className="text-[#292524] dark:text-[#D6D3D1] whitespace-pre-line"
                      style={{ fontSize: `${tafsirFontSize}px`, lineHeight: 1.9 }}
                    >
                      {entry.tafsirText}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Searchable Surah / Juz / Bookmarks Drawer */}
      {indexOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-start bg-black/45 backdrop-blur-[2px]"
          onClick={() => setIndexOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="فهرس السور والأجزاء"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full bg-[#F8F5EE] dark:bg-[#111412] border-l border-[#E2DACB] dark:border-[#2C352F] flex flex-col shadow-xl"
          >
            <div className="px-5 py-4 border-b border-[#E2DACB] dark:border-[#2C352F] flex items-center justify-between">
              <h2 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                فهرس المصحف الشريف
              </h2>
              <button
                type="button"
                onClick={() => setIndexOpen(false)}
                aria-label="إغلاق الفهرس"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#202722] text-[#57534E] dark:text-[#A8A29E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-3 border-b border-[#E2DACB] dark:border-[#2C352F]">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#EFEAE0] dark:bg-[#181D1A]">
                {(
                  [
                    { id: 'surahs', label: 'السور (١١٤)' },
                    { id: 'juz', label: 'الأجزاء (٣٠)' },
                    { id: 'bookmarks', label: `العلامات (${toArabicNumerals(bookmarks.length)})` },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setIndexTab(t.id)}
                    className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      indexTab === t.id
                        ? 'bg-white dark:bg-[#202722] text-[#14532D] dark:text-[#6EE7A0] shadow-xs'
                        : 'text-[#57534E] dark:text-[#A8A29E]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {indexTab === 'surahs' && (
                <div className="relative">
                  <Search className="w-4 h-4 text-[#78716C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={indexSearch}
                    onChange={(e) => setIndexSearch(e.target.value)}
                    placeholder="ابحث باسم السورة أو رقمها..."
                    className="w-full h-10 pr-9 pl-3 text-sm rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-[#1C1917] dark:text-[#EFECE6] focus:outline-none focus:ring-2 focus:ring-[#14532D]"
                  />
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto reading-scroll divide-y divide-[#EAE2D3] dark:divide-[#202722]">
              {indexTab === 'surahs' &&
                filteredSurahs.map((s) => (
                  <button
                    key={s.number}
                    type="button"
                    onClick={() => {
                      onChangePage(s.startPage);
                      setIndexOpen(false);
                    }}
                    className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-[#EFEAE0]/70 dark:hover:bg-[#181D1A] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-[#EFEAE0] dark:bg-[#202722] text-[#14532D] dark:text-[#6EE7A0] text-xs font-semibold tabular-nums inline-flex items-center justify-center shrink-0">
                        {toArabicNumerals(s.number)}
                      </span>
                      <div className="min-w-0">
                        <div className="font-editorial text-lg font-bold text-[#1C1917] dark:text-[#EFECE6] truncate">
                          سورة {s.name}
                        </div>
                        <div className="text-[11px] text-[#78716C] dark:text-[#A8A29E]">
                          {s.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} ·{' '}
                          {toArabicNumerals(s.numberOfAyahs)} آية
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-[#57534E] dark:text-[#A8A29E] tabular-nums shrink-0">
                      ص {toArabicNumerals(s.startPage)}
                    </span>
                  </button>
                ))}

              {indexTab === 'juz' &&
                JUZ_LIST.map((j) => (
                  <button
                    key={j.number}
                    type="button"
                    onClick={() => {
                      onChangePage(j.startPage);
                      setIndexOpen(false);
                    }}
                    className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-[#EFEAE0]/70 dark:hover:bg-[#181D1A] transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-lg bg-[#EFEAE0] dark:bg-[#202722] text-[#14532D] dark:text-[#6EE7A0] text-xs font-semibold tabular-nums inline-flex items-center justify-center shrink-0">
                        {toArabicNumerals(j.number)}
                      </span>
                      <span className="text-sm font-medium text-[#1C1917] dark:text-[#EFECE6]">
                        {j.name}
                      </span>
                    </div>
                    <span className="text-xs text-[#57534E] dark:text-[#A8A29E] tabular-nums shrink-0">
                      ص {toArabicNumerals(j.startPage)}
                    </span>
                  </button>
                ))}

              {indexTab === 'bookmarks' &&
                (bookmarks.length === 0 ? (
                  <div className="px-6 py-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E]">
                    لم تحفظ أي علامة مرجعية بعد.
                  </div>
                ) : (
                  bookmarks
                    .slice()
                    .sort((a, b) => a - b)
                    .map((page) => {
                      const surah = [...SURAHS].reverse().find((s) => s.startPage <= page);
                      return (
                        <button
                          key={page}
                          type="button"
                          onClick={() => {
                            onChangePage(page);
                            setIndexOpen(false);
                          }}
                          className="w-full px-5 py-3.5 flex items-center justify-between text-right hover:bg-[#EFEAE0]/70 dark:hover:bg-[#181D1A]"
                        >
                          <div className="flex items-center gap-3">
                            <Bookmark
                              className="w-4 h-4 text-[#9A7432] dark:text-[#C9A45C]"
                              fill="currentColor"
                            />
                            <div>
                              <div className="text-sm font-medium text-[#1C1917] dark:text-[#EFECE6]">
                                صفحة {toArabicNumerals(page)}
                              </div>
                              {surah && (
                                <div className="text-[11px] text-[#78716C] dark:text-[#A8A29E]">
                                  سورة {surah.name}
                                </div>
                              )}
                            </div>
                          </div>
                          <ChevronLeft className="w-4 h-4 text-[#78716C]" />
                        </button>
                      );
                    })
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

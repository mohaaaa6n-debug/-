import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Sun, X } from 'lucide-react';
import { AdhanView } from './components/AdhanView';
import { AdhkarView } from './components/AdhkarView';
import { LearningView } from './components/LearningView';
import { MushafView } from './components/MushafView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProphetsSeerahView } from './components/ProphetsSeerahView';
import { TopBar } from './components/TopBar';
import { WirdView } from './components/WirdView';
import { getTodayMorningMessage } from './data/morningMessages';
import { showAppNotification } from './services/notificationService';
import {
  ADHAN_SOUNDS,
  PRAYER_LABELS,
  fetchPrayerTimings,
  playGentleAdhanChime,
  type PrayerTimings,
} from './services/prayerService';
import {
  createEmptyWird,
  getTodayKey,
  loadAdhkarProgress,
  loadPrayerCompletion,
  loadSettings,
  loadWirdHistory,
  saveAdhkarProgress,
  savePrayerCompletion,
  saveSettings,
  saveWirdHistory,
} from './services/storageService';
import type {
  AppSettings,
  AppTab,
  DailyPrayerCompletion,
  DailyWirdRecord,
  FardPrayerKey,
  PrayerKey,
} from './types';

interface BannerToast {
  title: string;
  body: string;
  kind: 'morning' | 'adhan' | 'prayer-confirm';
  prayerKey?: FardPrayerKey;
}

export default function App() {
  const todayKey = useMemo(() => getTodayKey(), []);
  const [activeTab, setActiveTab] = useState<AppTab>('mushaf');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [wirdHistory, setWirdHistory] = useState<Record<string, DailyWirdRecord>>(() =>
    loadWirdHistory()
  );
  const [selectedWirdDate, setSelectedWirdDate] = useState<string>(todayKey);
  const [adhkarProgress, setAdhkarProgress] = useState<Record<string, number>>(() =>
    loadAdhkarProgress(todayKey)
  );
  const [prayerCompletion, setPrayerCompletion] = useState<DailyPrayerCompletion>(() =>
    loadPrayerCompletion(todayKey)
  );

  // Prayer times & Adhan audio state
  const [timings, setTimings] = useState<PrayerTimings | null>(null);
  const [loadingTimings, setLoadingTimings] = useState(false);
  const [timingsError, setTimingsError] = useState<string | null>(null);
  const [timingsReloadNonce, setTimingsReloadNonce] = useState(0);
  const [isAdhanPlaying, setIsAdhanPlaying] = useState(false);
  const [toast, setToast] = useState<BannerToast | null>(null);
  const adhanAudioRef = useRef<HTMLAudioElement | null>(null);

  // Sync dark class cleanly on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveWirdHistory(wirdHistory);
  }, [wirdHistory]);

  useEffect(() => {
    saveAdhkarProgress(todayKey, adhkarProgress);
  }, [todayKey, adhkarProgress]);

  useEffect(() => {
    savePrayerCompletion(todayKey, prayerCompletion);
  }, [todayKey, prayerCompletion]);

  // Fetch prayer timings when location or method changes
  useEffect(() => {
    let active = true;
    setLoadingTimings(true);
    setTimingsError(null);
    fetchPrayerTimings(settings.adhan)
      .then((t) => {
        if (!active) return;
        setTimings(t);
        setLoadingTimings(false);
      })
      .catch(() => {
        if (!active) return;
        setTimingsError('تعذر جلب مواقيت الصلاة حالياً. تحقق من الاتصال بالإنترنت.');
        setLoadingTimings(false);
      });
    return () => {
      active = false;
    };
  }, [
    settings.adhan.city,
    settings.adhan.country,
    settings.adhan.method,
    settings.adhan.useGPS,
    settings.adhan.latitude,
    settings.adhan.longitude,
    timingsReloadNonce,
  ]);

  const stopAdhanAudio = useCallback(() => {
    if (adhanAudioRef.current) {
      adhanAudioRef.current.pause();
      adhanAudioRef.current.currentTime = 0;
    }
    setIsAdhanPlaying(false);
  }, []);

  const playAdhanAudio = useCallback(
    (labelText?: string) => {
      const selectedSound =
        ADHAN_SOUNDS.find((s) => s.id === settings.adhan.soundId) ?? ADHAN_SOUNDS[0];
      if (!adhanAudioRef.current) {
        adhanAudioRef.current = new Audio();
      }
      const audio = adhanAudioRef.current;
      audio.src = selectedSound.url;
      audio.volume = settings.adhan.volume;
      audio.onplay = () => setIsAdhanPlaying(true);
      audio.onended = () => setIsAdhanPlaying(false);
      audio.onerror = () => {
        setIsAdhanPlaying(false);
        playGentleAdhanChime();
      };
      audio.play().catch(() => {
        playGentleAdhanChime();
      });

      if (labelText) {
        setToast({
          title: labelText,
          body: 'حيّ على الصلاة · حيّ على الفلاح',
          kind: 'adhan',
        });
      }
    },
    [settings.adhan.soundId, settings.adhan.volume]
  );

  const triggerMorningNotification = useCallback(async () => {
    const msg = getTodayMorningMessage();
    const title = msg.greeting;
    const body = `${msg.message}\n${msg.dhikr}`;
    await showAppNotification(title, body, 'warattil-morning');
    setToast({ title, body: `${msg.message} — ${msg.dhikr}`, kind: 'morning' });
  }, []);

  const triggerPrayerFollowUp = useCallback((pKey: FardPrayerKey) => {
    const label = `هل أتممت صلاة ${PRAYER_LABELS[pKey]}؟`;
    const body = 'تأكد من إتمام صلاتك في وقتها وأكد ذلك بالضغط على زر «أتممتها ✓».';
    showAppNotification(label, body, `warattil-prayer-confirm-${pKey}`);
    setToast({ title: label, body, kind: 'prayer-confirm', prayerKey: pKey });
  }, []);

  // Periodic scheduler for Adhan trigger + Prayer Completion confirmation + Morning notification
  useEffect(() => {
    const checkSchedules = () => {
      const now = new Date();
      const dateStr = getTodayKey();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      const currentTotalMinutes = now.getHours() * 60 + now.getMinutes();

      const fardKeys: FardPrayerKey[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

      // 1) Adhan check
      if (settings.adhan.enabled && timings) {
        for (const pKey of fardKeys) {
          if (!settings.adhan.prayersEnabled[pKey]) continue;
          const pTime = timings[pKey];
          const playId = `${dateStr}_${pKey}`;
          if (pTime === currentHHMM && settings.adhan.lastPlayedPrayerKey !== playId) {
            setSettings((prev) => ({
              ...prev,
              adhan: { ...prev.adhan, lastPlayedPrayerKey: playId },
            }));
            const label = `حان الآن موعد أذان ${PRAYER_LABELS[pKey]}`;
            showAppNotification(label, 'اللهم رب هذه الدعوة التامة والصلاة القائمة...', playId);
            playAdhanAudio(label);
            break;
          }
        }
      }

      // 2) Follow-up prayer completion confirmation reminder
      if (settings.adhan.prayerFollowUpEnabled && timings) {
        const delayMins = settings.adhan.prayerFollowUpMinutes ?? 15;
        for (const pKey of fardKeys) {
          if (prayerCompletion[pKey]) continue;
          const [pH, pM] = timings[pKey].split(':').map(Number);
          if (Number.isNaN(pH) || Number.isNaN(pM)) continue;
          const prayerTotal = pH * 60 + pM;
          const followUpId = `${dateStr}_${pKey}_followup`;
          if (
            currentTotalMinutes >= prayerTotal + delayMins &&
            currentTotalMinutes <= prayerTotal + delayMins + 90 &&
            settings.adhan.lastFollowUpPrayerKey !== followUpId
          ) {
            setSettings((prev) => ({
              ...prev,
              adhan: { ...prev.adhan, lastFollowUpPrayerKey: followUpId },
            }));
            triggerPrayerFollowUp(pKey);
            break;
          }
        }
      }

      // 3) Morning optimistic notification check
      if (
        settings.morningNotification.enabled &&
        settings.morningNotification.lastShownDate !== dateStr &&
        currentHHMM >= settings.morningNotification.time
      ) {
        setSettings((prev) => ({
          ...prev,
          morningNotification: { ...prev.morningNotification, lastShownDate: dateStr },
        }));
        triggerMorningNotification();
      }
    };

    checkSchedules();
    const id = window.setInterval(checkSchedules, 20000);
    return () => window.clearInterval(id);
  }, [
    settings.adhan,
    settings.morningNotification,
    timings,
    prayerCompletion,
    playAdhanAudio,
    triggerMorningNotification,
    triggerPrayerFollowUp,
  ]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (adhanAudioRef.current) {
        adhanAudioRef.current.pause();
        adhanAudioRef.current = null;
      }
    };
  }, []);

  const updateWirdForDate = (
    date: string,
    updater: (prev: DailyWirdRecord) => DailyWirdRecord
  ) => {
    setWirdHistory((prev) => {
      const current = prev[date] ?? createEmptyWird(date);
      return {
        ...prev,
        [date]: updater(current),
      };
    });
  };

  const todayRecord = wirdHistory[todayKey] ?? createEmptyWird(todayKey);
  const selectedWirdRecord = wirdHistory[selectedWirdDate] ?? createEmptyWird(selectedWirdDate);

  const completedTodayCount =
    (todayRecord.quranChecked ? 1 : 0) +
    (todayRecord.adhkarChecked ? 1 : 0) +
    (todayRecord.salawatChecked ? 1 : 0) +
    (todayRecord.hawqalaChecked ? 1 : 0) +
    (todayRecord.customTasks ?? []).filter((t) => t.completed).length;

  const totalTodayCount = 4 + (todayRecord.customTasks?.length ?? 0);

  const todayAdhkarDoneCount = useMemo(
    () => Object.values(adhkarProgress).filter((v) => v > 0).length,
    [adhkarProgress]
  );

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleBookmark = (page: number) => {
    setSettings((prev) => {
      const exists = prev.bookmarks.includes(page);
      return {
        ...prev,
        bookmarks: exists
          ? prev.bookmarks.filter((p) => p !== page)
          : [...prev.bookmarks, page],
      };
    });
  };

  const handleIncrementDhikr = (key: string, max: number) => {
    setAdhkarProgress((prev) => {
      const next = Math.min(max, (prev[key] ?? 0) + 1);
      return { ...prev, [key]: next };
    });
  };

  const handleResetAdhkarCategory = (keys: string[]) => {
    setAdhkarProgress((prev) => {
      const copy = { ...prev };
      keys.forEach((k) => {
        delete copy[k];
      });
      return copy;
    });
  };

  const handleToggleReadHadith = (number: number) => {
    setSettings((prev) => {
      const exists = prev.readHadiths.includes(number);
      return {
        ...prev,
        readHadiths: exists
          ? prev.readHadiths.filter((n) => n !== number)
          : [...prev.readHadiths, number],
      };
    });
  };

  const handleToggleSavedHadith = (number: number) => {
    setSettings((prev) => {
      const exists = prev.savedHadiths.includes(number);
      return {
        ...prev,
        savedHadiths: exists
          ? prev.savedHadiths.filter((n) => n !== number)
          : [...prev.savedHadiths, number],
      };
    });
  };

  const handleToggleTajweed = (id: number) => {
    setSettings((prev) => {
      const exists = prev.completedTajweed.includes(id);
      return {
        ...prev,
        completedTajweed: exists
          ? prev.completedTajweed.filter((n) => n !== id)
          : [...prev.completedTajweed, id],
      };
    });
  };

  const handleToggleFiqh = (id: string) => {
    setSettings((prev) => {
      const exists = prev.completedFiqh.includes(id);
      return {
        ...prev,
        completedFiqh: exists
          ? prev.completedFiqh.filter((n) => n !== id)
          : [...prev.completedFiqh, id],
      };
    });
  };

  const handleToggleSeerah = (id: string) => {
    setSettings((prev) => {
      const current = prev.completedSeerah ?? [];
      const exists = current.includes(id);
      return {
        ...prev,
        completedSeerah: exists
          ? current.filter((n) => n !== id)
          : [...current, id],
      };
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F5EE] dark:bg-[#111412] text-[#1C1917] dark:text-[#EFECE6]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        theme={settings.theme}
        onToggleTheme={() =>
          setSettings((prev) => ({
            ...prev,
            theme: prev.theme === 'dark' ? 'light' : 'dark',
          }))
        }
      />

      {/* Serene In-App Morning Message / Adhan Alert Banner */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 md:top-20 inset-x-4 sm:inset-x-auto sm:left-6 sm:max-w-md z-50 rounded-2xl border border-[#14532D]/40 dark:border-[#6EE7A0]/35 bg-[#FFFDF8] dark:bg-[#181D1A] shadow-xl p-4 flex items-start gap-3"
        >
          <div
            className={`w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 ${
              toast.kind === 'morning'
                ? 'bg-[#9A7432]/15 text-[#9A7432] dark:text-[#E5C989]'
                : 'bg-[#14532D]/15 text-[#14532D] dark:text-[#6EE7A0]'
            }`}
          >
            {toast.kind === 'morning' ? <Sun className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-editorial text-lg font-bold text-[#1C1917] dark:text-[#EFECE6]">
              {toast.title}
            </div>
            <p className="text-xs leading-relaxed text-[#57534E] dark:text-[#D6D3D1] mt-0.5">
              {toast.body}
            </p>
            {toast.kind === 'adhan' && isAdhanPlaying && (
              <button
                type="button"
                onClick={stopAdhanAudio}
                className="mt-2 px-3 py-1.5 rounded-lg bg-red-700 text-white text-xs font-medium"
              >
                إيقاف الأذان
              </button>
            )}
            {toast.kind === 'prayer-confirm' && toast.prayerKey && (
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const pKey = toast.prayerKey!;
                    setPrayerCompletion((prev) => ({ ...prev, [pKey]: true }));
                    setToast(null);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-[#14532D] hover:bg-[#0F3F22] dark:bg-[#2E7D52] text-white text-xs font-semibold"
                >
                  نعم، أتممتها ✓
                </button>
                <button
                  type="button"
                  onClick={() => setToast(null)}
                  className="px-3 py-1.5 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] text-[#57534E] dark:text-[#D6D3D1] text-xs"
                >
                  لاحقاً
                </button>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="إغلاق التنبيه"
            className="p-1 rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#202722] text-[#78716C]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <main className="flex-1">
        {activeTab === 'mushaf' && (
          <MushafView
            currentPage={settings.lastReadPage}
            onChangePage={(page) => setSettings((prev) => ({ ...prev, lastReadPage: page }))}
            bookmarks={settings.bookmarks}
            onToggleBookmark={handleToggleBookmark}
            quranFontSize={settings.quranFontSize}
            onChangeQuranFontSize={(size) =>
              setSettings((prev) => ({ ...prev, quranFontSize: size }))
            }
            tafsirFontSize={settings.tafsirFontSize}
            onChangeTafsirFontSize={(size) =>
              setSettings((prev) => ({ ...prev, tafsirFontSize: size }))
            }
            completedWirdCount={completedTodayCount}
            totalWirdCount={totalTodayCount}
            onOpenWird={() => handleSelectTab('wird')}
            quranWirdChecked={todayRecord.quranChecked}
            onMarkQuranProgress={() =>
              updateWirdForDate(todayKey, (prev) => ({
                ...prev,
                quranChecked: !prev.quranChecked,
                quranJuz: !prev.quranChecked && prev.quranJuz === 0 ? 1 : prev.quranJuz,
              }))
            }
            minshawiStyle={settings.minshawiStyle}
            onChangeMinshawiStyle={(style) =>
              setSettings((prev) => ({ ...prev, minshawiStyle: style }))
            }
          />
        )}

        {activeTab === 'adhkar' && (
          <AdhkarView
            progress={adhkarProgress}
            onIncrementDhikr={handleIncrementDhikr}
            onResetCategory={handleResetAdhkarCategory}
            adhkarWirdChecked={todayRecord.adhkarChecked}
            onToggleAdhkarWird={() =>
              updateWirdForDate(todayKey, (prev) => ({
                ...prev,
                adhkarChecked: !prev.adhkarChecked,
              }))
            }
          />
        )}

        {activeTab === 'prophets' && (
          <ProphetsSeerahView
            completedIds={settings.completedSeerah ?? []}
            onToggleComplete={handleToggleSeerah}
          />
        )}

        {activeTab === 'learning' && (
          <LearningView
            completedTajweed={settings.completedTajweed}
            onToggleTajweed={handleToggleTajweed}
            completedFiqh={settings.completedFiqh}
            onToggleFiqh={handleToggleFiqh}
            readHadiths={settings.readHadiths}
            onToggleReadHadith={handleToggleReadHadith}
            savedHadiths={settings.savedHadiths}
            onToggleSavedHadith={handleToggleSavedHadith}
          />
        )}

        {activeTab === 'adhan' && (
          <AdhanView
            timings={timings}
            loadingTimings={loadingTimings}
            timingsError={timingsError}
            onRefreshTimings={() => setTimingsReloadNonce((n) => n + 1)}
            adhanSettings={settings.adhan}
            onChangeAdhan={(updater) =>
              setSettings((prev) => ({ ...prev, adhan: updater(prev.adhan) }))
            }
            isAdhanPlaying={isAdhanPlaying}
            onTestAdhan={() => playAdhanAudio('تجربة صوت الأذان الخارجي')}
            onStopAdhan={stopAdhanAudio}
            prayerCompletion={prayerCompletion}
            onTogglePrayerDone={(pKey) =>
              setPrayerCompletion((prev) => ({ ...prev, [pKey]: !prev[pKey] }))
            }
            onTestPrayerFollowUp={() => triggerPrayerFollowUp('Dhuhr')}
            morningSettings={settings.morningNotification}
            onChangeMorning={(updater) =>
              setSettings((prev) => ({
                ...prev,
                morningNotification: updater(prev.morningNotification),
              }))
            }
            onPreviewMorningMessage={triggerMorningNotification}
          />
        )}

        {activeTab === 'wird' && (
          <WirdView
            selectedDate={selectedWirdDate}
            todayKey={todayKey}
            onSelectDate={setSelectedWirdDate}
            record={selectedWirdRecord}
            history={wirdHistory}
            onUpdateRecord={(updater) => updateWirdForDate(selectedWirdDate, updater)}
            onOpenMushaf={() => handleSelectTab('mushaf')}
            onOpenAdhkar={() => handleSelectTab('adhkar')}
            readHadithsCount={settings.readHadiths.length}
            todayAdhkarDoneCount={todayAdhkarDoneCount}
          />
        )}
      </main>

      <OfflineIndicator />
    </div>
  );
}

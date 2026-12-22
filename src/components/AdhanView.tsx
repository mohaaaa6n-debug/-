import { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  MapPin,
  RefreshCw,
  Square,
  Sun,
  Volume2,
} from 'lucide-react';
import { getTodayMorningMessage } from '../data/morningMessages';
import { toArabicNumerals } from '../data/surahs';
import {
  getNotificationPermission,
  requestAppNotificationPermission,
  showAppNotification,
} from '../services/notificationService';
import {
  ADHAN_SOUNDS,
  PRAYER_LABELS,
  PRESET_CITIES,
  formatCountdown,
  formatTime12Ar,
  getNextPrayer,
  type PrayerTimings,
} from '../services/prayerService';
import type {
  AdhanSettings,
  DailyPrayerCompletion,
  FardPrayerKey,
  MorningNotificationSettings,
  PrayerKey,
} from '../types';

interface AdhanViewProps {
  timings: PrayerTimings | null;
  loadingTimings: boolean;
  timingsError: string | null;
  onRefreshTimings: () => void;
  adhanSettings: AdhanSettings;
  onChangeAdhan: (updater: (prev: AdhanSettings) => AdhanSettings) => void;
  isAdhanPlaying: boolean;
  onTestAdhan: () => void;
  onStopAdhan: () => void;
  prayerCompletion: DailyPrayerCompletion;
  onTogglePrayerDone: (key: FardPrayerKey) => void;
  onTestPrayerFollowUp: () => void;
  morningSettings: MorningNotificationSettings;
  onChangeMorning: (updater: (prev: MorningNotificationSettings) => MorningNotificationSettings) => void;
  onPreviewMorningMessage: () => void;
}

const FARD_PRAYERS: Array<Exclude<PrayerKey, 'Sunrise'>> = [
  'Fajr',
  'Dhuhr',
  'Asr',
  'Maghrib',
  'Isha',
];

export function AdhanView({
  timings,
  loadingTimings,
  timingsError,
  onRefreshTimings,
  adhanSettings,
  onChangeAdhan,
  isAdhanPlaying,
  onTestAdhan,
  onStopAdhan,
  prayerCompletion,
  onTogglePrayerDone,
  onTestPrayerFollowUp,
  morningSettings,
  onChangeMorning,
  onPreviewMorningMessage,
}: AdhanViewProps) {
  const completedPrayersCount = FARD_PRAYERS.filter((p) => Boolean(prayerCompletion[p])).length;
  const [tick, setTick] = useState(0);
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [notifPerm, setNotifPerm] = useState(() => getNotificationPermission());

  const todayMorning = getTodayMorningMessage();

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const nextPrayer = timings ? getNextPrayer(timings) : null;
  // tick keeps countdown live every second
  void tick;

  const handleCitySelect = (value: string) => {
    const city = PRESET_CITIES.find((c) => `${c.city}|${c.country}` === value);
    if (!city) return;
    setGeoMessage(null);
    onChangeAdhan((prev) => ({
      ...prev,
      city: city.city,
      country: city.country,
      cityLabel: city.label,
      method: city.method,
      useGPS: false,
    }));
  };

  const handleUseGPS = () => {
    if (!navigator.geolocation) {
      setGeoMessage('المتصفح لا يدعم تحديد الموقع تلقائياً. يمكنك اختيار مدينتك من القائمة.');
      return;
    }
    setLocating(true);
    setGeoMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        onChangeAdhan((prev) => ({
          ...prev,
          useGPS: true,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          cityLabel: 'موقعي الحالي (GPS)',
        }));
      },
      () => {
        setLocating(false);
        setGeoMessage('تعذر الوصول إلى الموقع. اختر مدينتك يدوياً من القائمة أدناه.');
      }
    );
  };

  const handleRequestNotifications = async () => {
    const result = await requestAppNotificationPermission();
    setNotifPerm(result);
    if (result === 'granted') {
      await showAppNotification(
        'تم تفعيل إشعارات لِنَسْعَى',
        'ستصلك تنبيهات الأذان ورسائل الصباح التفاؤلية بإذن الله.'
      );
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-4 md:py-6 pb-24 md:pb-12 space-y-6">
      {/* Next Prayer Hero Strip */}
      <section className="rounded-2xl border border-[#D8CEBC] dark:border-[#2C352F] bg-[#14532D] dark:bg-[#192E22] text-white p-6 md:p-8 flex flex-wrap items-center justify-between gap-6">
        <div>
          <p className="text-xs text-[#BBF7D0] mb-1">
            {adhanSettings.cityLabel}
          </p>
          <h1 className="font-editorial text-3xl md:text-4xl font-bold">
            {nextPrayer ? `الصلاة القادمة: ${nextPrayer.name}` : 'مواقيت الصلاة والأذان'}
          </h1>
          {nextPrayer && (
            <p className="text-sm text-white/85 mt-1 tabular-nums">
              الساعة {formatTime12Ar(nextPrayer.timeStr)}
            </p>
          )}
        </div>

        {nextPrayer && (
          <div className="text-center bg-black/25 border border-white/15 rounded-2xl px-6 py-4">
            <div className="text-xs text-[#BBF7D0] mb-1">الوقت المتبقي للأذان</div>
            <div className="text-3xl md:text-4xl font-bold tabular-nums tracking-wide" dir="ltr">
              {formatCountdown(nextPrayer.remainingSeconds)}
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Prayer Times & Audio Controls */}
        <section className="lg:col-span-7 space-y-5">
          {/* City / GPS Bar */}
          <div className="rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] p-4 flex flex-wrap items-center gap-3">
            <select
              value={
                adhanSettings.useGPS
                  ? ''
                  : `${adhanSettings.city}|${adhanSettings.country}`
              }
              onChange={(e) => handleCitySelect(e.target.value)}
              aria-label="اختيار المدينة"
              className="flex-1 min-w-[200px] h-10 px-3 text-sm rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-[#F8F5EE] dark:bg-[#111412] text-[#1C1917] dark:text-[#EFECE6]"
            >
              {adhanSettings.useGPS && (
                <option value="">موقعي الحالي (GPS)</option>
              )}
              {PRESET_CITIES.map((c) => (
                <option key={`${c.city}|${c.country}`} value={`${c.city}|${c.country}`}>
                  {c.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleUseGPS}
              disabled={locating}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-[#F8F5EE] dark:bg-[#202722] text-xs font-medium text-[#1C1917] dark:text-[#EFECE6] hover:bg-[#EFEAE0] dark:hover:bg-[#2A332D] whitespace-nowrap"
            >
              <MapPin className="w-3.5 h-3.5 text-[#14532D] dark:text-[#6EE7A0]" />
              <span>{locating ? 'جاري التحديد...' : 'موقعي تلقائياً'}</span>
            </button>

            <button
              type="button"
              onClick={onRefreshTimings}
              aria-label="تحديث المواقيت"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[#E2DACB] dark:border-[#2C352F] text-[#57534E] dark:text-[#A8A29E] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]"
            >
              <RefreshCw className={`w-4 h-4 ${loadingTimings ? 'animate-spin' : ''}`} />
            </button>

            {geoMessage && (
              <p className="w-full text-xs text-[#9A7432] dark:text-[#E5C989]">{geoMessage}</p>
            )}
          </div>

          {/* Prayer Times Table */}
          <div className="rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2DACB] dark:border-[#2C352F] flex items-center justify-between">
              <h2 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                مواقيت اليوم وتنبيه الأذان
              </h2>
              <button
                type="button"
                onClick={() =>
                  onChangeAdhan((prev) => ({ ...prev, enabled: !prev.enabled }))
                }
                className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-medium transition-colors ${
                  adhanSettings.enabled
                    ? 'bg-[#14532D] text-white dark:bg-[#2E7D52]'
                    : 'bg-[#EFEAE0] text-[#57534E] dark:bg-[#202722] dark:text-[#A8A29E]'
                }`}
              >
                {adhanSettings.enabled ? (
                  <>
                    <Bell className="w-3.5 h-3.5" />
                    <span>الأذان مفعّل</span>
                  </>
                ) : (
                  <>
                    <BellOff className="w-3.5 h-3.5" />
                    <span>تفعيل الأذان</span>
                  </>
                )}
              </button>
            </div>

            {timingsError ? (
              <div className="p-6 text-center text-sm text-[#78716C] dark:text-[#A8A29E]">
                {timingsError}
              </div>
            ) : !timings ? (
              <div className="p-6 space-y-3 animate-pulse">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-10 bg-[#EFEAE0] dark:bg-[#202722] rounded-lg" />
                ))}
              </div>
            ) : (
              <div className="divide-y divide-[#EFEAE0] dark:divide-[#262E29]">
                {(['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as PrayerKey[]).map(
                  (key) => {
                    const isNext = nextPrayer?.key === key;
                    const isFard = key !== 'Sunrise';
                    const enabled =
                      isFard && adhanSettings.prayersEnabled[key as Exclude<PrayerKey, 'Sunrise'>];
                    return (
                      <div
                        key={key}
                        className={`px-5 py-3.5 flex items-center justify-between gap-3 ${
                          isNext ? 'bg-[#14532D]/6 dark:bg-[#4ADE80]/8' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {isFard ? (
                            <button
                              type="button"
                              onClick={() => onTogglePrayerDone(key as FardPrayerKey)}
                              aria-label={`تأكيد إتمام صلاة ${PRAYER_LABELS[key]}`}
                              className={`w-6 h-6 rounded-md border inline-flex items-center justify-center shrink-0 transition-colors ${
                                prayerCompletion[key as FardPrayerKey]
                                  ? 'bg-[#14532D] border-[#14532D] dark:bg-[#2E7D52] dark:border-[#2E7D52] text-white'
                                  : 'bg-white dark:bg-[#111412] border-[#C4B9A5] dark:border-[#3E4B42] hover:border-[#14532D]'
                              }`}
                            >
                              {prayerCompletion[key as FardPrayerKey] && (
                                <Check className="w-3.5 h-3.5" strokeWidth={3} />
                              )}
                            </button>
                          ) : (
                            <span className="w-6 shrink-0" aria-hidden="true" />
                          )}
                          <span
                            className={`text-base font-semibold ${
                              isNext
                                ? 'text-[#14532D] dark:text-[#6EE7A0]'
                                : prayerCompletion[key as FardPrayerKey]
                                ? 'text-[#57534E] dark:text-[#A8A29E] line-through'
                                : 'text-[#1C1917] dark:text-[#EFECE6]'
                            }`}
                          >
                            {PRAYER_LABELS[key]}
                          </span>
                          {isNext && (
                            <span className="text-[11px] text-[#14532D] dark:text-[#6EE7A0] font-medium">
                              القادمة
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                          <span className="text-sm font-semibold tabular-nums text-[#1C1917] dark:text-[#EFECE6]">
                            {formatTime12Ar(timings[key])}
                          </span>

                          {isFard ? (
                            <button
                              type="button"
                              onClick={() =>
                                onChangeAdhan((prev) => ({
                                  ...prev,
                                  prayersEnabled: {
                                    ...prev.prayersEnabled,
                                    [key]: !prev.prayersEnabled[key as Exclude<PrayerKey, 'Sunrise'>],
                                  },
                                }))
                              }
                              aria-label={`تشغيل أذان ${PRAYER_LABELS[key]}`}
                              className={`min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg border transition-colors ${
                                enabled
                                  ? 'border-[#14532D]/40 bg-[#14532D]/10 text-[#14532D] dark:border-[#6EE7A0]/40 dark:text-[#6EE7A0]'
                                  : 'border-[#E2DACB] dark:border-[#2C352F] text-[#A8A29E]'
                              }`}
                            >
                              {enabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                            </button>
                          ) : (
                            <span className="w-[36px] text-center text-[11px] text-[#A8A29E]">—</span>
                          )}
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            )}
          </div>

          {/* Adhan Voice Selector & Test */}
          <div className="rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] p-5 space-y-4">
            <h3 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
              صوت المؤذن وتشغيل الأذان الخارجي
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {ADHAN_SOUNDS.map((sound) => {
                const selected = adhanSettings.soundId === sound.id;
                return (
                  <button
                    key={sound.id}
                    type="button"
                    onClick={() => onChangeAdhan((prev) => ({ ...prev, soundId: sound.id }))}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs font-medium transition-colors flex items-center justify-center gap-1.5 ${
                      selected
                        ? 'border-[#14532D] bg-[#14532D]/10 text-[#14532D] dark:border-[#6EE7A0] dark:text-[#6EE7A0] font-semibold'
                        : 'border-[#E2DACB] dark:border-[#2C352F] bg-[#F8F5EE] dark:bg-[#111412] text-[#57534E] dark:text-[#A8A29E]'
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                    <span>{sound.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label className="flex items-center gap-2 text-xs text-[#57534E] dark:text-[#A8A29E] flex-1 min-w-[180px]">
                <Volume2 className="w-4 h-4 shrink-0" />
                <span>مستوى الصوت</span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={adhanSettings.volume}
                  onChange={(e) =>
                    onChangeAdhan((prev) => ({ ...prev, volume: Number(e.target.value) }))
                  }
                  className="flex-1 accent-[#14532D]"
                />
                <span className="tabular-nums w-9 text-left">
                  {toArabicNumerals(Math.round(adhanSettings.volume * 100))}٪
                </span>
              </label>

              {isAdhanPlaying ? (
                <button
                  type="button"
                  onClick={onStopAdhan}
                  className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>إيقاف الأذان</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onTestAdhan}
                  className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl bg-[#14532D] hover:bg-[#0F3F22] dark:bg-[#2E7D52] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>تجربة صوت الأذان الآن</span>
                </button>
              )}
            </div>

            <p className="text-[11px] text-[#78716C] dark:text-[#A8A29E] leading-relaxed">
              ملاحظة مهمة: يصدر الأذان بالصوت الخارجي للهاتف تلقائياً عند دخول الوقت طالما التطبيق مفتوح أو يعمل في المتصفح (بسبب قيود أنظمة أندرويد وiOS على تشغيل الصوت في الخلفية عند إغلاق الشاشة بالكامل).
            </p>
          </div>
        </section>

        {/* Prayer Completion Confirmation + Morning Optimistic Notification */}
        <aside className="lg:col-span-5 space-y-5">
          {/* Prayer Completion Confirmation Reminder */}
          <div className="rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                  إشعار وتأكيد إتمام الصلاة
                </h2>
                <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-1 tabular-nums">
                  أتممت {toArabicNumerals(completedPrayersCount)} من {toArabicNumerals(5)} صلوات اليوم
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeAdhan((prev) => ({
                    ...prev,
                    prayerFollowUpEnabled: !prev.prayerFollowUpEnabled,
                  }))
                }
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  adhanSettings.prayerFollowUpEnabled
                    ? 'bg-[#14532D] text-white dark:bg-[#2E7D52]'
                    : 'bg-[#EFEAE0] text-[#57534E] dark:bg-[#202722] dark:text-[#A8A29E]'
                }`}
              >
                {adhanSettings.prayerFollowUpEnabled ? 'مفعّل' : 'متوقف'}
              </button>
            </div>

            <div className="h-2 rounded-full bg-[#EFEAE0] dark:bg-[#202722] overflow-hidden">
              <div
                className="h-full bg-[#14532D] dark:bg-[#4ADE80] transition-all duration-200"
                style={{ width: `${Math.round((completedPrayersCount / 5) * 100)}%` }}
              />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
                التذكير بالتأكيد بعد دخول الوقت بـ:
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {[10, 15, 20, 30].map((mins) => {
                  const selected = (adhanSettings.prayerFollowUpMinutes ?? 15) === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() =>
                        onChangeAdhan((prev) => ({ ...prev, prayerFollowUpMinutes: mins }))
                      }
                      className={`min-h-[36px] rounded-lg border text-xs font-medium tabular-nums transition-colors ${
                        selected
                          ? 'border-[#14532D] bg-[#14532D]/10 text-[#14532D] dark:border-[#6EE7A0] dark:text-[#6EE7A0] font-semibold'
                          : 'border-[#E2DACB] dark:border-[#2C352F] bg-[#F8F5EE] dark:bg-[#111412] text-[#57534E] dark:text-[#A8A29E]'
                      }`}
                    >
                      {toArabicNumerals(mins)} د
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={onTestPrayerFollowUp}
              className="w-full min-h-[42px] rounded-xl border border-[#14532D]/35 dark:border-[#6EE7A0]/35 bg-[#14532D]/8 dark:bg-[#4ADE80]/10 text-[#14532D] dark:text-[#6EE7A0] text-sm font-medium hover:bg-[#14532D]/15 transition-colors"
            >
              تجربة إشعار تأكيد الصلاة الآن
            </button>
          </div>

          <div className="rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] p-5 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EFECE6] flex items-center gap-2">
                  <Sun className="w-5 h-5 text-[#9A7432] dark:text-[#C9A45C]" />
                  <span>إشعار الصباح التفاؤلي</span>
                </h2>
                <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-1">
                  رسالة أمل يومية مع ذكر والصلاة على النبي ﷺ
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeMorning((prev) => ({ ...prev, enabled: !prev.enabled }))
                }
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  morningSettings.enabled
                    ? 'bg-[#14532D] text-white dark:bg-[#2E7D52]'
                    : 'bg-[#EFEAE0] text-[#57534E] dark:bg-[#202722] dark:text-[#A8A29E]'
                }`}
              >
                {morningSettings.enabled ? 'مفعّل' : 'متوقف'}
              </button>
            </div>

            {/* Today's Preview Card */}
            <div className="rounded-xl bg-[#F8F5EE] dark:bg-[#111412] border border-[#E7DEC9] dark:border-[#2C352F] p-4 space-y-2.5">
              <div className="text-xs font-semibold text-[#9A7432] dark:text-[#C9A45C]">
                رسالة اليوم · {todayMorning.greeting}
              </div>
              <p className="text-sm leading-relaxed text-[#1C1917] dark:text-[#EFECE6]">
                {todayMorning.message}
              </p>
              <p className="font-editorial text-lg text-[#14532D] dark:text-[#6EE7A0] pt-1">
                {todayMorning.dhikr}
              </p>
            </div>

            {/* Time Picker */}
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="morning-time"
                className="text-sm font-medium text-[#1C1917] dark:text-[#EFECE6]"
              >
                وقت الإشعار الصباحي
              </label>
              <input
                id="morning-time"
                type="time"
                value={morningSettings.time}
                onChange={(e) =>
                  onChangeMorning((prev) => ({ ...prev, time: e.target.value }))
                }
                className="h-10 px-3 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-[#F8F5EE] dark:bg-[#111412] text-[#1C1917] dark:text-[#EFECE6] text-sm tabular-nums"
              />
            </div>

            {/* Notification Permission + Test Button */}
            <div className="space-y-2.5">
              {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
                <button
                  type="button"
                  onClick={handleRequestNotifications}
                  className="w-full min-h-[42px] rounded-xl bg-[#14532D] hover:bg-[#0F3F22] dark:bg-[#2E7D52] text-white text-sm font-medium transition-colors"
                >
                  السماح بإشعارات الهاتف
                </button>
              )}

              <button
                type="button"
                onClick={onPreviewMorningMessage}
                className="w-full min-h-[42px] rounded-xl border border-[#14532D]/35 dark:border-[#6EE7A0]/35 bg-[#14532D]/8 dark:bg-[#4ADE80]/10 text-[#14532D] dark:text-[#6EE7A0] text-sm font-medium hover:bg-[#14532D]/15 transition-colors"
              >
                عرض إشعار الصباح الآن للتجربة
              </button>

              <p className="text-[11px] text-[#78716C] dark:text-[#A8A29E] leading-relaxed">
                {notifPerm === 'granted'
                  ? 'إذن الإشعارات مفعّل على جهازك — ستظهر لك رسالة الصباح تلقائياً في الموعد المحدد عند فتح التطبيق أو عمله.'
                  : notifPerm === 'denied'
                  ? 'تم حظر الإشعارات من إعدادات المتصفح؛ يمكنك تفعيلها من إعدادات الموقع لإظهارها خارج التطبيق، أو قراءتها داخل التطبيق يومياً.'
                  : 'بعد السماح بالإشعارات ستصلك رسائل الصباح وتنبيهات الأذان مباشرة على شاشة جهازك.'}
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Hidden dummy usage check */}
      {FARD_PRAYERS.length === 0 && null}
    </div>
  );
}

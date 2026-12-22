import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { toArabicNumerals } from '../data/surahs';
import {
  formatGregorianDate,
  formatHijriDate,
  getLastNDays,
} from '../services/storageService';
import type { DailyWirdRecord } from '../types';

interface WirdViewProps {
  selectedDate: string;
  todayKey: string;
  onSelectDate: (date: string) => void;
  record: DailyWirdRecord;
  history: Record<string, DailyWirdRecord>;
  onUpdateRecord: (updater: (prev: DailyWirdRecord) => DailyWirdRecord) => void;
  onOpenMushaf: () => void;
  onOpenAdhkar: () => void;
  readHadithsCount: number;
  todayAdhkarDoneCount: number;
}

function getCompletionSummary(rec: DailyWirdRecord | undefined) {
  if (!rec) return { done: 0, total: 4 };
  const coreDone =
    (rec.quranChecked ? 1 : 0) +
    (rec.adhkarChecked ? 1 : 0) +
    (rec.salawatChecked ? 1 : 0) +
    (rec.hawqalaChecked ? 1 : 0);
  const customTotal = rec.customTasks?.length ?? 0;
  const customDone = (rec.customTasks ?? []).filter((t) => t.completed).length;
  return { done: coreDone + customDone, total: 4 + customTotal };
}

function formatDayShort(dateStr: string): { weekday: string; dayNum: string } {
  try {
    const d = new Date(`${dateStr}T12:00:00`);
    const weekday = new Intl.DateTimeFormat('ar-EG', { weekday: 'short' }).format(d);
    const dayNum = toArabicNumerals(d.getDate());
    return { weekday, dayNum };
  } catch {
    return { weekday: '', dayNum: dateStr.slice(-2) };
  }
}

interface EmptyCheckboxProps {
  checked: boolean;
  onToggle: () => void;
  label: string;
}

function EmptyCheckbox({ checked, onToggle, label }: EmptyCheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl hover:bg-[#EFEAE0]/70 dark:hover:bg-[#202722] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] dark:focus-visible:ring-[#4ADE80]"
    >
      <span
        className={`w-7 h-7 rounded-lg border-2 inline-flex items-center justify-center transition-all duration-150 ${
          checked
            ? 'bg-[#14532D] border-[#14532D] dark:bg-[#2E7D52] dark:border-[#4ADE80] text-white scale-100'
            : 'bg-white dark:bg-[#111412] border-[#B8AEA0] dark:border-[#4B5850] text-transparent hover:border-[#14532D] dark:hover:border-[#6EE7A0]'
        }`}
      >
        <Check className="w-4 h-4" strokeWidth={3} />
      </span>
    </button>
  );
}

export function WirdView({
  selectedDate,
  todayKey,
  onSelectDate,
  record,
  history,
  onUpdateRecord,
  onOpenMushaf,
  onOpenAdhkar,
  readHadithsCount,
  todayAdhkarDoneCount,
}: WirdViewProps) {
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const last7Days = useMemo(() => getLastNDays(7), []);
  const summary = getCompletionSummary(record);
  const pct = summary.total > 0 ? Math.round((summary.done / summary.total) * 100) : 0;

  // All-time real metrics computed from history
  const totals = useMemo(() => {
    const records = Object.values(history);
    let totalJuz = 0;
    let totalSalawat = 0;
    let totalHawqala = 0;
    let completedDays = 0;
    for (const r of records) {
      totalJuz += Number(r.quranJuz || 0);
      totalSalawat += Number(r.salawatCount || 0);
      totalHawqala += Number(r.hawqalaCount || 0);
      if (r.quranChecked && r.adhkarChecked && r.salawatChecked && r.hawqalaChecked) {
        completedDays += 1;
      }
    }

    // Calculate current streak (consecutive days ending today or yesterday with at least 1 core wird checked)
    let streak = 0;
    const daysToCheck = getLastNDays(60).reverse();
    for (let i = 0; i < daysToCheck.length; i++) {
      const r = history[daysToCheck[i]];
      const hasProgress =
        r &&
        (r.quranChecked || r.adhkarChecked || r.salawatChecked || r.hawqalaChecked || r.quranJuz > 0);
      if (hasProgress) {
        streak += 1;
      } else if (i === 0) {
        // Allow today to be in progress without breaking yesterday's streak
        continue;
      } else {
        break;
      }
    }

    return {
      totalJuz: Number(totalJuz.toFixed(2)),
      totalSalawat,
      totalHawqala,
      completedDays,
      streak,
    };
  }, [history]);

  const achievements = useMemo(
    () => [
      {
        title: 'بداية مباركة',
        detail: 'إتمام ورد واحد على الأقل في يومك',
        unlocked: totals.streak >= 1 || summary.done >= 1,
      },
      {
        title: 'ختم أول جزء',
        detail: 'قراءة جزء كامل من القرآن الكريم',
        unlocked: totals.totalJuz >= 1,
      },
      {
        title: 'ثبات ٧ أيام',
        detail: 'الاستمرار على الورد لمدة ٧ أيام متتالية',
        unlocked: totals.streak >= 7,
      },
      {
        title: 'ذاكر الله كثيراً',
        detail: 'إتمام ١٠٠٠ صلاة على النبي أو حوقلة',
        unlocked: totals.totalSalawat + totals.totalHawqala >= 1000,
      },
      {
        title: 'دارس الأربعين',
        detail: 'قراءة ١٠ أحاديث من الأربعين النووية',
        unlocked: readHadithsCount >= 10,
      },
    ],
    [totals, summary.done, readHadithsCount]
  );

  const handleAddCustomTask = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    onUpdateRecord((prev) => ({
      ...prev,
      customTasks: [
        ...(prev.customTasks ?? []),
        {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          title,
          completed: false,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
    setNewTaskTitle('');
  };

  const handleAdjustJuz = (delta: number) => {
    onUpdateRecord((prev) => {
      const next = Math.max(0, Math.min(30, Number((prev.quranJuz + delta).toFixed(2))));
      return {
        ...prev,
        quranJuz: next,
        quranChecked: next > 0 ? true : prev.quranChecked,
      };
    });
  };

  const handleAddSalawat = (delta: number) => {
    onUpdateRecord((prev) => {
      const next = Math.max(0, prev.salawatCount + delta);
      return {
        ...prev,
        salawatCount: next,
        salawatChecked: next >= prev.salawatTarget ? true : prev.salawatChecked,
      };
    });
  };

  const handleAddHawqala = (delta: number) => {
    onUpdateRecord((prev) => {
      const next = Math.max(0, prev.hawqalaCount + delta);
      return {
        ...prev,
        hawqalaCount: next,
        hawqalaChecked: next >= prev.hawqalaTarget ? true : prev.hawqalaChecked,
      };
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-4 md:py-6 pb-24 md:pb-12 space-y-6">
      {/* Sanctuary Header Card */}
      <section className="relative rounded-2xl overflow-hidden border border-[#E2DACB] dark:border-[#2C352F] min-h-[168px] flex items-end">
        {!imgFailed ? (
          <img
            src="/src/assets/images/mushaf_sanctuary_hero_1797912568190.jpg"
            alt="مكتبة إسلامية هادئة ومصحف أخضر في ضوء الصباح"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-l from-[#14532D] to-[#1D3225]"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/25"
        />
        <div className="relative z-10 w-full p-5 md:p-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs text-white/80 mb-1">
              {formatHijriDate(selectedDate)} · {formatGregorianDate(selectedDate)}
              {selectedDate === todayKey ? ' (اليوم)' : ''}
            </p>
            <h1 className="font-editorial text-2xl md:text-4xl font-bold text-white">
              المهام والورد اليومي والإنجازات
            </h1>
          </div>

          {/* Circular Progress Indicator */}
          <div className="flex items-center gap-3.5 bg-black/35 backdrop-blur-sm border border-white/20 rounded-xl px-4 py-2.5 text-white">
            <svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">
              <circle
                cx="23"
                cy="23"
                r="19"
                fill="none"
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="4"
              />
              <circle
                cx="23"
                cy="23"
                r="19"
                fill="none"
                stroke="#6EE7A0"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={`${Math.PI * 38}`}
                strokeDashoffset={`${Math.PI * 38 * (1 - pct / 100)}`}
                transform="rotate(-90 23 23)"
              />
            </svg>
            <div>
              <div className="text-lg font-bold tabular-nums leading-none">
                {toArabicNumerals(summary.done)} / {toArabicNumerals(summary.total)}
              </div>
              <div className="text-[11px] text-white/80 mt-1 tabular-nums">
                مكتمل ({toArabicNumerals(pct)}٪)
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Horizontal 7-Day Date Selector */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {last7Days.map((dateStr) => {
          const { weekday, dayNum } = formatDayShort(dateStr);
          const isSelected = dateStr === selectedDate;
          const daySum = getCompletionSummary(history[dateStr]);
          const allCoreDone = daySum.done >= 4;
          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => onSelectDate(dateStr)}
              className={`min-w-[68px] py-2.5 px-3 rounded-xl border text-center transition-colors shrink-0 ${
                isSelected
                  ? 'bg-[#14532D] border-[#14532D] text-white dark:bg-[#2E7D52] dark:border-[#2E7D52]'
                  : 'bg-white dark:bg-[#181D1A] border-[#E2DACB] dark:border-[#2C352F] text-[#1C1917] dark:text-[#EFECE6] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]'
              }`}
            >
              <div className={`text-[11px] ${isSelected ? 'text-white/85' : 'text-[#78716C] dark:text-[#A8A29E]'}`}>
                {weekday}
              </div>
              <div className="text-base font-bold tabular-nums my-0.5">{dayNum}</div>
              <div
                className={`text-[10px] tabular-nums ${
                  isSelected
                    ? 'text-[#BBF7D0]'
                    : allCoreDone
                    ? 'text-[#14532D] dark:text-[#6EE7A0] font-semibold'
                    : 'text-[#78716C] dark:text-[#A8A29E]'
                }`}
              >
                {toArabicNumerals(daySum.done)}/{toArabicNumerals(daySum.total)}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Content Split: Daily Wird Checklist + Achievements Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Core Daily Wird Checklist (each row has a prominent empty checkbox box!) */}
        <section className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-2xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
              ورد اليوم
            </h2>
            <span className="text-xs text-[#78716C] dark:text-[#A8A29E]">
              اضغط على الخانة الفارغة بجانب كل ورد لوضع علامة صح
            </span>
          </div>

          {/* 1. Quran Wird */}
          <article
            className={`rounded-2xl border p-5 transition-colors ${
              record.quranChecked
                ? 'border-[#14532D]/40 bg-[#ECFDF3]/50 dark:border-[#4ADE80]/30 dark:bg-[#15241B]'
                : 'border-[#E2DACB] bg-white dark:border-[#2C352F] dark:bg-[#181D1A]'
            }`}
          >
            <div className="flex items-start gap-3">
              <EmptyCheckbox
                checked={record.quranChecked}
                label="تعليم إتمام ورد القرآن الكريم"
                onToggle={() =>
                  onUpdateRecord((prev) => ({ ...prev, quranChecked: !prev.quranChecked }))
                }
              />

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                      ورد القرآن الكريم
                    </h3>
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5">
                      سجّل عدد الأجزاء التي قرأتها اليوم
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={onOpenMushaf}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14532D] dark:text-[#6EE7A0] hover:underline whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>افتح المصحف</span>
                  </button>
                </div>

                {/* Juz Counter Controls */}
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <div className="inline-flex items-center rounded-xl border border-[#E2DACB] dark:border-[#2C352F] bg-[#F8F5EE] dark:bg-[#111412] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => handleAdjustJuz(-0.25)}
                      aria-label="إنقاص ربع جزء"
                      className="min-w-[40px] min-h-[42px] inline-flex items-center justify-center hover:bg-[#EFEAE0] dark:hover:bg-[#202722]"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <div className="px-3 text-sm font-bold tabular-nums text-[#1C1917] dark:text-[#EFECE6] min-w-[100px] text-center">
                      {toArabicNumerals(record.quranJuz)} جزء
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAdjustJuz(0.25)}
                      aria-label="إضافة ربع جزء"
                      className="min-w-[40px] min-h-[42px] inline-flex items-center justify-center hover:bg-[#EFEAE0] dark:hover:bg-[#202722]"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  {[
                    { val: 0.25, label: '+ ربع' },
                    { val: 0.5, label: '+ نصف' },
                    { val: 1, label: '+ جزء كامل' },
                  ].map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={() => handleAdjustJuz(btn.val)}
                      className="min-h-[40px] px-3 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#202722] hover:bg-[#EFEAE0] dark:hover:bg-[#2A332D] text-xs font-medium text-[#1C1917] dark:text-[#EFECE6] transition-colors whitespace-nowrap"
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </article>

          {/* 2. Adhkar Wird */}
          <article
            className={`rounded-2xl border p-5 transition-colors ${
              record.adhkarChecked
                ? 'border-[#14532D]/40 bg-[#ECFDF3]/50 dark:border-[#4ADE80]/30 dark:bg-[#15241B]'
                : 'border-[#E2DACB] bg-white dark:border-[#2C352F] dark:bg-[#181D1A]'
            }`}
          >
            <div className="flex items-start gap-3">
              <EmptyCheckbox
                checked={record.adhkarChecked}
                label="تعليم إتمام ورد الأذكار"
                onToggle={() =>
                  onUpdateRecord((prev) => ({ ...prev, adhkarChecked: !prev.adhkarChecked }))
                }
              />
              <div className="flex-1 min-w-0 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                    ورد الأذكار
                  </h3>
                  <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5 tabular-nums">
                    أذكار الصباح والمساء والنوم وسائر الأذكار
                    {selectedDate === todayKey && todayAdhkarDoneCount > 0
                      ? ` · قرأت ${toArabicNumerals(todayAdhkarDoneCount)} ذكراً اليوم`
                      : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenAdhkar}
                  className="min-h-[38px] px-3.5 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-[#F8F5EE] dark:bg-[#202722] hover:bg-[#EFEAE0] dark:hover:bg-[#2A332D] text-xs font-medium text-[#14532D] dark:text-[#6EE7A0] transition-colors whitespace-nowrap"
                >
                  افتح الأذكار
                </button>
              </div>
            </div>
          </article>

          {/* 3. Salawat Wird */}
          <article
            className={`rounded-2xl border p-5 transition-colors ${
              record.salawatChecked
                ? 'border-[#14532D]/40 bg-[#ECFDF3]/50 dark:border-[#4ADE80]/30 dark:bg-[#15241B]'
                : 'border-[#E2DACB] bg-white dark:border-[#2C352F] dark:bg-[#181D1A]'
            }`}
          >
            <div className="flex items-start gap-3">
              <EmptyCheckbox
                checked={record.salawatChecked}
                label="تعليم إتمام ورد الصلاة على النبي صلى الله عليه وسلم"
                onToggle={() =>
                  onUpdateRecord((prev) => ({ ...prev, salawatChecked: !prev.salawatChecked }))
                }
              />

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                      ورد الصلاة على النبي ﷺ
                    </h3>
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5 tabular-nums">
                      العدد: {toArabicNumerals(record.salawatCount)} من هدف{' '}
                      {toArabicNumerals(record.salawatTarget)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateRecord((prev) => ({
                        ...prev,
                        salawatCount: 0,
                        salawatChecked: false,
                      }))
                    }
                    aria-label="تصفير عداد الصلاة على النبي"
                    className="inline-flex items-center gap-1 text-xs text-[#78716C] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#EFECE6]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>تصفير</span>
                  </button>
                </div>

                {/* Progress Bar */}
                <div className="h-2 mt-3 rounded-full bg-[#EFEAE0] dark:bg-[#202722] overflow-hidden">
                  <div
                    className="h-full bg-[#14532D] dark:bg-[#4ADE80] transition-all duration-200"
                    style={{
                      width: `${Math.min(100, Math.round((record.salawatCount / Math.max(1, record.salawatTarget)) * 100))}%`,
                    }}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {[1, 10, 33, 100].map((inc) => (
                    <button
                      key={inc}
                      type="button"
                      onClick={() => handleAddSalawat(inc)}
                      className="min-h-[40px] px-3.5 rounded-lg bg-[#F4EFE3] hover:bg-[#E8DFCC] dark:bg-[#202722] dark:hover:bg-[#2B352E] text-xs font-semibold text-[#1C1917] dark:text-[#EFECE6] tabular-nums transition-colors active:scale-[0.98]"
                    >
                      +{toArabicNumerals(inc)}
                    </button>
                  ))}
                  <div className="inline-flex items-center gap-1.5 mr-auto text-xs text-[#78716C] dark:text-[#A8A29E]">
                    <span>الهدف:</span>
                    <select
                      value={record.salawatTarget}
                      onChange={(e) =>
                        onUpdateRecord((prev) => ({
                          ...prev,
                          salawatTarget: Number(e.target.value),
                        }))
                      }
                      className="h-9 px-2 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#111412] text-[#1C1917] dark:text-[#EFECE6] text-xs tabular-nums"
                    >
                      {[50, 100, 300, 500, 1000].map((t) => (
                        <option key={t} value={t}>
                          {toArabicNumerals(t)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </article>

          {/* 4. Hawqala Wird */}
          <article
            className={`rounded-2xl border p-5 transition-colors ${
              record.hawqalaChecked
                ? 'border-[#14532D]/40 bg-[#ECFDF3]/50 dark:border-[#4ADE80]/30 dark:bg-[#15241B]'
                : 'border-[#E2DACB] bg-white dark:border-[#2C352F] dark:bg-[#181D1A]'
            }`}
          >
            <div className="flex items-start gap-3">
              <EmptyCheckbox
                checked={record.hawqalaChecked}
                label="تعليم إتمام ورد لا حول ولا قوة إلا بالله"
                onToggle={() =>
                  onUpdateRecord((prev) => ({ ...prev, hawqalaChecked: !prev.hawqalaChecked }))
                }
              />

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                      ورد لا حول ولا قوة إلا بالله
                    </h3>
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5 tabular-nums">
                      العدد: {toArabicNumerals(record.hawqalaCount)} من هدف{' '}
                      {toArabicNumerals(record.hawqalaTarget)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateRecord((prev) => ({
                        ...prev,
                        hawqalaCount: 0,
                        hawqalaChecked: false,
                      }))
                    }
                    aria-label="تصفير عداد الحوقلة"
                    className="inline-flex items-center gap-1 text-xs text-[#78716C] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#EFECE6]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>تصفير</span>
                  </button>
                </div>

                {/* Progress Bar */}
                <div className="h-2 mt-3 rounded-full bg-[#EFEAE0] dark:bg-[#202722] overflow-hidden">
                  <div
                    className="h-full bg-[#9A7432] dark:bg-[#C9A45C] transition-all duration-200"
                    style={{
                      width: `${Math.min(100, Math.round((record.hawqalaCount / Math.max(1, record.hawqalaTarget)) * 100))}%`,
                    }}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {[1, 10, 33, 100].map((inc) => (
                    <button
                      key={inc}
                      type="button"
                      onClick={() => handleAddHawqala(inc)}
                      className="min-h-[40px] px-3.5 rounded-lg bg-[#F4EFE3] hover:bg-[#E8DFCC] dark:bg-[#202722] dark:hover:bg-[#2B352E] text-xs font-semibold text-[#1C1917] dark:text-[#EFECE6] tabular-nums transition-colors active:scale-[0.98]"
                    >
                      +{toArabicNumerals(inc)}
                    </button>
                  ))}
                  <div className="inline-flex items-center gap-1.5 mr-auto text-xs text-[#78716C] dark:text-[#A8A29E]">
                    <span>الهدف:</span>
                    <select
                      value={record.hawqalaTarget}
                      onChange={(e) =>
                        onUpdateRecord((prev) => ({
                          ...prev,
                          hawqalaTarget: Number(e.target.value),
                        }))
                      }
                      className="h-9 px-2 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#111412] text-[#1C1917] dark:text-[#EFECE6] text-xs tabular-nums"
                    >
                      {[50, 100, 300, 500, 1000].map((t) => (
                        <option key={t} value={t}>
                          {toArabicNumerals(t)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </article>

          {/* Custom Extra Tasks */}
          <div className="pt-4">
            <h3 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EFECE6] mb-3">
              مهام وعبادات إضافية
            </h3>

            <form onSubmit={handleAddCustomTask} className="flex items-center gap-2 mb-3">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="أضف مهمة أو ورداً جديداً (مثل: صلاة الضحى، قراءة سورة الملك...)"
                className="flex-1 h-11 px-4 text-sm rounded-xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-[#1C1917] dark:text-[#EFECE6] focus:outline-none focus:ring-2 focus:ring-[#14532D]"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-xl bg-[#14532D] hover:bg-[#0F3F22] dark:bg-[#2E7D52] dark:hover:bg-[#389462] text-white text-sm font-medium whitespace-nowrap shrink-0 transition-colors"
              >
                إضافة
              </button>
            </form>

            {record.customTasks && record.customTasks.length > 0 && (
              <div className="rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] divide-y divide-[#EFEAE0] dark:divide-[#262E29]">
                {record.customTasks.map((task) => (
                  <div
                    key={task.id}
                    className="px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <EmptyCheckbox
                        checked={task.completed}
                        label={`تعليم مهمة ${task.title}`}
                        onToggle={() =>
                          onUpdateRecord((prev) => ({
                            ...prev,
                            customTasks: prev.customTasks.map((t) =>
                              t.id === task.id ? { ...t, completed: !t.completed } : t
                            ),
                          }))
                        }
                      />
                      <span
                        className={`text-sm truncate ${
                          task.completed
                            ? 'line-through text-[#78716C] dark:text-[#A8A29E]'
                            : 'text-[#1C1917] dark:text-[#EFECE6]'
                        }`}
                      >
                        {task.title}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateRecord((prev) => ({
                          ...prev,
                          customTasks: prev.customTasks.filter((t) => t.id !== task.id),
                        }))
                      }
                      aria-label="حذف المهمة"
                      className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg text-[#78716C] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Achievements & Totals Sidebar */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] p-5">
            <h2 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EFECE6] mb-4">
              ملخص إنجازاتك
            </h2>

            <dl className="divide-y divide-[#EFEAE0] dark:divide-[#262E29] text-sm">
              <div className="py-3 flex items-center justify-between">
                <dt className="text-[#57534E] dark:text-[#A8A29E]">أيام الالتزام المتتالية</dt>
                <dd className="font-bold text-[#14532D] dark:text-[#6EE7A0] tabular-nums">
                  {toArabicNumerals(totals.streak)} يوم
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between">
                <dt className="text-[#57534E] dark:text-[#A8A29E]">إجمالي أجزاء القرآن</dt>
                <dd className="font-bold text-[#1C1917] dark:text-[#EFECE6] tabular-nums">
                  {toArabicNumerals(totals.totalJuz)} جزء
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between">
                <dt className="text-[#57534E] dark:text-[#A8A29E]">إجمالي الصلاة على النبي ﷺ</dt>
                <dd className="font-bold text-[#1C1917] dark:text-[#EFECE6] tabular-nums">
                  {toArabicNumerals(totals.totalSalawat)}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between">
                <dt className="text-[#57534E] dark:text-[#A8A29E]">إجمالي الحوقلة</dt>
                <dd className="font-bold text-[#1C1917] dark:text-[#EFECE6] tabular-nums">
                  {toArabicNumerals(totals.totalHawqala)}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between">
                <dt className="text-[#57534E] dark:text-[#A8A29E]">أحاديث الأربعين المقروءة</dt>
                <dd className="font-bold text-[#1C1917] dark:text-[#EFECE6] tabular-nums">
                  {toArabicNumerals(readHadithsCount)} / {toArabicNumerals(42)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] p-5">
            <div className="flex items-center gap-2 mb-4">
              <Award className="w-5 h-5 text-[#9A7432] dark:text-[#C9A45C]" />
              <h2 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                محطات الإنجاز
              </h2>
            </div>

            <div className="divide-y divide-[#EFEAE0] dark:divide-[#262E29]">
              {achievements.map((a) => (
                <div key={a.title} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-semibold ${
                        a.unlocked
                          ? 'text-[#14532D] dark:text-[#6EE7A0]'
                          : 'text-[#57534E] dark:text-[#A8A29E]'
                      }`}
                    >
                      {a.title}
                    </div>
                    <div className="text-[11px] text-[#78716C] dark:text-[#A8A29E] mt-0.5">
                      {a.detail}
                    </div>
                  </div>
                  <span
                    className={`w-6 h-6 rounded-md border inline-flex items-center justify-center shrink-0 ${
                      a.unlocked
                        ? 'bg-[#14532D] border-[#14532D] text-white dark:bg-[#2E7D52] dark:border-[#4ADE80]'
                        : 'border-[#D8CEBC] dark:border-[#344038] text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" strokeWidth={3} />
                  </span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-[#78716C] dark:text-[#A8A29E] leading-relaxed px-1">
            تُحفظ جميع مهامك وأورادك وعلاماتك المرجعية محلياً على هذا الجهاز تلقائياً.
          </p>
        </aside>
      </div>
    </div>
  );
}

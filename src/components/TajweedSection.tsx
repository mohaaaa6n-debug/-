import { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Lightbulb } from 'lucide-react';
import { TAJWEED_LESSONS } from '../data/tajweed';
import { toArabicNumerals } from '../data/surahs';

interface TajweedSectionProps {
  completedIds: number[];
  onToggleComplete: (id: number) => void;
}

export function TajweedSection({ completedIds, onToggleComplete }: TajweedSectionProps) {
  const [selectedId, setSelectedId] = useState<number>(TAJWEED_LESSONS[0].id);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  const activeLesson = useMemo(
    () => TAJWEED_LESSONS.find((l) => l.id === selectedId) ?? TAJWEED_LESSONS[0],
    [selectedId]
  );

  const activeIndex = TAJWEED_LESSONS.findIndex((l) => l.id === activeLesson.id);
  const isDone = completedIds.includes(activeLesson.id);

  const switchLesson = (id: number) => {
    setSelectedId(id);
    setSelectedOption(null);
  };

  return (
    <div className="space-y-6">
      {/* Header Progress */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#E2DACB] dark:border-[#2C352F]">
        <div>
          <h2 className="font-editorial text-2xl md:text-3xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
            علم التجويد المبسط من الصفر
          </h2>
          <p className="text-xs md:text-sm text-[#78716C] dark:text-[#A8A29E] mt-1 tabular-nums">
            منهج سهل وعملي للمبتدئين بأمثلة قرآنية واضحة · أتممت{' '}
            {toArabicNumerals(completedIds.length)} من {toArabicNumerals(TAJWEED_LESSONS.length)} دروس
          </p>
        </div>
        <div className="w-40 h-2 rounded-full bg-[#EFEAE0] dark:bg-[#202722] overflow-hidden">
          <div
            className="h-full bg-[#14532D] dark:bg-[#4ADE80] transition-all duration-200"
            style={{
              width: `${Math.round((completedIds.length / TAJWEED_LESSONS.length) * 100)}%`,
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Lessons List */}
        <aside className="lg:col-span-4 rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] overflow-hidden divide-y divide-[#EFEAE0] dark:divide-[#262E29]">
          {TAJWEED_LESSONS.map((lesson) => {
            const active = lesson.id === activeLesson.id;
            const done = completedIds.includes(lesson.id);
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => switchLesson(lesson.id)}
                className={`w-full px-4 py-3.5 text-right flex items-center gap-3 transition-colors ${
                  active
                    ? 'bg-[#14532D]/8 dark:bg-[#4ADE80]/10'
                    : 'hover:bg-[#F8F5EE] dark:hover:bg-[#202722]'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-lg text-xs font-semibold tabular-nums inline-flex items-center justify-center shrink-0 ${
                    done
                      ? 'bg-[#14532D] text-white dark:bg-[#2E7D52]'
                      : 'bg-[#EFEAE0] dark:bg-[#202722] text-[#57534E] dark:text-[#A8A29E]'
                  }`}
                >
                  {done ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : toArabicNumerals(lesson.id)}
                </span>
                <div className="min-w-0">
                  <div
                    className={`text-sm font-medium leading-snug ${
                      active
                        ? 'text-[#14532D] dark:text-[#6EE7A0] font-semibold'
                        : 'text-[#1C1917] dark:text-[#EFECE6]'
                    }`}
                  >
                    {lesson.title}
                  </div>
                  <div className="text-[11px] text-[#78716C] dark:text-[#A8A29E] mt-0.5">
                    {lesson.level}
                  </div>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Lesson Body */}
        <article className="lg:col-span-8 rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] overflow-hidden">
          <div className="px-6 py-5 border-b border-[#E2DACB] dark:border-[#2C352F] flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                الدرس {toArabicNumerals(activeLesson.id)} · {activeLesson.level}
              </p>
              <h3 className="font-editorial text-2xl font-bold text-[#14532D] dark:text-[#6EE7A0] mt-0.5">
                {activeLesson.title}
              </h3>
              <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
                {activeLesson.summary}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onToggleComplete(activeLesson.id)}
              className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                isDone
                  ? 'bg-[#14532D] text-white border-[#14532D] dark:bg-[#2E7D52] dark:border-[#2E7D52]'
                  : 'bg-[#F8F5EE] dark:bg-[#202722] text-[#1C1917] dark:text-[#EFECE6] border-[#E2DACB] dark:border-[#2C352F]'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isDone ? 'أتممت الدرس' : 'تعليم كمكتمل'}</span>
            </button>
          </div>

          <div className="p-6 md:p-7 space-y-7">
            {/* Simple prose explanation */}
            <div className="space-y-3 text-base leading-[1.9] text-[#292524] dark:text-[#D6D3D1]">
              {activeLesson.explanation.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>

            {/* Rules breakdown */}
            <div className="space-y-3">
              <h4 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                الأحكام والأمثلة القرآنية
              </h4>
              <div className="divide-y divide-[#EFEAE0] dark:divide-[#262E29] rounded-xl border border-[#E2DACB] dark:border-[#2C352F] overflow-hidden">
                {activeLesson.rules.map((rule) => (
                  <div key={rule.name} className="p-4 bg-[#FFFDF8] dark:bg-[#141816] space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-semibold text-base text-[#14532D] dark:text-[#6EE7A0]">
                        {rule.name}
                      </span>
                      {rule.letters && (
                        <span className="text-xs font-medium text-[#9A7432] dark:text-[#C9A45C]">
                          الحروف: {rule.letters}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#292524] dark:text-[#D6D3D1]">{rule.meaning}</p>
                    <p className="font-quran text-xl text-[#1C1917] dark:text-[#F1EFEA] bg-[#F4EFE3]/70 dark:bg-[#1B211D] rounded-lg px-3 py-1.5 inline-block">
                      {rule.example}
                    </p>
                    <p className="text-xs text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
                      طريقة النطق: {rule.howToRead}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Golden Tip */}
            <div className="rounded-xl bg-[#9A7432]/8 dark:bg-[#C9A45C]/10 border border-[#9A7432]/25 dark:border-[#C9A45C]/25 p-4 flex items-start gap-3">
              <Lightbulb className="w-5 h-5 text-[#9A7432] dark:text-[#C9A45C] shrink-0 mt-0.5" />
              <div className="text-sm text-[#292524] dark:text-[#E7E5E4] leading-relaxed">
                <strong className="font-semibold text-[#7A5A22] dark:text-[#E5C989]">
                  قاعدة ذهبية للمبتدئين:{' '}
                </strong>
                {activeLesson.goldenTip}
              </div>
            </div>

            {/* Quick Self-Test */}
            <div className="pt-5 border-t border-[#EFEAE0] dark:border-[#262E29] space-y-3">
              <h4 className="font-editorial text-lg font-bold text-[#1C1917] dark:text-[#EFECE6]">
                اختبر فهمك في ثانية
              </h4>
              <p className="text-sm text-[#292524] dark:text-[#D6D3D1]">
                {activeLesson.quiz.question}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {activeLesson.quiz.options.map((opt, idx) => {
                  const chosen = selectedOption === idx;
                  const isCorrect = idx === activeLesson.quiz.correctIndex;
                  let btnClass =
                    'border-[#E2DACB] dark:border-[#2C352F] bg-[#F8F5EE] dark:bg-[#111412] text-[#1C1917] dark:text-[#EFECE6] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]';
                  if (selectedOption !== null) {
                    if (isCorrect) {
                      btnClass =
                        'border-[#14532D] bg-[#ECFDF3] text-[#14532D] dark:border-[#4ADE80] dark:bg-[#15241B] dark:text-[#6EE7A0] font-semibold';
                    } else if (chosen) {
                      btnClass =
                        'border-red-400 bg-red-50 text-red-800 dark:border-red-500/60 dark:bg-red-950/35 dark:text-red-300';
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSelectedOption(idx)}
                      className={`min-h-[44px] px-3 py-2 rounded-xl border text-sm transition-colors ${btnClass}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {selectedOption !== null && (
                <p className="text-xs leading-relaxed text-[#14532D] dark:text-[#6EE7A0]">
                  {selectedOption === activeLesson.quiz.correctIndex
                    ? activeLesson.quiz.feedback
                    : `حاول مرة أخرى — الإجابة الصحيحة هي: ${activeLesson.quiz.options[activeLesson.quiz.correctIndex]}.`}
                </p>
              )}
            </div>
          </div>

          {/* Prev / Next Lesson */}
          <div className="px-6 py-4 border-t border-[#E2DACB] dark:border-[#2C352F] bg-[#F8F5EE]/60 dark:bg-[#141816] flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={activeIndex <= 0}
              onClick={() => activeIndex > 0 && switchLesson(TAJWEED_LESSONS[activeIndex - 1].id)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#202722] text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
              <span>الدرس السابق</span>
            </button>
            <span className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
              {toArabicNumerals(activeLesson.id)} / {toArabicNumerals(TAJWEED_LESSONS.length)}
            </span>
            <button
              type="button"
              disabled={activeIndex >= TAJWEED_LESSONS.length - 1}
              onClick={() =>
                activeIndex < TAJWEED_LESSONS.length - 1 &&
                switchLesson(TAJWEED_LESSONS[activeIndex + 1].id)
              }
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#202722] text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span>الدرس التالي</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </article>
      </div>
    </div>
  );
}

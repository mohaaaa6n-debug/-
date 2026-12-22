import { useMemo, useState } from 'react';
import { Award, Check, ChevronLeft, RotateCcw, X } from 'lucide-react';
import { QUIZ_META, QUIZ_QUESTIONS, type QuizCategoryId, type QuizQuestion } from '../data/quizzes';
import { toArabicNumerals } from '../data/surahs';

type ActiveMode = QuizCategoryId | 'mixed';

interface QuizStatsStore {
  bestByCategory: Partial<Record<ActiveMode, number>>;
  totalCompleted: number;
}

const STATS_KEY = 'warattil_quiz_stats_v1';

function loadQuizStats(): QuizStatsStore {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return { bestByCategory: {}, totalCompleted: 0 };
    return JSON.parse(raw) as QuizStatsStore;
  } catch {
    return { bestByCategory: {}, totalCompleted: 0 };
  }
}

function saveQuizStats(stats: QuizStatsStore): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore
  }
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function QuizSection() {
  const [stats, setStats] = useState<QuizStatsStore>(() => loadQuizStats());
  const [selectedCount, setSelectedCount] = useState<5 | 10 | 20>(10);
  const [sessionMode, setSessionMode] = useState<ActiveMode | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState(false);

  const startQuiz = (mode: ActiveMode) => {
    const pool =
      mode === 'mixed'
        ? QUIZ_QUESTIONS
        : QUIZ_QUESTIONS.filter((q) => q.category === mode);
    const chosen = shuffle(pool).slice(0, Math.min(selectedCount, pool.length));
    setSessionMode(mode);
    setQuestions(chosen);
    setCurrentIndex(0);
    setAnswers({});
    setFinished(false);
  };

  const currentQuestion = questions[currentIndex] ?? null;
  const chosenOption = currentQuestion ? answers[currentQuestion.id] : undefined;

  const scoreInfo = useMemo(() => {
    let correct = 0;
    for (const q of questions) {
      if (answers[q.id] === q.correctIndex) correct += 1;
    }
    const total = questions.length;
    const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
    return { correct, total, pct };
  }, [questions, answers]);

  const handleChooseOption = (idx: number) => {
    if (!currentQuestion || answers[currentQuestion.id] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: idx }));
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((i) => i + 1);
      return;
    }
    // Finish exam & persist real best score
    if (sessionMode) {
      let correct = 0;
      for (const q of questions) {
        if (answers[q.id] === q.correctIndex) correct += 1;
      }
      const pct = questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0;
      setStats((prev) => {
        const nextBest = Math.max(prev.bestByCategory[sessionMode] ?? 0, pct);
        const updated: QuizStatsStore = {
          bestByCategory: { ...prev.bestByCategory, [sessionMode]: nextBest },
          totalCompleted: prev.totalCompleted + 1,
        };
        saveQuizStats(updated);
        return updated;
      });
    }
    setFinished(true);
  };

  const getEncouragement = (pct: number): string => {
    if (pct >= 90) return 'ما شاء الله، إتقان ممتاز وثبات رائع في العلم.';
    if (pct >= 75) return 'أداء جيد جداً! مراجعة يسيرة وتصل للدرجة الكاملة بإذن الله.';
    if (pct >= 50) return 'بداية طيبة، أعد المحاولة بعد مراجعة الدروس لترسيخ المعلومة.';
    return 'لا بأس أبداً، كل خطأ اليوم هو معلومة ثابتة غداً. راجع القسم وأعد الاختبار.';
  };

  // ==================== HUB SCREEN ====================
  if (!sessionMode) {
    const cards: ActiveMode[] = ['tajweed', 'fiqh', 'quran', 'mixed'];
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#E2DACB] dark:border-[#2C352F]">
          <div>
            <h2 className="font-editorial text-2xl md:text-3xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
              الاختبارات التفاعلية
            </h2>
            <p className="text-xs md:text-sm text-[#78716C] dark:text-[#A8A29E] mt-1 tabular-nums">
              اختبر معلوماتك مع تصحيح فوري وشرح كل إجابة · أنجزت{' '}
              {toArabicNumerals(stats.totalCompleted)} اختباراً
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFEAE0] dark:bg-[#181D1A] border border-[#E2DACB] dark:border-[#2C352F]">
            {([5, 10, 20] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setSelectedCount(cnt)}
                className={`min-h-[34px] px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap tabular-nums ${
                  selectedCount === cnt
                    ? 'bg-white dark:bg-[#202722] text-[#14532D] dark:text-[#6EE7A0] shadow-xs'
                    : 'text-[#57534E] dark:text-[#A8A29E]'
                }`}
              >
                {toArabicNumerals(cnt)} أسئلة
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cards.map((mode) => {
            const meta = QUIZ_META[mode];
            const best = stats.bestByCategory[mode];
            return (
              <article
                key={mode}
                className="rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] p-6 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#78716C] dark:text-[#A8A29E]">
                    <span>{meta.subtitle}</span>
                    {best !== undefined && (
                      <span className="font-semibold text-[#14532D] dark:text-[#6EE7A0] tabular-nums">
                        أفضل نتيجة: {toArabicNumerals(best)}٪
                      </span>
                    )}
                  </div>
                  <h3 className="font-editorial text-2xl font-bold text-[#1C1917] dark:text-[#EFECE6] mt-1.5">
                    {meta.title}
                  </h3>
                  <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1.5 leading-relaxed">
                    {meta.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => startQuiz(mode)}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#14532D] hover:bg-[#0F3F22] dark:bg-[#2E7D52] dark:hover:bg-[#389462] text-white text-sm font-semibold transition-colors"
                >
                  <span>ابدأ الاختبار ({toArabicNumerals(selectedCount)} أسئلة)</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  // ==================== RESULTS SCREEN ====================
  if (finished) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] p-7 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#14532D]/10 dark:bg-[#4ADE80]/15 text-[#14532D] dark:text-[#6EE7A0] inline-flex items-center justify-center mx-auto">
            <Award className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">
              {QUIZ_META[sessionMode].title}
            </p>
            <h2 className="font-editorial text-4xl font-bold text-[#14532D] dark:text-[#6EE7A0] tabular-nums mt-1">
              {toArabicNumerals(scoreInfo.pct)}٪
            </h2>
            <p className="text-sm text-[#1C1917] dark:text-[#EFECE6] mt-1 tabular-nums">
              أجبت إجابة صحيحة عن {toArabicNumerals(scoreInfo.correct)} من{' '}
              {toArabicNumerals(scoreInfo.total)} أسئلة
            </p>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-2 leading-relaxed max-w-md mx-auto">
              {getEncouragement(scoreInfo.pct)}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => startQuiz(sessionMode)}
              className="min-h-[42px] inline-flex items-center gap-2 px-5 rounded-xl bg-[#14532D] hover:bg-[#0F3F22] dark:bg-[#2E7D52] text-white text-sm font-medium"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة الاختبار</span>
            </button>
            <button
              type="button"
              onClick={() => setSessionMode(null)}
              className="min-h-[42px] px-5 rounded-xl border border-[#E2DACB] dark:border-[#2C352F] bg-[#F8F5EE] dark:bg-[#202722] text-sm font-medium"
            >
              اختيار قسم آخر
            </button>
          </div>
        </div>

        {/* Full Answer Review */}
        <div className="rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E2DACB] dark:border-[#2C352F]">
            <h3 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
              مراجعة الإجابات والتصحيح
            </h3>
          </div>
          <div className="divide-y divide-[#EFEAE0] dark:divide-[#262E29]">
            {questions.map((q, idx) => {
              const userAns = answers[q.id];
              const isCorrect = userAns === q.correctIndex;
              return (
                <div key={q.id} className="p-5 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                      {toArabicNumerals(idx + 1)}. {q.question}
                    </p>
                    <span
                      className={`w-6 h-6 rounded-md inline-flex items-center justify-center shrink-0 ${
                        isCorrect
                          ? 'bg-[#14532D] text-white dark:bg-[#2E7D52]'
                          : 'bg-red-700 text-white'
                      }`}
                    >
                      {isCorrect ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                    </span>
                  </div>
                  {!isCorrect && userAns !== undefined && (
                    <p className="text-xs text-red-700 dark:text-red-300">
                      إجابتك: {q.options[userAns]}
                    </p>
                  )}
                  <p className="text-xs text-[#14532D] dark:text-[#6EE7A0] font-medium">
                    الإجابة الصحيحة: {q.options[q.correctIndex]}
                  </p>
                  <p className="text-xs text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
                    {q.explanation}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ==================== ACTIVE QUESTION SCREEN ====================
  const progressPct = Math.round(((currentIndex + 1) / questions.length) * 100);

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-xs text-[#78716C] dark:text-[#A8A29E]">
            {QUIZ_META[sessionMode].title}
          </div>
          <div className="text-sm font-semibold tabular-nums text-[#1C1917] dark:text-[#EFECE6]">
            السؤال {toArabicNumerals(currentIndex + 1)} من {toArabicNumerals(questions.length)}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSessionMode(null)}
          className="text-xs text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#EFECE6] px-3 py-1.5 rounded-lg border border-[#E2DACB] dark:border-[#2C352F]"
        >
          خروج
        </button>
      </div>

      <div className="h-2 rounded-full bg-[#EFEAE0] dark:bg-[#202722] overflow-hidden">
        <div
          className="h-full bg-[#14532D] dark:bg-[#4ADE80] transition-all duration-200"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {currentQuestion && (
        <article className="rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] p-6 md:p-7 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#9A7432] dark:text-[#C9A45C] mb-2">
              {QUIZ_META[currentQuestion.category].title.replace('اختبار ', '')}
            </p>
            <h3 className="font-editorial text-2xl font-bold leading-relaxed text-[#1C1917] dark:text-[#EFECE6]">
              {currentQuestion.question}
            </h3>
          </div>

          <div className="space-y-2.5">
            {currentQuestion.options.map((opt, idx) => {
              const isAnswered = chosenOption !== undefined;
              const isChosen = chosenOption === idx;
              const isRight = idx === currentQuestion.correctIndex;

              let style =
                'border-[#E2DACB] dark:border-[#2C352F] bg-[#F8F5EE] dark:bg-[#111412] text-[#1C1917] dark:text-[#EFECE6] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]';
              if (isAnswered) {
                if (isRight) {
                  style =
                    'border-[#14532D] bg-[#ECFDF3] text-[#14532D] dark:border-[#4ADE80] dark:bg-[#15241B] dark:text-[#6EE7A0] font-semibold';
                } else if (isChosen) {
                  style =
                    'border-red-400 bg-red-50 text-red-800 dark:border-red-500/60 dark:bg-red-950/35 dark:text-red-300';
                } else {
                  style =
                    'border-[#E2DACB] dark:border-[#2C352F] bg-[#F8F5EE]/60 dark:bg-[#111412]/60 text-[#78716C] dark:text-[#78716C]';
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleChooseOption(idx)}
                  className={`w-full min-h-[50px] px-4 py-3 rounded-xl border text-right text-sm transition-colors flex items-center justify-between gap-3 ${style}`}
                >
                  <span>{opt}</span>
                  {isAnswered && isRight && <Check className="w-4 h-4 shrink-0" strokeWidth={2.5} />}
                  {isAnswered && isChosen && !isRight && <X className="w-4 h-4 shrink-0" strokeWidth={2.5} />}
                </button>
              );
            })}
          </div>

          {chosenOption !== undefined && (
            <div className="pt-4 border-t border-[#EFEAE0] dark:border-[#262E29] space-y-4">
              <div className="text-sm leading-relaxed text-[#292524] dark:text-[#D6D3D1]">
                <strong
                  className={
                    chosenOption === currentQuestion.correctIndex
                      ? 'text-[#14532D] dark:text-[#6EE7A0]'
                      : 'text-red-700 dark:text-red-300'
                  }
                >
                  {chosenOption === currentQuestion.correctIndex
                    ? 'إجابة صحيحة! '
                    : 'إجابة غير صحيحة — '}
                </strong>
                {currentQuestion.explanation}
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#14532D] hover:bg-[#0F3F22] dark:bg-[#2E7D52] text-white text-sm font-semibold"
              >
                <span>
                  {currentIndex < questions.length - 1 ? 'السؤال التالي' : 'عرض النتيجة النهائية'}
                </span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          )}
        </article>
      )}
    </div>
  );
}

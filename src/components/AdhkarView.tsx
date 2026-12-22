import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, RotateCcw, Search, ChevronLeft, BookMarked } from 'lucide-react';
import { toArabicNumerals } from '../data/surahs';
import { fetchAllAdhkar } from '../services/adhkarService';
import type { AdhkarCategoryGroup } from '../types';

interface AdhkarViewProps {
  progress: Record<string, number>;
  onIncrementDhikr: (key: string, max: number) => void;
  onResetCategory: (keys: string[]) => void;
  adhkarWirdChecked: boolean;
  onToggleAdhkarWird: () => void;
}

const FEATURED_SHORTCUTS: Array<{ label: string; keywords: string[] }> = [
  { label: 'الصباح والمساء', keywords: ['الصباح والمساء'] },
  { label: 'النوم', keywords: ['أذكار النوم'] },
  { label: 'الاستيقاظ', keywords: ['الاستيقاظ من النوم'] },
  { label: 'دخول وخروج المنزل', keywords: ['المنزل'] },
  { label: 'دخول وخروج الخلاء', keywords: ['الخلاء'] },
  { label: 'الركوب والسفر', keywords: ['الركوب', 'السفر'] },
  { label: 'الصلاة والمسجد', keywords: ['المسجد', 'بعد السلام'] },
  { label: 'الطعام والشراب', keywords: ['الطعام'] },
];

export function AdhkarView({
  progress,
  onIncrementDhikr,
  onResetCategory,
  adhkarWirdChecked,
  onToggleAdhkarWird,
}: AdhkarViewProps) {
  const [categories, setCategories] = useState<AdhkarCategoryGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    let active = true;
    fetchAllAdhkar().then((data) => {
      if (!active) return;
      setCategories(data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return categories;
    return categories.filter(
      (cat) =>
        cat.category.includes(q) ||
        cat.items.some((item) => item.text.includes(q))
    );
  }, [categories, searchQuery]);

  const activeCategory = useMemo(() => {
    if (selectedId === null) return null;
    return categories.find((c) => c.id === selectedId) ?? null;
  }, [categories, selectedId]);

  const getCategoryStats = (cat: AdhkarCategoryGroup) => {
    const total = cat.items.length;
    let done = 0;
    for (const item of cat.items) {
      const k = `${cat.id}_${item.id}`;
      if ((progress[k] ?? 0) >= item.count) {
        done += 1;
      }
    }
    return { done, total };
  };

  const handleShortcutClick = (keywords: string[]) => {
    const found = categories.find((cat) =>
      keywords.some((kw) => cat.category.includes(kw))
    );
    if (found) {
      setSelectedId(found.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setSearchQuery(keywords[0]);
      setSelectedId(null);
    }
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const totalCompletedToday = useMemo(() => {
    return Object.entries(progress).filter(([, val]) => val > 0).length;
  }, [progress]);

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-6 pb-24 md:pb-10">
      {/* Compact Serene Editorial Banner */}
      <div className="relative rounded-2xl overflow-hidden mb-6 border border-[#E2DACB] dark:border-[#2C352F] min-h-[140px] flex items-end">
        {!imgFailed ? (
          <img
            src="/src/assets/images/courtyard_dawn_calm_1797912568461.jpg"
            alt="رواق هادئ عند الفجر يبعث على السكينة والطمأنينة"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-l from-[#14532D] to-[#23382B]"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/45 to-black/25"
        />
        <div className="relative z-10 w-full p-5 md:p-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-editorial text-2xl md:text-3xl font-bold text-white">
              الأذكار اليومية الشاملة
            </h1>
            <p className="text-xs md:text-sm text-white/85 mt-1">
              حصن المسلم كاملاً · {toArabicNumerals(categories.length || 132)} باباً · أذكار الصباح والمساء والنوم والمنزل والخلاء والسفر
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleAdhkarWird}
            className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              adhkarWirdChecked
                ? 'bg-[#4ADE80] text-[#052E16]'
                : 'bg-white/95 text-[#1C1917] hover:bg-white'
            }`}
          >
            <span
              className={`w-4 h-4 rounded border inline-flex items-center justify-center ${
                adhkarWirdChecked
                  ? 'bg-[#052E16] border-[#052E16] text-white'
                  : 'border-[#78716C]'
              }`}
            >
              {adhkarWirdChecked && <Check className="w-3 h-3" strokeWidth={3} />}
            </span>
            <span>{adhkarWirdChecked ? 'أتممت ورد الأذكار اليوم' : 'تعليم ورد الأذكار ✓'}</span>
          </button>
        </div>
      </div>

      {/* Quick Featured Category Shortcuts */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-5">
        <button
          type="button"
          onClick={() => {
            setSelectedId(null);
            setSearchQuery('');
          }}
          className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors border ${
            selectedId === null && !searchQuery
              ? 'bg-[#14532D] text-white border-[#14532D] dark:bg-[#2E7D52] dark:border-[#2E7D52]'
              : 'bg-white dark:bg-[#181D1A] text-[#57534E] dark:text-[#A8A29E] border-[#E2DACB] dark:border-[#2C352F] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]'
          }`}
        >
          جميع الأبواب
        </button>
        {FEATURED_SHORTCUTS.map((sc) => {
          const isMatch =
            activeCategory && sc.keywords.some((kw) => activeCategory.category.includes(kw));
          return (
            <button
              key={sc.label}
              type="button"
              onClick={() => handleShortcutClick(sc.keywords)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors border ${
                isMatch
                  ? 'bg-[#14532D] text-white border-[#14532D] dark:bg-[#2E7D52] dark:border-[#2E7D52]'
                  : 'bg-white dark:bg-[#181D1A] text-[#57534E] dark:text-[#A8A29E] border-[#E2DACB] dark:border-[#2C352F] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]'
              }`}
            >
              {sc.label}
            </button>
          );
        })}
      </div>

      {/* Category Reader View vs All Categories Directory */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-24 rounded-xl bg-white dark:bg-[#181D1A] border border-[#E2DACB] dark:border-[#2C352F]"
            />
          ))}
        </div>
      ) : activeCategory ? (
        <div className="space-y-5">
          {/* Active Category Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2DACB] dark:border-[#2C352F]">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-xs font-medium text-[#1C1917] dark:text-[#EFECE6] hover:bg-[#EFEAE0] dark:hover:bg-[#202722] whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="w-4 h-4 rotate-180" />
                <span>كل الأبواب</span>
              </button>
              <div className="min-w-0">
                <h2 className="font-editorial text-xl md:text-2xl font-bold text-[#1C1917] dark:text-[#EFECE6] truncate">
                  {activeCategory.category}
                </h2>
                <p className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                  {(() => {
                    const st = getCategoryStats(activeCategory);
                    return `تم إنجاز ${toArabicNumerals(st.done)} من ${toArabicNumerals(st.total)} ذكراً`;
                  })()}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const keys = activeCategory.items.map((it) => `${activeCategory.id}_${it.id}`);
                onResetCategory(keys);
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-xs font-medium text-[#57534E] dark:text-[#A8A29E] hover:bg-[#EFEAE0] dark:hover:bg-[#202722] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>تصفير العداد</span>
            </button>
          </div>

          {/* Dhikr Cards */}
          <div className="space-y-4">
            {activeCategory.items.map((item, idx) => {
              const key = `${activeCategory.id}_${item.id}`;
              const current = progress[key] ?? 0;
              const isDone = current >= item.count;
              const pct = Math.min(100, Math.round((current / item.count) * 100));

              return (
                <article
                  key={key}
                  className={`rounded-2xl border transition-colors p-5 md:p-6 ${
                    isDone
                      ? 'border-[#14532D]/35 bg-[#ECFDF3]/55 dark:border-[#4ADE80]/30 dark:bg-[#15241B]'
                      : 'border-[#E2DACB] bg-white dark:border-[#2C352F] dark:bg-[#181D1A]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-3 text-xs text-[#78716C] dark:text-[#A8A29E]">
                    <span className="tabular-nums">
                      الذكر {toArabicNumerals(idx + 1)} · التكرار المطلوب: {toArabicNumerals(item.count)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(key, item.text)}
                      aria-label="نسخ الذكر"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-[#EFEAE0] dark:hover:bg-[#202722] transition-colors"
                    >
                      {copiedKey === key ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#14532D] dark:text-[#6EE7A0]" />
                          <span className="text-[#14532D] dark:text-[#6EE7A0]">تم النسخ</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>نسخ</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="font-editorial text-xl md:text-2xl leading-[2] text-[#1C1917] dark:text-[#F1EFEA] mb-5">
                    {item.text}
                  </p>

                  {/* Tap-to-count Bar */}
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onIncrementDhikr(key, item.count)}
                      disabled={isDone}
                      className={`min-h-[48px] flex-1 sm:flex-initial sm:min-w-[190px] inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-xl font-medium text-sm transition-all active:scale-[0.99] ${
                        isDone
                          ? 'bg-[#14532D] text-white dark:bg-[#2E7D52] cursor-default'
                          : 'bg-[#F4EFE3] hover:bg-[#E8E0CE] text-[#1C1917] dark:bg-[#202722] dark:hover:bg-[#2B352E] dark:text-[#EFECE6] border border-[#D8CEBC] dark:border-[#344038]'
                      }`}
                    >
                      {isDone ? (
                        <>
                          <Check className="w-4 h-4" strokeWidth={2.5} />
                          <span className="tabular-nums">
                            مكتمل ({toArabicNumerals(item.count)}/{toArabicNumerals(item.count)})
                          </span>
                        </>
                      ) : (
                        <span className="tabular-nums">
                          اضغط للتسبيح · {toArabicNumerals(current)} / {toArabicNumerals(item.count)}
                        </span>
                      )}
                    </button>

                    <div className="hidden sm:block flex-1 h-2 rounded-full bg-[#EFEAE0] dark:bg-[#202722] overflow-hidden">
                      <div
                        className="h-full bg-[#14532D] dark:bg-[#4ADE80] transition-all duration-200"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Search Bar & Daily Quiet Counter */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="w-4 h-4 text-[#78716C] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في جميع الأذكار (الصباح، النوم، الخلاء، الركوب...)"
                className="w-full h-11 pr-10 pl-4 text-sm rounded-xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-[#1C1917] dark:text-[#EFECE6] focus:outline-none focus:ring-2 focus:ring-[#14532D]"
              />
            </div>

            <div className="text-xs text-[#57534E] dark:text-[#A8A29E] tabular-nums">
              أذكار قرأتها اليوم: <strong className="text-[#14532D] dark:text-[#6EE7A0]">{toArabicNumerals(totalCompletedToday)}</strong>
            </div>
          </div>

          {filteredCategories.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E] rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A]">
              لم يُعثر على أذكار مطابقة لبحثك.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredCategories.map((cat) => {
                const st = getCategoryStats(cat);
                const allDone = st.total > 0 && st.done === st.total;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedId(cat.id)}
                    className="group text-right p-4 rounded-xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] hover:border-[#14532D]/50 dark:hover:border-[#6EE7A0]/45 transition-colors flex flex-col justify-between min-h-[96px]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-editorial text-lg font-bold text-[#1C1917] dark:text-[#EFECE6] group-hover:text-[#14532D] dark:group-hover:text-[#6EE7A0] transition-colors leading-snug">
                        {cat.category}
                      </h3>
                      {allDone ? (
                        <Check className="w-4 h-4 text-[#14532D] dark:text-[#6EE7A0] shrink-0 mt-1" strokeWidth={2.5} />
                      ) : (
                        <BookMarked className="w-4 h-4 text-[#9A7432] dark:text-[#C9A45C] opacity-60 shrink-0 mt-1" />
                      )}
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                      <span>{toArabicNumerals(st.total)} أذكار</span>
                      <span>
                        {st.done > 0 ? `أنجزت ${toArabicNumerals(st.done)}/${toArabicNumerals(st.total)}` : 'افتح القراءة'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Search,
} from 'lucide-react';
import { toArabicNumerals } from '../data/surahs';
import { fetchNawawiHadiths } from '../services/adhkarService';
import type { NawawiHadithFull } from '../types';

interface NawawiViewProps {
  readHadiths: number[];
  onToggleRead: (number: number) => void;
  savedHadiths: number[];
  onToggleSaved: (number: number) => void;
  embedded?: boolean;
}

export function NawawiView({
  readHadiths,
  onToggleRead,
  savedHadiths,
  onToggleSaved,
  embedded = false,
}: NawawiViewProps) {
  const [hadiths, setHadiths] = useState<NawawiHadithFull[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedNum, setSelectedNum] = useState<number>(1);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'read' | 'unread' | 'saved'>('all');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetchNawawiHadiths().then((list) => {
      if (!active) return;
      setHadiths(list);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const filteredList = useMemo(() => {
    const q = search.trim();
    return hadiths.filter((h) => {
      if (filter === 'read' && !readHadiths.includes(h.number)) return false;
      if (filter === 'unread' && readHadiths.includes(h.number)) return false;
      if (filter === 'saved' && !savedHadiths.includes(h.number)) return false;
      if (!q) return true;
      return (
        h.title.includes(q) ||
        h.explanation.includes(q) ||
        h.text.includes(q) ||
        String(h.number) === q
      );
    });
  }, [hadiths, search, filter, readHadiths, savedHadiths]);

  const activeHadith = useMemo(() => {
    return hadiths.find((h) => h.number === selectedNum) ?? hadiths[0] ?? null;
  }, [hadiths, selectedNum]);

  const activeIndex = useMemo(() => {
    if (!activeHadith) return -1;
    return hadiths.findIndex((h) => h.number === activeHadith.number);
  }, [hadiths, activeHadith]);

  const handleCopy = async () => {
    if (!activeHadith) return;
    try {
      const content = `الحديث ${activeHadith.number}: ${activeHadith.title}\n\n${activeHadith.text}\n\nالشرح:\n${activeHadith.explanation}`;
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className={embedded ? '' : 'max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-6 pb-24 md:pb-10'}>
      {/* Header Summary */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 mb-6 border-b border-[#E2DACB] dark:border-[#2C352F]">
        <div>
          <h1 className="font-editorial text-2xl md:text-3xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
            الأربعون النووية وشرحها
          </h1>
          <p className="text-xs md:text-sm text-[#78716C] dark:text-[#A8A29E] mt-1 tabular-nums">
            {toArabicNumerals(hadiths.length || 42)} حديثاً جامعاً للإمام النووي رحمه الله · أتممت قراءة{' '}
            {toArabicNumerals(readHadiths.length)} من {toArabicNumerals(42)}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFEAE0] dark:bg-[#181D1A] border border-[#E2DACB] dark:border-[#2C352F]">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'unread', label: 'لم يُقرأ' },
              { id: 'read', label: 'مقروء' },
              { id: 'saved', label: 'المحفوظ' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`min-h-[34px] px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                filter === f.id
                  ? 'bg-white dark:bg-[#202722] text-[#14532D] dark:text-[#6EE7A0] shadow-xs'
                  : 'text-[#57534E] dark:text-[#A8A29E]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
          <div className="lg:col-span-4 h-96 rounded-2xl bg-white dark:bg-[#181D1A] border border-[#E2DACB] dark:border-[#2C352F]" />
          <div className="lg:col-span-8 h-96 rounded-2xl bg-white dark:bg-[#181D1A] border border-[#E2DACB] dark:border-[#2C352F]" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Index Rail */}
          <aside className="lg:col-span-4 rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] overflow-hidden flex flex-col max-h-[420px] lg:max-h-[calc(100vh-14rem)]">
            <div className="p-3.5 border-b border-[#E2DACB] dark:border-[#2C352F]">
              <div className="relative">
                <Search className="w-4 h-4 text-[#78716C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ابحث في الأحاديث أو الشرح..."
                  className="w-full h-10 pr-9 pl-3 text-sm rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-[#F8F5EE] dark:bg-[#111412] text-[#1C1917] dark:text-[#EFECE6] focus:outline-none focus:ring-2 focus:ring-[#14532D]"
                />
              </div>
            </div>

            <div className="overflow-y-auto reading-scroll divide-y divide-[#EFEAE0] dark:divide-[#262E29]">
              {filteredList.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#78716C] dark:text-[#A8A29E]">
                  لا توجد أحاديث مطابقة للتصفية الحالية.
                </div>
              ) : (
                filteredList.map((h) => {
                  const isActive = activeHadith?.number === h.number;
                  const isRead = readHadiths.includes(h.number);
                  const isSaved = savedHadiths.includes(h.number);
                  return (
                    <button
                      key={h.number}
                      type="button"
                      onClick={() => setSelectedNum(h.number)}
                      className={`w-full px-4 py-3 text-right flex items-center justify-between gap-3 transition-colors ${
                        isActive
                          ? 'bg-[#14532D]/8 dark:bg-[#4ADE80]/10'
                          : 'hover:bg-[#F8F5EE] dark:hover:bg-[#202722]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg text-xs font-semibold tabular-nums inline-flex items-center justify-center shrink-0 ${
                            isRead
                              ? 'bg-[#14532D] text-white dark:bg-[#2E7D52]'
                              : 'bg-[#EFEAE0] dark:bg-[#202722] text-[#57534E] dark:text-[#A8A29E]'
                          }`}
                        >
                          {isRead ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : toArabicNumerals(h.number)}
                        </span>
                        <div className="min-w-0">
                          <div
                            className={`text-sm font-medium truncate ${
                              isActive
                                ? 'text-[#14532D] dark:text-[#6EE7A0] font-semibold'
                                : 'text-[#1C1917] dark:text-[#EFECE6]'
                            }`}
                          >
                            {h.title}
                          </div>
                          <div className="text-[11px] text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                            الحديث {toArabicNumerals(h.number)} · {h.source}
                          </div>
                        </div>
                      </div>
                      {isSaved && (
                        <Bookmark
                          className="w-3.5 h-3.5 text-[#9A7432] dark:text-[#C9A45C] shrink-0"
                          fill="currentColor"
                        />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Hadith Reading & Commentary Panel */}
          {activeHadith && (
            <article className="lg:col-span-8 rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E2DACB] dark:border-[#2C352F] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                    الحديث {toArabicNumerals(activeHadith.number)} · {activeHadith.source}
                  </p>
                  <h2 className="font-editorial text-2xl font-bold text-[#14532D] dark:text-[#6EE7A0] mt-0.5">
                    {activeHadith.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleRead(activeHadith.number)}
                    className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                      readHadiths.includes(activeHadith.number)
                        ? 'bg-[#14532D] text-white border-[#14532D] dark:bg-[#2E7D52] dark:border-[#2E7D52]'
                        : 'bg-[#F8F5EE] dark:bg-[#202722] text-[#1C1917] dark:text-[#EFECE6] border-[#E2DACB] dark:border-[#2C352F]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>
                      {readHadiths.includes(activeHadith.number) ? 'تمت القراءة' : 'تعليم كمقروء'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleSaved(activeHadith.number)}
                    aria-label="حفظ الحديث"
                    className={`min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border transition-colors ${
                      savedHadiths.includes(activeHadith.number)
                        ? 'border-[#9A7432] bg-[#9A7432]/10 text-[#9A7432] dark:border-[#C9A45C] dark:text-[#C9A45C]'
                        : 'border-[#E2DACB] dark:border-[#2C352F] text-[#57534E] dark:text-[#A8A29E] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]'
                    }`}
                  >
                    <Bookmark
                      className="w-4 h-4"
                      fill={savedHadiths.includes(activeHadith.number) ? 'currentColor' : 'none'}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={handleCopy}
                    aria-label="نسخ الحديث والشرح"
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[#E2DACB] dark:border-[#2C352F] text-[#57534E] dark:text-[#A8A29E] hover:bg-[#EFEAE0] dark:hover:bg-[#202722] transition-colors"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-[#14532D] dark:text-[#6EE7A0]" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="p-6 md:p-8 space-y-8">
                {/* Hadith Matn */}
                {activeHadith.text ? (
                  <div className="rounded-xl bg-[#F8F5EE] dark:bg-[#111412] border border-[#E7DEC9] dark:border-[#2C352F] p-5 md:p-6">
                    <div className="text-xs font-medium text-[#9A7432] dark:text-[#C9A45C] mb-3">
                      نص الحديث الشريف
                    </div>
                    <p className="font-editorial text-xl md:text-2xl leading-[2.05] text-[#1C1917] dark:text-[#F1EFEA]">
                      {activeHadith.text}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#F8F5EE] dark:bg-[#111412] border border-[#E7DEC9] dark:border-[#2C352F] p-5 text-sm text-[#78716C] dark:text-[#A8A29E]">
                    يتعذر تحميل متن الحديث الكامل حالياً بدون اتصال بالإنترنت، لكن الشرح والفوائد متاحة أدناه.
                  </div>
                )}

                {/* Explanation */}
                <div>
                  <h3 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EFECE6] mb-3">
                    شرح الحديث
                  </h3>
                  <p className="text-base leading-[1.95] text-[#292524] dark:text-[#D6D3D1]">
                    {activeHadith.explanation}
                  </p>
                </div>

                {/* Practical Benefits */}
                <div className="pt-6 border-t border-[#EFEAE0] dark:border-[#262E29]">
                  <h3 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EFECE6] mb-3">
                    أبرز الفوائد المستنبطة
                  </h3>
                  <ul className="space-y-2.5">
                    {activeHadith.benefits.map((benefit, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-3 text-sm md:text-base leading-relaxed text-[#292524] dark:text-[#D6D3D1]"
                      >
                        <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#14532D] dark:bg-[#6EE7A0] shrink-0" />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Prev / Next Hadith Navigation */}
              <div className="px-6 py-4 border-t border-[#E2DACB] dark:border-[#2C352F] bg-[#F8F5EE]/60 dark:bg-[#141816] flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={activeIndex <= 0}
                  onClick={() => activeIndex > 0 && setSelectedNum(hadiths[activeIndex - 1].number)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#202722] text-xs font-medium text-[#1C1917] dark:text-[#EFECE6] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#EFEAE0] dark:hover:bg-[#29322C]"
                >
                  <ChevronRight className="w-4 h-4" />
                  <span>الحديث السابق</span>
                </button>
                <span className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                  {toArabicNumerals(activeHadith.number)} / {toArabicNumerals(hadiths.length)}
                </span>
                <button
                  type="button"
                  disabled={activeIndex >= hadiths.length - 1}
                  onClick={() =>
                    activeIndex < hadiths.length - 1 &&
                    setSelectedNum(hadiths[activeIndex + 1].number)
                  }
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#202722] text-xs font-medium text-[#1C1917] dark:text-[#EFECE6] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#EFEAE0] dark:hover:bg-[#29322C]"
                >
                  <span>الحديث التالي</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </article>
          )}
        </div>
      )}
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Bookmark, Check, ChevronDown, ChevronUp, Copy, Search } from 'lucide-react';
import {
  ASMA_AL_HUSNA,
  ASMA_CATEGORIES,
  ASMA_VIRTUES_GUIDE,
} from '../data/asmaAlHusna';
import { toArabicNumerals } from '../data/surahs';

const SAVED_KEY = 'warattil_asma_saved_v1';
const READ_KEY = 'warattil_asma_read_v1';

function loadNumberList(key: string): number[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    return JSON.parse(raw) as number[];
  } catch {
    return [];
  }
}

function saveNumberList(key: string, list: number[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function AsmaAlHusnaSection() {
  const [category, setCategory] = useState<string>('الكل');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [showGuide, setShowGuide] = useState(true);
  const [search, setSearch] = useState('');
  const [savedIds, setSavedIds] = useState<number[]>(() => loadNumberList(SAVED_KEY));
  const [readIds, setReadIds] = useState<number[]>(() => loadNumberList(READ_KEY));
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const toggleSaved = (order: number) => {
    setSavedIds((prev) => {
      const next = prev.includes(order) ? prev.filter((x) => x !== order) : [...prev, order];
      saveNumberList(SAVED_KEY, next);
      return next;
    });
  };

  const toggleRead = (order: number) => {
    setReadIds((prev) => {
      const next = prev.includes(order) ? prev.filter((x) => x !== order) : [...prev, order];
      saveNumberList(READ_KEY, next);
      return next;
    });
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // ignore
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim();
    return ASMA_AL_HUSNA.filter((item) => {
      if (category !== 'الكل' && item.category !== category) return false;
      if (showSavedOnly && !savedIds.includes(item.order)) return false;
      if (!q) return true;
      return (
        item.name.includes(q) ||
        item.meaning.includes(q) ||
        item.howToDua.includes(q) ||
        item.category.includes(q)
      );
    });
  }, [category, showSavedOnly, search, savedIds]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#E2DACB] dark:border-[#2C352F]">
        <div>
          <p className="text-xs text-[#9A7432] dark:text-[#C9A45C] font-medium mb-1">
            {ASMA_VIRTUES_GUIDE.verseRef}
          </p>
          <h2 className="font-editorial text-2xl md:text-3xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
            أسماء الله الحسنى
          </h2>
          <p className="text-xs md:text-sm text-[#78716C] dark:text-[#A8A29E] mt-1 tabular-nums">
            جميع الأسماء الحسنى الـ{toArabicNumerals(99)} مع شرح كل اسم وكيفية الدعاء به · تعلّمت{' '}
            {toArabicNumerals(readIds.length)} من {toArabicNumerals(99)}
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#78716C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم أو معنى (الرحيم، الرزاق، الشافي...)"
            className="w-full h-10 pr-9 pl-3 text-sm rounded-xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-[#1C1917] dark:text-[#EFECE6] focus:outline-none focus:ring-2 focus:ring-[#14532D]"
          />
        </div>
      </div>

      {/* Supreme Name Banner */}
      <section className="rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-[#FFFDF8] dark:bg-[#181D1A] p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <p className="font-quran text-2xl md:text-3xl text-[#14532D] dark:text-[#6EE7A0]">
              {ASMA_VIRTUES_GUIDE.verse}
            </p>
            <div className="flex flex-wrap items-baseline gap-3 pt-1">
              <span className="font-quran text-3xl md:text-4xl font-bold text-[#9A7432] dark:text-[#E5C989]">
                {ASMA_VIRTUES_GUIDE.supremeName.name}
              </span>
              <span className="text-xs text-[#78716C] dark:text-[#A8A29E]">
                الاسم الأعظم الجامع
              </span>
            </div>
            <p className="text-sm leading-[1.9] text-[#292524] dark:text-[#D6D3D1]">
              {ASMA_VIRTUES_GUIDE.supremeName.meaning}
            </p>
            <p className="text-sm leading-relaxed text-[#14532D] dark:text-[#6EE7A0] font-medium pt-1">
              دعاء: {ASMA_VIRTUES_GUIDE.supremeName.dua}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              handleCopy(
                'supreme',
                `${ASMA_VIRTUES_GUIDE.supremeName.name}\n${ASMA_VIRTUES_GUIDE.supremeName.meaning}\n${ASMA_VIRTUES_GUIDE.supremeName.dua}`
              )
            }
            aria-label="نسخ الدعاء"
            className="min-h-[36px] px-3 inline-flex items-center gap-1.5 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] text-xs font-medium text-[#57534E] dark:text-[#D6D3D1] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]"
          >
            {copiedKey === 'supreme' ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#14532D] dark:text-[#6EE7A0]" />
                <span>تم النسخ</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>نسخ الدعاء</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Collapsible Virtue & How-to Guide */}
      <section className="rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          className="w-full px-5 md:px-6 py-4 flex items-center justify-between gap-3 text-right hover:bg-[#F8F5EE]/70 dark:hover:bg-[#202722]/60 transition-colors"
        >
          <div>
            <h3 className="font-editorial text-lg md:text-xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
              {ASMA_VIRTUES_GUIDE.title}
            </h3>
            <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5">
              فضل الدعاء بها · أربع خطوات عملية للدعاء بأسماء الله الحسنى
            </p>
          </div>
          {showGuide ? (
            <ChevronUp className="w-5 h-5 text-[#78716C] shrink-0" />
          ) : (
            <ChevronDown className="w-5 h-5 text-[#78716C] shrink-0" />
          )}
        </button>

        {showGuide && (
          <div className="px-5 md:px-6 pb-6 pt-2 border-t border-[#EFEAE0] dark:border-[#262E29] space-y-5">
            <div>
              <h4 className="text-xs font-bold text-[#9A7432] dark:text-[#C9A45C] mb-2">
                فضل الدعاء بأسماء الله الحسنى
              </h4>
              <ul className="space-y-1.5 text-sm leading-relaxed text-[#292524] dark:text-[#D6D3D1]">
                {ASMA_VIRTUES_GUIDE.virtues.map((v) => (
                  <li key={v} className="flex items-start gap-2">
                    <span aria-hidden="true" className="text-[#9A7432] dark:text-[#C9A45C] shrink-0">
                      ·
                    </span>
                    <span>{v}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold text-[#14532D] dark:text-[#6EE7A0] mb-2.5">
                كيف تدعو الله بأسمائه الحسنى؟
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {ASMA_VIRTUES_GUIDE.howToSteps.map((s, idx) => (
                  <div
                    key={s.step}
                    className="rounded-xl border border-[#EFEAE0] dark:border-[#262E29] bg-[#F8F5EE]/70 dark:bg-[#202722]/60 p-3.5"
                  >
                    <p className="text-xs font-bold text-[#14532D] dark:text-[#6EE7A0] mb-1 tabular-nums">
                      {toArabicNumerals(idx + 1)}. {s.step}
                    </p>
                    <p className="text-xs md:text-sm leading-relaxed text-[#57534E] dark:text-[#D6D3D1]">
                      {s.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-xs text-[#78716C] dark:text-[#A8A29E] leading-relaxed">
              {ASMA_VIRTUES_GUIDE.scholarlyNote}
            </p>
          </div>
        )}
      </section>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-[#EFEAE0] dark:bg-[#181D1A] border border-[#E2DACB] dark:border-[#2C352F]">
          <button
            type="button"
            onClick={() => setShowSavedOnly(false)}
            className={`min-h-[36px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              !showSavedOnly
                ? 'bg-white dark:bg-[#202722] text-[#14532D] dark:text-[#6EE7A0] font-semibold shadow-xs'
                : 'text-[#57534E] dark:text-[#A8A29E]'
            }`}
          >
            جميع الأسماء ({toArabicNumerals(99)})
          </button>
          <button
            type="button"
            onClick={() => setShowSavedOnly(true)}
            className={`min-h-[36px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              showSavedOnly
                ? 'bg-white dark:bg-[#202722] text-[#14532D] dark:text-[#6EE7A0] font-semibold shadow-xs'
                : 'text-[#57534E] dark:text-[#A8A29E]'
            }`}
          >
            المحفوظ ({toArabicNumerals(savedIds.length)})
          </button>
        </div>

        <span className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
          {toArabicNumerals(filtered.length)} اسماً
        </span>
      </div>

      {/* Category strip */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {ASMA_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`min-h-[36px] px-3.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              category === cat
                ? 'bg-[#14532D] text-white border-[#14532D] dark:bg-[#2E7D52] dark:border-[#2E7D52]'
                : 'bg-white dark:bg-[#181D1A] text-[#57534E] dark:text-[#A8A29E] border-[#E2DACB] dark:border-[#2C352F] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Names Grid */}
      {filtered.length === 0 ? (
        <div className="py-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E] rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A]">
          لا توجد أسماء مطابقة لبحثك.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const isSaved = savedIds.includes(item.order);
            const isRead = readIds.includes(item.order);
            const copyText = `${item.name}\nالمعنى: ${item.meaning}\nالدعاء به: ${item.howToDua}`;
            return (
              <article
                key={item.order}
                className={`rounded-2xl border p-5 transition-colors flex flex-col justify-between gap-4 ${
                  isRead
                    ? 'border-[#14532D]/35 bg-[#ECFDF3]/30 dark:border-[#4ADE80]/25 dark:bg-[#15241B]'
                    : 'border-[#E2DACB] bg-white dark:border-[#2C352F] dark:bg-[#181D1A]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                        {toArabicNumerals(item.order)} · {item.category}
                      </p>
                      <h3 className="font-quran text-3xl text-[#14532D] dark:text-[#6EE7A0] mt-1 leading-normal">
                        {item.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleSaved(item.order)}
                        aria-label={isSaved ? 'إزالة من المحفوظات' : 'حفظ الاسم'}
                        className={`min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg border transition-colors ${
                          isSaved
                            ? 'border-[#9A7432]/50 bg-[#9A7432]/12 text-[#9A7432] dark:text-[#E5C989]'
                            : 'border-[#E2DACB] dark:border-[#2C352F] text-[#78716C] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]'
                        }`}
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(String(item.order), copyText)}
                        aria-label="نسخ الاسم والدعاء"
                        className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg border border-[#E2DACB] dark:border-[#2C352F] text-[#78716C] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]"
                      >
                        {copiedKey === String(item.order) ? (
                          <Check className="w-3.5 h-3.5 text-[#14532D] dark:text-[#6EE7A0]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-[#292524] dark:text-[#D6D3D1]">
                    {item.meaning}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#EFEAE0] dark:border-[#262E29] space-y-2.5">
                  <div>
                    <h4 className="text-[11px] font-bold text-[#9A7432] dark:text-[#C9A45C] mb-1">
                      كيف تدعو به؟
                    </h4>
                    <p className="text-xs md:text-sm leading-relaxed text-[#57534E] dark:text-[#D6D3D1]">
                      {item.howToDua}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleRead(item.order)}
                    className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                      isRead
                        ? 'bg-[#14532D] text-white border-[#14532D] dark:bg-[#2E7D52] dark:border-[#2E7D52]'
                        : 'bg-[#F8F5EE] dark:bg-[#202722] text-[#57534E] dark:text-[#D6D3D1] border-[#E2DACB] dark:border-[#2C352F]'
                    }`}
                  >
                    <Check className="w-3 h-3" />
                    <span>{isRead ? 'تم التعلّم' : 'تحديد كمقروء'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

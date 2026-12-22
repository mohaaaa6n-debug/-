import { useMemo, useState } from 'react';
import { Bookmark, Check, Copy, Search } from 'lucide-react';
import { SAHIH_CATEGORIES, SAHIH_HADITHS } from '../data/sahihHadiths';
import { toArabicNumerals } from '../data/surahs';

const READ_KEY = 'warattil_sahih_read_v1';
const SAVED_KEY = 'warattil_sahih_saved_v1';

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

type SourceFilter = 'all' | 'muttafaq' | 'bukhari' | 'muslim' | 'saved';

export function SahihHadithSection() {
  const [category, setCategory] = useState('الكل');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [search, setSearch] = useState('');
  const [readIds, setReadIds] = useState<number[]>(() => loadNumberList(READ_KEY));
  const [savedIds, setSavedIds] = useState<number[]>(() => loadNumberList(SAVED_KEY));
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const toggleRead = (id: number) => {
    setReadIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveNumberList(READ_KEY, next);
      return next;
    });
  };

  const toggleSaved = (id: number) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveNumberList(SAVED_KEY, next);
      return next;
    });
  };

  const handleCopy = async (id: number, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim();
    return SAHIH_HADITHS.filter((h) => {
      if (category !== 'الكل' && h.category !== category) return false;
      if (sourceFilter === 'saved' && !savedIds.includes(h.id)) return false;
      if (sourceFilter === 'muttafaq' && !h.source.includes('متفق عليه')) return false;
      if (sourceFilter === 'bukhari' && h.source !== 'رواه البخاري') return false;
      if (sourceFilter === 'muslim' && h.source !== 'رواه مسلم') return false;
      if (!q) return true;
      return (
        h.title.includes(q) ||
        h.text.includes(q) ||
        h.explanation.includes(q) ||
        h.narrator.includes(q) ||
        h.category.includes(q)
      );
    });
  }, [category, sourceFilter, search, savedIds]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#E2DACB] dark:border-[#2C352F]">
        <div>
          <h2 className="font-editorial text-2xl md:text-3xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
            الأحاديث الصحيحة (البخاري ومسلم)
          </h2>
          <p className="text-xs md:text-sm text-[#78716C] dark:text-[#A8A29E] mt-1 tabular-nums">
            مختارات صحيحة مشروحة ببساطة مع فوائد عملية · قرأت{' '}
            {toArabicNumerals(readIds.length)} من {toArabicNumerals(SAHIH_HADITHS.length)} حديثاً
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#78716C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث (الصدق، الأم، الغضب، النية...)"
            className="w-full h-10 pr-9 pl-3 text-sm rounded-xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-[#1C1917] dark:text-[#EFECE6] focus:outline-none focus:ring-2 focus:ring-[#14532D]"
          />
        </div>
      </div>

      {/* Source & Saved Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#EFEAE0] dark:bg-[#181D1A] border border-[#E2DACB] dark:border-[#2C352F] overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'muttafaq', label: 'متفق عليه' },
              { id: 'bukhari', label: 'البخاري' },
              { id: 'muslim', label: 'مسلم' },
              { id: 'saved', label: `المحفوظ (${toArabicNumerals(savedIds.length)})` },
            ] as Array<{ id: SourceFilter; label: string }>
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSourceFilter(f.id)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                sourceFilter === f.id
                  ? 'bg-white dark:bg-[#202722] text-[#14532D] dark:text-[#6EE7A0] font-semibold shadow-xs'
                  : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#EFECE6]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <span className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
          {toArabicNumerals(filtered.length)} حديثاً
        </span>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {SAHIH_CATEGORIES.map((cat) => (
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

      {/* Hadith Cards */}
      {filtered.length === 0 ? (
        <div className="py-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E] rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A]">
          لا توجد أحاديث مطابقة لبحثك أو التصفية المختارة.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((h) => {
            const isRead = readIds.includes(h.id);
            const isSaved = savedIds.includes(h.id);
            const copyText = `${h.title}\n${h.text}\n(${h.narrator} — ${h.source})\n\nالشرح:\n${h.explanation}`;
            return (
              <article
                key={h.id}
                className={`rounded-2xl border p-5 md:p-6 transition-colors ${
                  isRead
                    ? 'border-[#14532D]/35 bg-[#ECFDF3]/40 dark:border-[#4ADE80]/25 dark:bg-[#15241B]'
                    : 'border-[#E2DACB] bg-white dark:border-[#2C352F] dark:bg-[#181D1A]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums mb-1">
                      {h.category} · عن {h.narrator} · {h.source}
                    </p>
                    <h3 className="font-editorial text-xl md:text-2xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                      {toArabicNumerals(h.id)}. {h.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleSaved(h.id)}
                      aria-label={isSaved ? 'إزالة من المحفوظات' : 'حفظ الحديث'}
                      className={`min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border transition-colors ${
                        isSaved
                          ? 'border-[#9A7432]/50 bg-[#9A7432]/12 text-[#9A7432] dark:text-[#E5C989]'
                          : 'border-[#E2DACB] dark:border-[#2C352F] text-[#78716C] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(h.id, copyText)}
                      aria-label="نسخ الحديث"
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-[#E2DACB] dark:border-[#2C352F] text-[#78716C] hover:bg-[#EFEAE0] dark:hover:bg-[#202722] transition-colors"
                    >
                      {copiedId === h.id ? (
                        <Check className="w-4 h-4 text-[#14532D] dark:text-[#6EE7A0]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleRead(h.id)}
                      className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                        isRead
                          ? 'bg-[#14532D] text-white border-[#14532D] dark:bg-[#2E7D52] dark:border-[#2E7D52]'
                          : 'bg-[#F8F5EE] dark:bg-[#202722] text-[#1C1917] dark:text-[#EFECE6] border-[#E2DACB] dark:border-[#2C352F]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isRead ? 'تمت القراءة' : 'مقروء'}</span>
                    </button>
                  </div>
                </div>

                <blockquote className="my-4 py-4 border-y border-[#EFEAE0] dark:border-[#262E29] font-editorial text-xl md:text-2xl leading-[2] text-[#14532D] dark:text-[#6EE7A0]">
                  {h.text}
                </blockquote>

                <div className="space-y-3">
                  <div>
                    <h4 className="text-xs font-bold text-[#9A7432] dark:text-[#C9A45C] mb-1">
                      الشرح المبسط
                    </h4>
                    <p className="text-sm leading-[1.9] text-[#292524] dark:text-[#D6D3D1]">
                      {h.explanation}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-[#14532D] dark:text-[#6EE7A0] mb-1.5">
                      فوائد عملية
                    </h4>
                    <ul className="space-y-1.5 text-sm leading-relaxed text-[#57534E] dark:text-[#D6D3D1]">
                      {h.benefits.map((b) => (
                        <li key={b} className="flex items-start gap-2">
                          <span aria-hidden="true" className="text-[#9A7432] dark:text-[#C9A45C] shrink-0">
                            ·
                          </span>
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Bookmark, Check, Copy, Search } from 'lucide-react';
import { RIYAD_CHAPTERS, RIYAD_HADITHS, RIYAD_INTRO } from '../data/riyad';
import { toArabicNumerals } from '../data/surahs';

const READ_KEY = 'warattil_riyad_read_v1';
const SAVED_KEY = 'warattil_riyad_saved_v1';

function loadStringList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    return JSON.parse(raw) as string[];
  } catch {
    return [];
  }
}

function saveStringList(key: string, list: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function RiyadSection() {
  const [chapter, setChapter] = useState<string>('الكل');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [readIds, setReadIds] = useState<string[]>(() => loadStringList(READ_KEY));
  const [savedIds, setSavedIds] = useState<string[]>(() => loadStringList(SAVED_KEY));
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggleRead = (id: string) => {
    setReadIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveStringList(READ_KEY, next);
      return next;
    });
  };

  const toggleSaved = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveStringList(SAVED_KEY, next);
      return next;
    });
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim();
    return RIYAD_HADITHS.filter((h) => {
      if (chapter !== 'الكل' && h.chapter !== chapter) return false;
      if (showSavedOnly && !savedIds.includes(h.id)) return false;
      if (!q) return true;
      return (
        h.title.includes(q) ||
        h.summary.includes(q) ||
        h.explanation.includes(q) ||
        h.chapter.includes(q) ||
        h.narrator.includes(q)
      );
    });
  }, [chapter, showSavedOnly, search, savedIds]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#E2DACB] dark:border-[#2C352F]">
        <div className="max-w-2xl">
          <p className="text-xs text-[#9A7432] dark:text-[#C9A45C] font-medium mb-1">
            {RIYAD_INTRO.author}
          </p>
          <h2 className="font-editorial text-2xl md:text-3xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
            {RIYAD_INTRO.title}
          </h2>
          <p className="text-xs md:text-sm text-[#57534E] dark:text-[#D6D3D1] leading-relaxed mt-2">
            {RIYAD_INTRO.overview}
          </p>
          <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-2 tabular-nums">
            قرأت {toArabicNumerals(readIds.length)} من {toArabicNumerals(RIYAD_HADITHS.length)} مختارة
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#78716C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث (التوبة، الصبر، الرفق، الذكر...)"
            className="w-full h-10 pr-9 pl-3 text-sm rounded-xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-[#1C1917] dark:text-[#EFECE6] focus:outline-none focus:ring-2 focus:ring-[#14532D]"
          />
        </div>
      </div>

      {/* View toggle + count */}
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
            جميع المختارات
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
          {toArabicNumerals(filtered.length)} حديثاً
        </span>
      </div>

      {/* Chapters Filter */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {RIYAD_CHAPTERS.map((ch) => (
          <button
            key={ch}
            type="button"
            onClick={() => setChapter(ch)}
            className={`min-h-[36px] px-3.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              chapter === ch
                ? 'bg-[#14532D] text-white border-[#14532D] dark:bg-[#2E7D52] dark:border-[#2E7D52]'
                : 'bg-white dark:bg-[#181D1A] text-[#57534E] dark:text-[#A8A29E] border-[#E2DACB] dark:border-[#2C352F] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]'
            }`}
          >
            {ch}
          </button>
        ))}
      </div>

      {/* Cards */}
      {filtered.length === 0 ? (
        <div className="py-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E] rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A]">
          لا توجد أحاديث مطابقة لبحثك أو التصفية المختارة.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((h) => {
            const isRead = readIds.includes(h.id);
            const isSaved = savedIds.includes(h.id);
            const copyText = `${h.title} (${h.chapter})\n${h.summary}\n(${h.narrator} — ${h.source})\n\nالشرح:\n${h.explanation}`;
            return (
              <article
                key={h.id}
                className={`rounded-2xl border p-5 md:p-6 transition-colors ${
                  isRead
                    ? 'border-[#14532D]/35 bg-[#ECFDF3]/35 dark:border-[#4ADE80]/25 dark:bg-[#15241B]'
                    : 'border-[#E2DACB] bg-white dark:border-[#2C352F] dark:bg-[#181D1A]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums mb-1">
                      {h.chapter} · عن {h.narrator} · {h.source}
                    </p>
                    <h3 className="font-editorial text-xl md:text-2xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                      {toArabicNumerals(h.order)}. {h.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleSaved(h.id)}
                      aria-label={isSaved ? 'إزالة من المحفوظات' : 'حفظ'}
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
                      aria-label="نسخ المختارة"
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-[#E2DACB] dark:border-[#2C352F] text-[#78716C] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]"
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
                      className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg border text-xs font-medium whitespace-nowrap ${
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

                <p className="my-3 py-3.5 border-y border-[#EFEAE0] dark:border-[#262E29] text-[15px] md:text-base leading-[1.95] text-[#14532D] dark:text-[#6EE7A0] font-medium">
                  {h.summary}
                </p>

                <div className="space-y-3">
                  <div>
                    <h4 className="text-xs font-bold text-[#9A7432] dark:text-[#C9A45C] mb-1">
                      الشرح والتأمل
                    </h4>
                    <p className="text-sm leading-[1.9] text-[#292524] dark:text-[#D6D3D1]">
                      {h.explanation}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-[#14532D] dark:text-[#6EE7A0] mb-1.5">
                      دروس عملية لحياتك
                    </h4>
                    <ul className="space-y-1.5 text-sm leading-relaxed text-[#57534E] dark:text-[#D6D3D1]">
                      {h.lessons.map((lesson) => (
                        <li key={lesson} className="flex items-start gap-2">
                          <span aria-hidden="true" className="text-[#9A7432] dark:text-[#C9A45C] shrink-0">
                            ·
                          </span>
                          <span>{lesson}</span>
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

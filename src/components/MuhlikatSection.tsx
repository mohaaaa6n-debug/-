import { useMemo, useState } from 'react';
import { Check, Copy, Search } from 'lucide-react';
import { MUHLIKAT_BOOKS, MUHLIKAT_INTRO } from '../data/muhlikat';
import { toArabicNumerals } from '../data/surahs';

const READ_KEY = 'warattil_muhlikat_read_v1';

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

export function MuhlikatSection() {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>('all');
  const [readIds, setReadIds] = useState<string[]>(() => loadStringList(READ_KEY));
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggleRead = (id: string) => {
    setReadIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveStringList(READ_KEY, next);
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
    return MUHLIKAT_BOOKS.filter((book) => {
      if (selectedId !== 'all' && book.id !== selectedId) return false;
      if (!q) return true;
      return (
        book.title.includes(q) ||
        book.subtitle.includes(q) ||
        book.summary.includes(q) ||
        book.remedy.includes(q) ||
        book.points.some((p) => p.label.includes(q) || p.detail.includes(q))
      );
    });
  }, [search, selectedId]);

  const progressPct = Math.round((readIds.length / MUHLIKAT_BOOKS.length) * 100);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#E2DACB] dark:border-[#2C352F]">
        <div className="max-w-2xl">
          <p className="text-xs text-[#9A7432] dark:text-[#C9A45C] font-medium mb-1">
            {MUHLIKAT_INTRO.author}
          </p>
          <h2 className="font-editorial text-2xl md:text-3xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
            {MUHLIKAT_INTRO.title}
          </h2>
          <p className="text-xs md:text-sm text-[#57534E] dark:text-[#D6D3D1] leading-relaxed mt-2">
            {MUHLIKAT_INTRO.overview}
          </p>
          <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-2 tabular-nums">
            أتممت قراءة {toArabicNumerals(readIds.length)} من {toArabicNumerals(MUHLIKAT_BOOKS.length)} كتب
          </p>
        </div>

        <div className="w-full sm:w-72 space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#78716C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث (اللسان، الرياء، الغضب، الكبر...)"
              className="w-full h-10 pr-9 pl-3 text-sm rounded-xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-[#1C1917] dark:text-[#EFECE6] focus:outline-none focus:ring-2 focus:ring-[#14532D]"
            />
          </div>
          <div className="h-1.5 rounded-full bg-[#EFEAE0] dark:bg-[#202722] overflow-hidden">
            <div
              className="h-full bg-[#14532D] dark:bg-[#4ADE80] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Gentle framing note */}
      <div className="rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-[#FFFDF8] dark:bg-[#181D1A] px-5 py-3.5 text-sm text-[#57534E] dark:text-[#D6D3D1] leading-relaxed">
        {MUHLIKAT_INTRO.note}
      </div>

      {/* Book jump filter */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setSelectedId('all')}
          className={`min-h-[36px] px-3.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            selectedId === 'all'
              ? 'bg-[#14532D] text-white border-[#14532D] dark:bg-[#2E7D52] dark:border-[#2E7D52]'
              : 'bg-white dark:bg-[#181D1A] text-[#57534E] dark:text-[#A8A29E] border-[#E2DACB] dark:border-[#2C352F] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]'
          }`}
        >
          جميع الكتب ({toArabicNumerals(MUHLIKAT_BOOKS.length)})
        </button>
        {MUHLIKAT_BOOKS.map((book) => {
          const shortTitle = book.title.replace(/^كتاب\s+/, '');
          const isRead = readIds.includes(book.id);
          return (
            <button
              key={book.id}
              type="button"
              onClick={() => setSelectedId(book.id)}
              className={`min-h-[36px] px-3.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors inline-flex items-center gap-1.5 ${
                selectedId === book.id
                  ? 'bg-[#14532D] text-white border-[#14532D] dark:bg-[#2E7D52] dark:border-[#2E7D52]'
                  : 'bg-white dark:bg-[#181D1A] text-[#57534E] dark:text-[#A8A29E] border-[#E2DACB] dark:border-[#2C352F] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]'
              }`}
            >
              {isRead && <Check className="w-3 h-3 shrink-0" />}
              <span>{toArabicNumerals(book.order)}. {shortTitle}</span>
            </button>
          );
        })}
      </div>

      {/* Books List */}
      {filtered.length === 0 ? (
        <div className="py-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E] rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A]">
          لا توجد مباحث مطابقة لبحثك.
        </div>
      ) : (
        <div className="space-y-5">
          {filtered.map((book) => {
            const isRead = readIds.includes(book.id);
            const copyText = `${book.title}\n${book.summary}\n\nأبرز المحاور:\n${book.points
              .map((p) => `- ${p.label}: ${p.detail}`)
              .join('\n')}\n\nطريق العلاج:\n${book.remedy}\n\n${book.quote}`;

            return (
              <article
                key={book.id}
                className={`rounded-2xl border p-5 md:p-6 transition-colors space-y-4 ${
                  isRead
                    ? 'border-[#14532D]/35 bg-[#ECFDF3]/35 dark:border-[#4ADE80]/25 dark:bg-[#15241B]'
                    : 'border-[#E2DACB] bg-white dark:border-[#2C352F] dark:bg-[#181D1A]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums mb-1">
                      الكتاب {toArabicNumerals(book.order)} · {book.subtitle}
                    </p>
                    <h3 className="font-editorial text-xl md:text-2xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                      {book.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(book.id, copyText)}
                      aria-label="نسخ الملخص"
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-[#E2DACB] dark:border-[#2C352F] text-[#78716C] hover:bg-[#EFEAE0] dark:hover:bg-[#202722] transition-colors"
                    >
                      {copiedId === book.id ? (
                        <Check className="w-4 h-4 text-[#14532D] dark:text-[#6EE7A0]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleRead(book.id)}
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

                <p className="text-sm md:text-[15px] leading-[1.9] text-[#292524] dark:text-[#D6D3D1]">
                  {book.summary}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  {book.points.map((pt) => (
                    <div
                      key={pt.label}
                      className="rounded-xl border border-[#EFEAE0] dark:border-[#262E29] bg-[#F8F5EE]/70 dark:bg-[#202722]/60 p-3.5"
                    >
                      <h4 className="text-xs font-bold text-[#14532D] dark:text-[#6EE7A0] mb-1">
                        {pt.label}
                      </h4>
                      <p className="text-xs md:text-sm leading-relaxed text-[#57534E] dark:text-[#D6D3D1]">
                        {pt.detail}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-[#EFEAE0] dark:border-[#262E29] space-y-2.5">
                  <div>
                    <h4 className="text-xs font-bold text-[#9A7432] dark:text-[#C9A45C] mb-1">
                      طريق العلاج والمجاهدة
                    </h4>
                    <p className="text-sm leading-[1.9] text-[#292524] dark:text-[#D6D3D1]">
                      {book.remedy}
                    </p>
                  </div>

                  <p className="font-editorial text-base md:text-lg text-[#14532D] dark:text-[#6EE7A0] pt-1">
                    {book.quote}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

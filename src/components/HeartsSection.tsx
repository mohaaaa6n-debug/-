import { useMemo, useState } from 'react';
import { Check, Copy, Search } from 'lucide-react';
import { HEART_ACTIONS, HEART_DISEASES, HEARTS_INTRO } from '../data/hearts';
import { toArabicNumerals } from '../data/surahs';

const DISEASES_READ_KEY = 'warattil_heart_diseases_read_v1';
const ACTIONS_READ_KEY = 'warattil_heart_actions_read_v1';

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

type HeartsTab = 'diseases' | 'actions';

export function HeartsSection() {
  const [activeTab, setActiveTab] = useState<HeartsTab>('diseases');
  const [search, setSearch] = useState('');
  const [readDiseases, setReadDiseases] = useState<string[]>(() => loadStringList(DISEASES_READ_KEY));
  const [readActions, setReadActions] = useState<string[]>(() => loadStringList(ACTIONS_READ_KEY));
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggleDiseaseRead = (id: string) => {
    setReadDiseases((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveStringList(DISEASES_READ_KEY, next);
      return next;
    });
  };

  const toggleActionRead = (id: string) => {
    setReadActions((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveStringList(ACTIONS_READ_KEY, next);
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

  const filteredDiseases = useMemo(() => {
    const q = search.trim();
    if (!q) return HEART_DISEASES;
    return HEART_DISEASES.filter(
      (d) =>
        d.name.includes(q) ||
        d.signs.includes(q) ||
        d.cause.includes(q) ||
        d.remedy.includes(q) ||
        d.dua.includes(q)
    );
  }, [search]);

  const filteredActions = useMemo(() => {
    const q = search.trim();
    if (!q) return HEART_ACTIONS;
    return HEART_ACTIONS.filter(
      (a) =>
        a.name.includes(q) ||
        a.meaning.includes(q) ||
        a.fruits.includes(q) ||
        a.howToCultivate.includes(q)
    );
  }, [search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#E2DACB] dark:border-[#2C352F]">
        <div className="max-w-2xl">
          <p className="text-xs text-[#9A7432] dark:text-[#C9A45C] font-medium mb-1">
            {HEARTS_INTRO.subtitle}
          </p>
          <h2 className="font-editorial text-2xl md:text-3xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
            {HEARTS_INTRO.title}
          </h2>
          <p className="text-xs md:text-sm text-[#57534E] dark:text-[#D6D3D1] leading-relaxed mt-2">
            {HEARTS_INTRO.overview}
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#78716C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              activeTab === 'diseases'
                ? 'ابحث (قسوة، حسد، رياء، غفلة...)'
                : 'ابحث (الإخلاص، التوكل، الرضا...)'
            }
            className="w-full h-10 pr-9 pl-3 text-sm rounded-xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-[#1C1917] dark:text-[#EFECE6] focus:outline-none focus:ring-2 focus:ring-[#14532D]"
          />
        </div>
      </div>

      {/* Two sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-[#EFEAE0] dark:bg-[#181D1A] border border-[#E2DACB] dark:border-[#2C352F]">
          <button
            type="button"
            onClick={() => setActiveTab('diseases')}
            className={`min-h-[38px] px-4 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === 'diseases'
                ? 'bg-white dark:bg-[#202722] text-[#14532D] dark:text-[#6EE7A0] font-semibold shadow-xs'
                : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#EFECE6]'
            }`}
          >
            آفات القلوب وعلاجها ({toArabicNumerals(HEART_DISEASES.length)})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('actions')}
            className={`min-h-[38px] px-4 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === 'actions'
                ? 'bg-white dark:bg-[#202722] text-[#14532D] dark:text-[#6EE7A0] font-semibold shadow-xs'
                : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#EFECE6]'
            }`}
          >
            أعمال القلوب ({toArabicNumerals(HEART_ACTIONS.length)})
          </button>
        </div>

        <span className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
          {activeTab === 'diseases'
            ? `قرأت ${toArabicNumerals(readDiseases.length)} من ${toArabicNumerals(HEART_DISEASES.length)}`
            : `قرأت ${toArabicNumerals(readActions.length)} من ${toArabicNumerals(HEART_ACTIONS.length)}`}
        </span>
      </div>

      {/* Heart Diseases Tab */}
      {activeTab === 'diseases' && (
        filteredDiseases.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E] rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A]">
            لا توجد نتائج مطابقة لبحثك.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredDiseases.map((d) => {
              const isRead = readDiseases.includes(d.id);
              const copyText = `آفة: ${d.name}\nالعلامات: ${d.signs}\nالسبب: ${d.cause}\nالعلاج: ${d.remedy}\nدعاء: ${d.dua}`;
              return (
                <article
                  key={d.id}
                  className={`rounded-2xl border p-5 transition-colors flex flex-col justify-between gap-4 ${
                    isRead
                      ? 'border-[#14532D]/35 bg-[#ECFDF3]/35 dark:border-[#4ADE80]/25 dark:bg-[#15241B]'
                      : 'border-[#E2DACB] bg-white dark:border-[#2C352F] dark:bg-[#181D1A]'
                  }`}
                >
                  <div className="space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                          آفة {toArabicNumerals(d.order)}
                        </p>
                        <h3 className="font-editorial text-xl md:text-2xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                          {d.name}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopy(d.id, copyText)}
                          aria-label="نسخ البطاقة"
                          className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg border border-[#E2DACB] dark:border-[#2C352F] text-[#78716C] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]"
                        >
                          {copiedId === d.id ? (
                            <Check className="w-3.5 h-3.5 text-[#14532D] dark:text-[#6EE7A0]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleDiseaseRead(d.id)}
                          className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap ${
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

                    <div className="space-y-2.5 text-sm leading-relaxed">
                      <div>
                        <h4 className="text-xs font-bold text-[#78716C] dark:text-[#A8A29E] mb-0.5">
                          علاماتها في القلب والسلوك
                        </h4>
                        <p className="text-[#292524] dark:text-[#D6D3D1]">{d.signs}</p>
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-[#78716C] dark:text-[#A8A29E] mb-0.5">
                          أسبابها الخفية
                        </h4>
                        <p className="text-[#57534E] dark:text-[#D6D3D1]">{d.cause}</p>
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-[#14532D] dark:text-[#6EE7A0] mb-0.5">
                          كيفية علاجها
                        </h4>
                        <p className="text-[#292524] dark:text-[#D6D3D1]">{d.remedy}</p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#EFEAE0] dark:border-[#262E29]">
                    <h4 className="text-[11px] font-bold text-[#9A7432] dark:text-[#C9A45C] mb-1">
                      دعاء للاستعاذة والعلاج
                    </h4>
                    <p className="font-editorial text-base md:text-lg leading-[1.9] text-[#14532D] dark:text-[#6EE7A0]">
                      {d.dua}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )
      )}

      {/* Heart Actions Tab */}
      {activeTab === 'actions' && (
        filteredActions.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E] rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A]">
            لا توجد نتائج مطابقة لبحثك.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredActions.map((a) => {
              const isRead = readActions.includes(a.id);
              const copyText = `عمل قلبي: ${a.name}\n${a.evidence}\nالمعنى: ${a.meaning}\nالثمرات: ${a.fruits}\nكيف تنميه: ${a.howToCultivate}`;
              return (
                <article
                  key={a.id}
                  className={`rounded-2xl border p-5 transition-colors flex flex-col justify-between gap-4 ${
                    isRead
                      ? 'border-[#14532D]/35 bg-[#ECFDF3]/35 dark:border-[#4ADE80]/25 dark:bg-[#15241B]'
                      : 'border-[#E2DACB] bg-white dark:border-[#2C352F] dark:bg-[#181D1A]'
                  }`}
                >
                  <div className="space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                          مقام {toArabicNumerals(a.order)}
                        </p>
                        <h3 className="font-editorial text-xl md:text-2xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                          {a.name}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopy(a.id, copyText)}
                          aria-label="نسخ البطاقة"
                          className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg border border-[#E2DACB] dark:border-[#2C352F] text-[#78716C] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]"
                        >
                          {copiedId === a.id ? (
                            <Check className="w-3.5 h-3.5 text-[#14532D] dark:text-[#6EE7A0]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleActionRead(a.id)}
                          className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap ${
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

                    <p className="font-quran text-xl md:text-[22px] leading-[2] text-[#14532D] dark:text-[#6EE7A0] py-2 border-y border-[#EFEAE0] dark:border-[#262E29]">
                      {a.evidence}
                    </p>

                    <div className="space-y-2.5 text-sm leading-relaxed">
                      <div>
                        <h4 className="text-xs font-bold text-[#9A7432] dark:text-[#C9A45C] mb-0.5">
                          المعنى والحقيقة
                        </h4>
                        <p className="text-[#292524] dark:text-[#D6D3D1]">{a.meaning}</p>
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-[#78716C] dark:text-[#A8A29E] mb-0.5">
                          ثمراته في الدنيا والآخرة
                        </h4>
                        <p className="text-[#57534E] dark:text-[#D6D3D1]">{a.fruits}</p>
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-[#14532D] dark:text-[#6EE7A0] mb-0.5">
                          كيف تنمّيه في قلبك؟
                        </h4>
                        <p className="text-[#292524] dark:text-[#D6D3D1]">{a.howToCultivate}</p>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}

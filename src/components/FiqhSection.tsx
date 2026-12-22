import { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { FIQH_CHAPTERS } from '../data/fiqh';
import { toArabicNumerals } from '../data/surahs';

interface FiqhSectionProps {
  completedIds: string[];
  onToggleComplete: (id: string) => void;
}

export function FiqhSection({ completedIds, onToggleComplete }: FiqhSectionProps) {
  const [activeChapterId, setActiveChapterId] = useState<string>(FIQH_CHAPTERS[0].id);
  const [search, setSearch] = useState('');

  const totalTopics = useMemo(
    () => FIQH_CHAPTERS.reduce((acc, ch) => acc + ch.topics.length, 0),
    []
  );

  const visibleChapters = useMemo(() => {
    const q = search.trim();
    if (!q) {
      return FIQH_CHAPTERS.filter((ch) => ch.id === activeChapterId);
    }
    return FIQH_CHAPTERS.map((ch) => ({
      ...ch,
      topics: ch.topics.filter(
        (t) =>
          t.title.includes(q) ||
          t.summary.includes(q) ||
          t.points.some((p) => p.label.includes(q) || p.detail.includes(q))
      ),
    })).filter((ch) => ch.topics.length > 0);
  }, [activeChapterId, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#E2DACB] dark:border-[#2C352F]">
        <div>
          <h2 className="font-editorial text-2xl md:text-3xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
            فقه العبادات (من هداية الراغب)
          </h2>
          <p className="text-xs md:text-sm text-[#78716C] dark:text-[#A8A29E] mt-1 tabular-nums">
            ملخص ميسّر لأحكام الطهارة والصلاة والزكاة والصيام والحج · قرأت{' '}
            {toArabicNumerals(completedIds.length)} من {toArabicNumerals(totalTopics)} مباحث
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#78716C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث (الوضوء، سجود السهو، الصوم...)"
            className="w-full h-10 pr-9 pl-3 text-sm rounded-xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-[#1C1917] dark:text-[#EFECE6] focus:outline-none focus:ring-2 focus:ring-[#14532D]"
          />
        </div>
      </div>

      {/* Chapter Switcher */}
      {!search.trim() && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {FIQH_CHAPTERS.map((ch) => {
            const active = ch.id === activeChapterId;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setActiveChapterId(ch.id)}
                className={`min-h-[40px] px-4 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#14532D] text-white border-[#14532D] dark:bg-[#2E7D52] dark:border-[#2E7D52]'
                    : 'bg-white dark:bg-[#181D1A] text-[#57534E] dark:text-[#A8A29E] border-[#E2DACB] dark:border-[#2C352F] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]'
                }`}
              >
                {ch.title}
              </button>
            );
          })}
        </div>
      )}

      {/* Topics */}
      {visibleChapters.length === 0 ? (
        <div className="py-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E] rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A]">
          لا توجد مسائل مطابقة لبحثك.
        </div>
      ) : (
        <div className="space-y-6">
          {visibleChapters.map((ch) => (
            <section key={ch.id} className="space-y-4">
              <div>
                <h3 className="font-editorial text-2xl font-bold text-[#14532D] dark:text-[#6EE7A0]">
                  {ch.title}
                </h3>
                <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5">{ch.subtitle}</p>
              </div>

              <div className="space-y-4">
                {ch.topics.map((topic) => {
                  const done = completedIds.includes(topic.id);
                  return (
                    <article
                      key={topic.id}
                      className={`rounded-2xl border p-5 md:p-6 transition-colors ${
                        done
                          ? 'border-[#14532D]/35 bg-[#ECFDF3]/40 dark:border-[#4ADE80]/25 dark:bg-[#15241B]'
                          : 'border-[#E2DACB] bg-white dark:border-[#2C352F] dark:bg-[#181D1A]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                        <div className="min-w-0">
                          <h4 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                            {topic.title}
                          </h4>
                          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
                            {topic.summary}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleComplete(topic.id)}
                          className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                            done
                              ? 'bg-[#14532D] text-white border-[#14532D] dark:bg-[#2E7D52] dark:border-[#2E7D52]'
                              : 'bg-[#F8F5EE] dark:bg-[#202722] text-[#1C1917] dark:text-[#EFECE6] border-[#E2DACB] dark:border-[#2C352F]'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{done ? 'تمت المذاكرة' : 'تعليم كمقروء'}</span>
                        </button>
                      </div>

                      <dl className="divide-y divide-[#EFEAE0] dark:divide-[#262E29]">
                        {topic.points.map((pt) => (
                          <div key={pt.label} className="py-3 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4">
                            <dt className="md:col-span-3 text-sm font-semibold text-[#14532D] dark:text-[#6EE7A0]">
                              {pt.label}
                            </dt>
                            <dd className="md:col-span-9 text-sm leading-relaxed text-[#292524] dark:text-[#D6D3D1]">
                              {pt.detail}
                            </dd>
                          </div>
                        ))}
                      </dl>

                      {topic.note && (
                        <p className="mt-4 pt-3 border-t border-[#EFEAE0] dark:border-[#262E29] text-xs text-[#7A5A22] dark:text-[#E5C989] leading-relaxed">
                          فائدة: {topic.note}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <p className="text-[11px] text-[#78716C] dark:text-[#A8A29E] leading-relaxed">
        المادة مستفادة ومختصرة من كتاب «هداية الراغب لشرح عمدة الطالب» للعلامة عثمان بن أحمد بن قائد النجدي رحمه الله، للتيسير والمراجعة اليومية.
      </p>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import {
  COMPANIONS_GUIDING_PRINCIPLES,
  PROPHETIC_COMPANIONS,
  PROPHETIC_DAILY_LIFE,
  PROPHETIC_WIVES,
  SEERAH_STAGES,
  WIVES_GUIDING_PRINCIPLES,
} from '../data/seerah';
import { toArabicNumerals } from '../data/surahs';
import type { SeerahStage } from '../types';

export type SeerahTab = 'timeline' | 'daily' | 'wives' | 'companions';
type EraFilter = 'all' | SeerahStage['era'];

const ERA_LABELS: Record<EraFilter, string> = {
  all: 'جميع المراحل',
  'pre-prophethood': 'قبل البعثة',
  makkan: 'العهد المكي',
  madinan: 'العهد المدني',
};

const ERA_TEXT: Record<SeerahStage['era'], string> = {
  'pre-prophethood': 'قبل البعثة',
  makkan: 'العهد المكي',
  madinan: 'العهد المدني',
};

interface SeerahSectionProps {
  completedIds: string[];
  onToggleComplete: (id: string) => void;
  initialTab?: SeerahTab;
}

export function SeerahSection({
  completedIds,
  onToggleComplete,
  initialTab = 'timeline',
}: SeerahSectionProps) {
  const [sectionTab, setSectionTab] = useState<SeerahTab>(initialTab);
  const [eraFilter, setEraFilter] = useState<EraFilter>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    setSectionTab(initialTab);
  }, [initialTab]);

  const totalItems =
    SEERAH_STAGES.length +
    PROPHETIC_DAILY_LIFE.length +
    PROPHETIC_WIVES.length +
    PROPHETIC_COMPANIONS.length;

  const query = search.trim();

  const filteredStages = useMemo(() => {
    return SEERAH_STAGES.filter((stage) => {
      if (eraFilter !== 'all' && stage.era !== eraFilter) return false;
      if (!query) return true;
      return (
        stage.title.includes(query) ||
        stage.period.includes(query) ||
        stage.summary.includes(query) ||
        stage.lesson.includes(query) ||
        stage.highlights.some((h) => h.label.includes(query) || h.detail.includes(query))
      );
    });
  }, [eraFilter, query]);

  const filteredDaily = useMemo(() => {
    if (!query) return PROPHETIC_DAILY_LIFE;
    return PROPHETIC_DAILY_LIFE.filter(
      (item) =>
        item.title.includes(query) ||
        item.subtitle.includes(query) ||
        item.narration.includes(query) ||
        item.takeaway.includes(query) ||
        item.points.some((p) => p.includes(query))
    );
  }, [query]);

  const filteredWives = useMemo(() => {
    if (!query) return PROPHETIC_WIVES;
    return PROPHETIC_WIVES.filter(
      (wife) =>
        wife.name.includes(query) ||
        wife.epithet.includes(query) ||
        wife.virtues.includes(query) ||
        wife.momentWithProphet.includes(query) ||
        wife.wisdom.includes(query)
    );
  }, [query]);

  const filteredPrinciples = useMemo(() => {
    if (!query) return WIVES_GUIDING_PRINCIPLES;
    return WIVES_GUIDING_PRINCIPLES.filter(
      (p) => p.title.includes(query) || p.detail.includes(query)
    );
  }, [query]);

  const filteredCompanions = useMemo(() => {
    if (!query) return PROPHETIC_COMPANIONS;
    return PROPHETIC_COMPANIONS.filter(
      (c) =>
        c.name.includes(query) ||
        c.title.includes(query) ||
        c.bondWithProphet.includes(query) ||
        c.memorableStory.includes(query) ||
        c.lesson.includes(query)
    );
  }, [query]);

  const filteredCompanionPrinciples = useMemo(() => {
    if (!query) return COMPANIONS_GUIDING_PRINCIPLES;
    return COMPANIONS_GUIDING_PRINCIPLES.filter(
      (p) => p.title.includes(query) || p.detail.includes(query)
    );
  }, [query]);

  const completedInView = completedIds.filter(
    (id) =>
      SEERAH_STAGES.some((s) => s.id === id) ||
      PROPHETIC_DAILY_LIFE.some((d) => d.id === id) ||
      PROPHETIC_WIVES.some((w) => w.id === id) ||
      PROPHETIC_COMPANIONS.some((c) => c.id === id)
  ).length;

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#E2DACB] dark:border-[#2C352F]">
        <div>
          <h2 className="font-editorial text-2xl md:text-3xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
            السيرة النبوية وحياته ﷺ
          </h2>
            <p className="text-xs md:text-sm text-[#78716C] dark:text-[#A8A29E] mt-1 tabular-nums">
            محطات السيرة · حياته اليومية · زوجاته · أصحابه · قرأت{' '}
            {toArabicNumerals(completedInView)} من {toArabicNumerals(totalItems)} موضوعاً
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#78716C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث (الهجرة، خديجة، أبو بكر، بلال...)"
            className="w-full h-10 pr-9 pl-3 text-sm rounded-xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-[#1C1917] dark:text-[#EFECE6] focus:outline-none focus:ring-2 focus:ring-[#14532D]"
          />
        </div>
      </div>

      {/* Section Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#EFEAE0] dark:bg-[#181D1A] border border-[#E2DACB] dark:border-[#2C352F] overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'timeline', label: 'محطات السيرة' },
              { id: 'daily', label: 'حياته اليومية ﷺ' },
              { id: 'wives', label: 'مع زوجاته رضي الله عنهن' },
              { id: 'companions', label: 'مع أصحابه رضي الله عنهم' },
            ] as Array<{ id: SeerahTab; label: string }>
          ).map((tab) => {
            const active = sectionTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSectionTab(tab.id)}
                className={`min-h-[38px] px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-[#202722] text-[#14532D] dark:text-[#6EE7A0] shadow-xs'
                    : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#EFECE6]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Era filter for Timeline only */}
        {sectionTab === 'timeline' && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(['all', 'pre-prophethood', 'makkan', 'madinan'] as EraFilter[]).map((era) => {
              const active = eraFilter === era;
              return (
                <button
                  key={era}
                  type="button"
                  onClick={() => setEraFilter(era)}
                  className={`min-h-[36px] px-3 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#14532D] text-white border-[#14532D] dark:bg-[#2E7D52] dark:border-[#2E7D52]'
                      : 'bg-white dark:bg-[#181D1A] text-[#57534E] dark:text-[#A8A29E] border-[#E2DACB] dark:border-[#2C352F] hover:bg-[#EFEAE0] dark:hover:bg-[#202722]'
                  }`}
                >
                  {ERA_LABELS[era]}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 1. Chronological Seerah Timeline */}
      {sectionTab === 'timeline' && (
        filteredStages.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E] rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A]">
            لا توجد محطات مطابقة لبحثك.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredStages.map((stage) => {
              const done = completedIds.includes(stage.id);
              return (
                <article
                  key={stage.id}
                  className={`rounded-2xl border p-5 md:p-6 transition-colors ${
                    done
                      ? 'border-[#14532D]/35 bg-[#ECFDF3]/40 dark:border-[#4ADE80]/25 dark:bg-[#15241B]'
                      : 'border-[#E2DACB] bg-white dark:border-[#2C352F] dark:bg-[#181D1A]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                    <div className="min-w-0 max-w-2xl">
                      <p className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums mb-1">
                        {ERA_TEXT[stage.era]} · {stage.period}
                      </p>
                      <h3 className="font-editorial text-xl md:text-2xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                        {toArabicNumerals(stage.order)}. {stage.title}
                      </h3>
                      <p className="text-sm leading-[1.85] text-[#57534E] dark:text-[#D6D3D1] mt-2">
                        {stage.summary}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleComplete(stage.id)}
                      className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        done
                          ? 'bg-[#14532D] text-white border-[#14532D] dark:bg-[#2E7D52] dark:border-[#2E7D52]'
                          : 'bg-[#F8F5EE] dark:bg-[#202722] text-[#1C1917] dark:text-[#EFECE6] border-[#E2DACB] dark:border-[#2C352F] hover:bg-[#EFEAE0] dark:hover:bg-[#28312B]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{done ? 'تمت القراءة' : 'تعليم كمقروء'}</span>
                    </button>
                  </div>

                  <dl className="divide-y divide-[#EFEAE0] dark:divide-[#262E29] mt-4">
                    {stage.highlights.map((item) => (
                      <div
                        key={item.label}
                        className="py-3 grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-4"
                      >
                        <dt className="md:col-span-3 text-sm font-semibold text-[#14532D] dark:text-[#6EE7A0]">
                          {item.label}
                        </dt>
                        <dd className="md:col-span-9 text-sm leading-relaxed text-[#292524] dark:text-[#D6D3D1]">
                          {item.detail}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <p className="mt-4 pt-3 border-t border-[#EFEAE0] dark:border-[#262E29] text-xs md:text-sm text-[#7A5A22] dark:text-[#E5C989] leading-relaxed">
                    من دروس السيرة: {stage.lesson}
                  </p>
                </article>
              );
            })}
          </div>
        )
      )}

      {/* 2. His Daily Life, Character & Home */}
      {sectionTab === 'daily' && (
        filteredDaily.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E] rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A]">
            لا توجد موضوعات مطابقة لبحثك.
          </div>
        ) : (
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-[#FFFDF8] dark:bg-[#181D1A] p-5 md:p-7">
              <p className="text-xs text-[#9A7432] dark:text-[#C9A45C] mb-1">
                قدوة عملية لكل يوم
              </p>
              <h3 className="font-editorial text-2xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                ﴿وَإِنَّكَ لَعَلَىٰ خُلُقٍ عَظِيمٍ﴾
              </h3>
              <p className="text-sm leading-[1.9] text-[#57534E] dark:text-[#D6D3D1] mt-2 max-w-2xl">
                لم تكن عظمة النبي ﷺ في الخطب والمناسبات فحسب، بل كانت في تفاصيل يومه الهادئة: بسمته في البيت، رقته مع الطفل، إنصافه للسائل، ووفاؤه لمن أحب.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredDaily.map((aspect) => {
                const done = completedIds.includes(aspect.id);
                return (
                  <article
                    key={aspect.id}
                    className={`rounded-2xl border p-5 md:p-6 flex flex-col justify-between transition-colors ${
                      done
                        ? 'border-[#14532D]/35 bg-[#ECFDF3]/40 dark:border-[#4ADE80]/25 dark:bg-[#15241B]'
                        : 'border-[#E2DACB] bg-white dark:border-[#2C352F] dark:bg-[#181D1A]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="min-w-0">
                          <h3 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                            {aspect.title}
                          </h3>
                          <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5">
                            {aspect.subtitle}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleComplete(aspect.id)}
                          aria-label={done ? 'تمت القراءة' : 'تعليم كمقروء'}
                          className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                            done
                              ? 'bg-[#14532D] text-white border-[#14532D] dark:bg-[#2E7D52] dark:border-[#2E7D52]'
                              : 'bg-[#F8F5EE] dark:bg-[#202722] text-[#1C1917] dark:text-[#EFECE6] border-[#E2DACB] dark:border-[#2C352F]'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{done ? 'مقروء' : 'تعليم'}</span>
                        </button>
                      </div>

                      <blockquote className="my-4 py-3.5 border-y border-[#EFEAE0] dark:border-[#262E29] font-editorial text-base md:text-lg leading-[1.9] text-[#1C1917] dark:text-[#F1EFEA]">
                        {aspect.narration}
                      </blockquote>

                      <ul className="space-y-2 text-sm leading-relaxed text-[#292524] dark:text-[#D6D3D1]">
                        {aspect.points.map((pt) => (
                          <li key={pt} className="flex items-start gap-2.5">
                            <span
                              aria-hidden="true"
                              className="text-[#9A7432] dark:text-[#C9A45C] mt-0.5 shrink-0"
                            >
                              ·
                            </span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <p className="mt-5 pt-3 border-t border-[#EFEAE0] dark:border-[#262E29] text-xs md:text-sm text-[#7A5A22] dark:text-[#E5C989] leading-relaxed">
                      وصية عملية: {aspect.takeaway}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        )
      )}

      {/* 3. Life with His Wives — Mothers of the Believers */}
      {sectionTab === 'wives' && (
        <div className="space-y-6">
          {/* Editorial Intro & 6 Guiding Principles */}
          <section className="rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-[#FFFDF8] dark:bg-[#181D1A] p-5 md:p-7">
            <p className="text-xs text-[#9A7432] dark:text-[#C9A45C] mb-1">
              «خَيرُكُم خيرُكُم لأَهلِهِ، وأَنا خيرُكُم لأَهلي»
            </p>
            <h3 className="font-editorial text-2xl md:text-3xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
              هديه ﷺ في المودة والرحمة مع زوجاته
            </h3>
            <p className="text-sm leading-[1.9] text-[#57534E] dark:text-[#D6D3D1] mt-2 max-w-3xl">
              كان بيت النبوة أرقّ البيوت وأكثرها مودةً ودفئاً؛ جمع بين الهيبة والرحمة، وبين القوامة والخدمة، وبين الوقار والمداعبة الصادقة التي تُدخل السرور على قلوب أمهات المؤمنين.
            </p>

            {filteredPrinciples.length > 0 && (
              <div className="mt-6 pt-5 border-t border-[#EFEAE0] dark:border-[#262E29] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
                {filteredPrinciples.map((principle) => (
                  <div key={principle.title}>
                    <h4 className="font-editorial text-lg font-bold text-[#14532D] dark:text-[#6EE7A0]">
                      {principle.title}
                    </h4>
                    <p className="text-xs md:text-sm leading-relaxed text-[#57534E] dark:text-[#D6D3D1] mt-1">
                      {principle.detail}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* All 11 Mothers of the Believers */}
          <div className="space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-editorial text-2xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                أمهات المؤمنين رضي الله عنهن
              </h3>
              <span className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                {toArabicNumerals(filteredWives.length)} زوجات طاهرات
              </span>
            </div>

            {filteredWives.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E] rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A]">
                لم يُعثر على اسم أو موقف مطابق لبحثك.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredWives.map((wife) => {
                  const done = completedIds.includes(wife.id);
                  return (
                    <article
                      key={wife.id}
                      className={`rounded-2xl border p-5 md:p-6 transition-colors ${
                        done
                          ? 'border-[#14532D]/35 bg-[#ECFDF3]/40 dark:border-[#4ADE80]/25 dark:bg-[#15241B]'
                          : 'border-[#E2DACB] bg-white dark:border-[#2C352F] dark:bg-[#181D1A]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                        <div className="min-w-0">
                          <p className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums mb-1">
                            {toArabicNumerals(wife.order)}. {wife.epithet} · {wife.marriageYear}
                          </p>
                          <h4 className="font-editorial text-xl md:text-2xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                            {wife.name} رضي الله عنها
                          </h4>
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleComplete(wife.id)}
                          className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                            done
                              ? 'bg-[#14532D] text-white border-[#14532D] dark:bg-[#2E7D52] dark:border-[#2E7D52]'
                              : 'bg-[#F8F5EE] dark:bg-[#202722] text-[#1C1917] dark:text-[#EFECE6] border-[#E2DACB] dark:border-[#2C352F] hover:bg-[#EFEAE0] dark:hover:bg-[#28312B]'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{done ? 'تمت القراءة' : 'تعليم كمقروء'}</span>
                        </button>
                      </div>

                      <dl className="divide-y divide-[#EFEAE0] dark:divide-[#262E29]">
                        <div className="py-3 grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-4">
                          <dt className="md:col-span-3 text-sm font-semibold text-[#14532D] dark:text-[#6EE7A0]">
                            مكانتها ومناقبها
                          </dt>
                          <dd className="md:col-span-9 text-sm leading-[1.85] text-[#292524] dark:text-[#D6D3D1]">
                            {wife.virtues}
                          </dd>
                        </div>
                        <div className="py-3 grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-4">
                          <dt className="md:col-span-3 text-sm font-semibold text-[#14532D] dark:text-[#6EE7A0]">
                            موقف مع النبي ﷺ
                          </dt>
                          <dd className="md:col-span-9 text-sm leading-[1.85] text-[#292524] dark:text-[#D6D3D1]">
                            {wife.momentWithProphet}
                          </dd>
                        </div>
                      </dl>

                      <p className="mt-4 pt-3 border-t border-[#EFEAE0] dark:border-[#262E29] text-xs md:text-sm text-[#7A5A22] dark:text-[#E5C989] leading-relaxed">
                        من جمال السيرة: {wife.wisdom}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. Life with His Companions */}
      {sectionTab === 'companions' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-[#FFFDF8] dark:bg-[#181D1A] p-5 md:p-7">
            <p className="text-xs text-[#9A7432] dark:text-[#C9A45C] mb-1">
              مدرسة الأخوة والوفاء
            </p>
            <h3 className="font-editorial text-2xl md:text-3xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
              هديه ﷺ في صحبة أصحابه الكرام
            </h3>
            <p className="text-sm leading-[1.9] text-[#57534E] dark:text-[#D6D3D1] mt-2 max-w-3xl">
              كان ﷺ يبادل أصحابه محبةً صادقةً وتواضعاً وتقديراً، فلم يشعر أحدٌ منهم بالصغر أو التهميش، فصنع منهم جيلاً فريداً في الرحمة والشجاعة والتكافل.
            </p>

            {filteredCompanionPrinciples.length > 0 && (
              <div className="mt-6 pt-5 border-t border-[#EFEAE0] dark:border-[#262E29] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
                {filteredCompanionPrinciples.map((principle) => (
                  <div key={principle.title}>
                    <h4 className="font-editorial text-lg font-bold text-[#14532D] dark:text-[#6EE7A0]">
                      {principle.title}
                    </h4>
                    <p className="text-xs md:text-sm leading-relaxed text-[#57534E] dark:text-[#D6D3D1] mt-1">
                      {principle.detail}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-editorial text-2xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                مواقف من حياته ﷺ مع أصحابه وآل بيته
              </h3>
              <span className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                {toArabicNumerals(filteredCompanions.length)} شخصيةً جليلة
              </span>
            </div>

            {filteredCompanions.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#78716C] dark:text-[#A8A29E] rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A]">
                لم يُعثر على اسم أو موقف مطابق لبحثك.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredCompanions.map((comp) => {
                  const done = completedIds.includes(comp.id);
                  return (
                    <article
                      key={comp.id}
                      className={`rounded-2xl border p-5 md:p-6 transition-colors ${
                        done
                          ? 'border-[#14532D]/35 bg-[#ECFDF3]/40 dark:border-[#4ADE80]/25 dark:bg-[#15241B]'
                          : 'border-[#E2DACB] bg-white dark:border-[#2C352F] dark:bg-[#181D1A]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                        <div className="min-w-0">
                          <p className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums mb-1">
                            {toArabicNumerals(comp.order)}. {comp.title}
                          </p>
                          <h4 className="font-editorial text-xl md:text-2xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                            {comp.name}
                          </h4>
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleComplete(comp.id)}
                          className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                            done
                              ? 'bg-[#14532D] text-white border-[#14532D] dark:bg-[#2E7D52] dark:border-[#2E7D52]'
                              : 'bg-[#F8F5EE] dark:bg-[#202722] text-[#1C1917] dark:text-[#EFECE6] border-[#E2DACB] dark:border-[#2C352F] hover:bg-[#EFEAE0] dark:hover:bg-[#28312B]'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{done ? 'تمت القراءة' : 'تعليم كمقروء'}</span>
                        </button>
                      </div>

                      <dl className="divide-y divide-[#EFEAE0] dark:divide-[#262E29]">
                        <div className="py-3 grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-4">
                          <dt className="md:col-span-3 text-sm font-semibold text-[#14532D] dark:text-[#6EE7A0]">
                            مكانته وصلته بالنبي ﷺ
                          </dt>
                          <dd className="md:col-span-9 text-sm leading-[1.85] text-[#292524] dark:text-[#D6D3D1]">
                            {comp.bondWithProphet}
                          </dd>
                        </div>
                        <div className="py-3 grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-4">
                          <dt className="md:col-span-3 text-sm font-semibold text-[#14532D] dark:text-[#6EE7A0]">
                            موقف خالد مع النبي ﷺ
                          </dt>
                          <dd className="md:col-span-9 text-sm leading-[1.85] text-[#292524] dark:text-[#D6D3D1]">
                            {comp.memorableStory}
                          </dd>
                        </div>
                      </dl>

                      <p className="mt-4 pt-3 border-t border-[#EFEAE0] dark:border-[#262E29] text-xs md:text-sm text-[#7A5A22] dark:text-[#E5C989] leading-relaxed">
                        من دروس الصحبة: {comp.lesson}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      <p className="text-[11px] text-[#78716C] dark:text-[#A8A29E] leading-relaxed">
        المادة مستفادة ومختصرة من كتب السيرة المعتمدة والشمائل المحمدية وصحيح الأخبار، لتيسير القراءة اليومية والتأسي بأخلاق النبي ﷺ في حياته وبيته وصحبته.
      </p>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Search,
  Square,
  Volume2,
} from 'lucide-react';
import { PROPHETS_STORIES } from '../data/prophets';
import {
  PROPHETIC_COMPANIONS,
  PROPHETIC_DAILY_LIFE,
  PROPHETIC_WIVES,
  SEERAH_STAGES,
} from '../data/seerah';
import { toArabicNumerals } from '../data/surahs';
import {
  isSpeechSupported,
  speakStoryText,
  stopStorySpeech,
} from '../services/storySpeechService';
import { SeerahSection, type SeerahTab } from './SeerahSection';

type MainViewTab = 'seerah' | 'prophets';

interface ProphetsSeerahViewProps {
  completedIds: string[];
  onToggleComplete: (id: string) => void;
}

export function ProphetsSeerahView({
  completedIds,
  onToggleComplete,
}: ProphetsSeerahViewProps) {
  const [mainTab, setMainTab] = useState<MainViewTab>('prophets');
  const [seerahTab, setSeerahTab] = useState<SeerahTab>('timeline');
  const [selectedProphetId, setSelectedProphetId] = useState<string>(PROPHETS_STORIES[0].id);
  const [search, setSearch] = useState('');
  const [readingRate, setReadingRate] = useState<0.78 | 0.95>(0.78);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);

  const speechReady = useMemo(() => isSpeechSupported(), []);

  useEffect(() => {
    return () => {
      stopStorySpeech();
    };
  }, []);

  const stopReading = () => {
    stopStorySpeech();
    setSpeakingId(null);
  };

  const handleToggleSpeech = (storyId: string, fullText: string) => {
    setSpeechError(null);
    if (speakingId === storyId) {
      stopReading();
      return;
    }
    const ok = speakStoryText(fullText, {
      rate: readingRate,
      onStart: () => setSpeakingId(storyId),
      onEnd: () => setSpeakingId(null),
      onError: (msg) => {
        setSpeakingId(null);
        setSpeechError(msg);
      },
    });
    if (!ok) setSpeakingId(null);
  };

  const handleSwitchMainTab = (tab: MainViewTab) => {
    stopReading();
    setSpeechError(null);
    setMainTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProphet = (id: string) => {
    stopReading();
    setSpeechError(null);
    setSelectedProphetId(id);
  };

  const filteredProphets = useMemo(() => {
    const q = search.trim();
    if (!q) return PROPHETS_STORIES;
    return PROPHETS_STORIES.filter(
      (p) =>
        p.name.includes(q) ||
        p.title.includes(q) ||
        p.shortSummary.includes(q) ||
        p.kidsStory.some((line) => line.includes(q))
    );
  }, [search]);

  const activeProphet = useMemo(() => {
    return (
      PROPHETS_STORIES.find((p) => p.id === selectedProphetId) ?? PROPHETS_STORIES[0]
    );
  }, [selectedProphetId]);

  const activeIndex = PROPHETS_STORIES.findIndex((p) => p.id === activeProphet.id);
  const isProphetDone = completedIds.includes(`prophet-${activeProphet.id}`);

  const totalProphetsDone = useMemo(
    () =>
      PROPHETS_STORIES.filter((p) => completedIds.includes(`prophet-${p.id}`)).length,
    [completedIds]
  );

  const seerahTotal =
    SEERAH_STAGES.length +
    PROPHETIC_DAILY_LIFE.length +
    PROPHETIC_WIVES.length +
    PROPHETIC_COMPANIONS.length;
  const seerahDone = useMemo(() => {
    const ids = new Set([
      ...SEERAH_STAGES.map((s) => s.id),
      ...PROPHETIC_DAILY_LIFE.map((d) => d.id),
      ...PROPHETIC_WIVES.map((w) => w.id),
      ...PROPHETIC_COMPANIONS.map((c) => c.id),
    ]);
    return completedIds.filter((id) => ids.has(id)).length;
  }, [completedIds]);

  const openSeerahTab = (tab: SeerahTab) => {
    setSeerahTab(tab);
    handleSwitchMainTab('seerah');
  };

  const buildNarrationText = () => {
    return [
      `قصة نبي الله ${activeProphet.name}. ${activeProphet.title}.`,
      ...activeProphet.kidsStory,
      `وما نتعلمه من القصة: ${activeProphet.moral}`,
    ].join(' ');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-6 pb-24 md:pb-10 space-y-6">
      {/* Standalone Editorial Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E2DACB] dark:border-[#2C352F]">
        <div>
          <h1 className="font-editorial text-3xl md:text-4xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
            السيرة النبوية وقصص الأنبياء
          </h1>
          <p className="text-xs md:text-sm text-[#78716C] dark:text-[#A8A29E] mt-1 tabular-nums">
            مناسبة لجميع الأعمار مع قراءة صوتية هادئة للأطفال · قصص الأنبياء:{' '}
            {toArabicNumerals(totalProphetsDone)}/{toArabicNumerals(PROPHETS_STORIES.length)} ·
            السيرة: {toArabicNumerals(seerahDone)}/{toArabicNumerals(seerahTotal)}
          </p>
        </div>

        {/* Clean 2-tab switcher: Stories (starting with Muhammad ﷺ) vs Detailed Seerah */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#EFEAE0] dark:bg-[#181D1A] border border-[#E2DACB] dark:border-[#2C352F]">
          <button
            type="button"
            onClick={() => handleSwitchMainTab('prophets')}
            className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              mainTab === 'prophets'
                ? 'bg-white dark:bg-[#202722] text-[#14532D] dark:text-[#6EE7A0] shadow-xs'
                : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#EFECE6]'
            }`}
          >
            قصص الأنبياء (٢٥ نبياً)
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMainTab('seerah')}
            className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              mainTab === 'seerah'
                ? 'bg-white dark:bg-[#202722] text-[#14532D] dark:text-[#6EE7A0] shadow-xs'
                : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#EFECE6]'
            }`}
          >
            السيرة النبوية بالتفصيل
          </button>
        </div>
      </header>

      {mainTab === 'seerah' ? (
        <SeerahSection
          completedIds={completedIds}
          onToggleComplete={onToggleComplete}
          initialTab={seerahTab}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Prophets Directory (starting with Muhammad ﷺ first) */}
          <aside className="lg:col-span-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#78716C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث عن نبي (محمد، موسى، يوسف...)"
                className="w-full h-10 pr-9 pl-3 text-sm rounded-xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-[#1C1917] dark:text-[#EFECE6] focus:outline-none focus:ring-2 focus:ring-[#14532D]"
              />
            </div>

            <p className="text-[11px] text-[#78716C] dark:text-[#A8A29E] px-1">
              مرتبة ترتيباً زمنياً من آدم عليه السلام إلى محمد ﷺ
            </p>
            <div className="rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] divide-y divide-[#EFEAE0] dark:divide-[#262E29] max-h-[68vh] overflow-y-auto reading-scroll">
              {filteredProphets.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#78716C] dark:text-[#A8A29E]">
                  لم يُعثر على نبي مطابق لبحثك.
                </div>
              ) : (
                filteredProphets.map((prophet) => {
                  const selected = prophet.id === activeProphet.id;
                  const done = completedIds.includes(`prophet-${prophet.id}`);
                  return (
                    <button
                      key={prophet.id}
                      type="button"
                      onClick={() => handleSelectProphet(prophet.id)}
                      className={`w-full px-4 py-3 text-right flex items-center justify-between gap-3 transition-colors ${
                        selected
                          ? 'bg-[#14532D]/8 dark:bg-[#4ADE80]/10'
                          : 'hover:bg-[#F8F5EE] dark:hover:bg-[#202722]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#1C1917] dark:text-[#EFECE6] truncate tabular-nums">
                          {toArabicNumerals(prophet.order)}. {prophet.name}
                        </div>
                        <div className="text-[11px] text-[#78716C] dark:text-[#A8A29E] truncate mt-0.5">
                          {prophet.title}
                        </div>
                      </div>
                      {done && (
                        <Check
                          className="w-4 h-4 text-[#14532D] dark:text-[#6EE7A0] shrink-0"
                          strokeWidth={2.5}
                        />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Active Story Reader with Kids Read-Aloud Narration */}
          <article className="lg:col-span-8 rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-[#FFFDF8] dark:bg-[#181D1A] p-5 md:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#EFEAE0] dark:border-[#262E29]">
              <div className="min-w-0">
                <p className="text-xs text-[#9A7432] dark:text-[#C9A45C] tabular-nums mb-1">
                  القصة {toArabicNumerals(activeProphet.order)} من{' '}
                  {toArabicNumerals(PROPHETS_STORIES.length)} · {activeProphet.period}
                </p>
                <h2 className="font-editorial text-3xl md:text-4xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                  {activeProphet.name}
                </h2>
                <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
                  {activeProphet.title}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onToggleComplete(`prophet-${activeProphet.id}`)}
                className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  isProphetDone
                    ? 'bg-[#14532D] text-white border-[#14532D] dark:bg-[#2E7D52] dark:border-[#2E7D52]'
                    : 'bg-[#F8F5EE] dark:bg-[#202722] text-[#1C1917] dark:text-[#EFECE6] border-[#E2DACB] dark:border-[#2C352F] hover:bg-[#EFEAE0]'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded border inline-flex items-center justify-center ${
                    isProphetDone
                      ? 'bg-white text-[#14532D] border-white'
                      : 'border-[#78716C]'
                  }`}
                >
                  {isProphetDone && <Check className="w-3 h-3" strokeWidth={3} />}
                </span>
                <span>{isProphetDone ? 'قرأنا هذه القصة' : 'تعليم كمقروء'}</span>
              </button>
            </div>

            {/* Read-Aloud Controls for Children & Families */}
            <div className="rounded-xl bg-[#F4EFE3] dark:bg-[#111412] border border-[#E2DACB] dark:border-[#2C352F] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                {speakingId === activeProphet.id ? (
                  <button
                    type="button"
                    onClick={stopReading}
                    className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>إيقاف القراءة</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleToggleSpeech(activeProphet.id, buildNarrationText())}
                    disabled={!speechReady}
                    className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl bg-[#14532D] hover:bg-[#0F3F22] dark:bg-[#2E7D52] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>استمع للقصة بصوت هادئ للأطفال</span>
                  </button>
                )}

                <div className="flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#181D1A] border border-[#E2DACB] dark:border-[#2C352F]">
                  <button
                    type="button"
                    onClick={() => setReadingRate(0.78)}
                    className={`min-h-[30px] px-2.5 rounded text-[11px] font-medium whitespace-nowrap transition-colors ${
                      readingRate === 0.78
                        ? 'bg-[#14532D]/12 text-[#14532D] dark:text-[#6EE7A0] font-semibold'
                        : 'text-[#78716C] dark:text-[#A8A29E]'
                    }`}
                  >
                    هادئ للأطفال
                  </button>
                  <button
                    type="button"
                    onClick={() => setReadingRate(0.95)}
                    className={`min-h-[30px] px-2.5 rounded text-[11px] font-medium whitespace-nowrap transition-colors ${
                      readingRate === 0.95
                        ? 'bg-[#14532D]/12 text-[#14532D] dark:text-[#6EE7A0] font-semibold'
                        : 'text-[#78716C] dark:text-[#A8A29E]'
                    }`}
                  >
                    سرعة عادية
                  </button>
                </div>
              </div>

              {activeProphet.isFeatured && (
                <div className="w-full pt-3 mt-1 border-t border-[#E2DACB] dark:border-[#2C352F] flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#14532D] dark:text-[#6EE7A0] ml-1">
                    افتح السيرة النبوية الكاملة:
                  </span>
                  {(
                    [
                      { id: 'timeline', label: 'محطات السيرة' },
                      { id: 'daily', label: 'حياته اليومية ﷺ' },
                      { id: 'wives', label: 'مع زوجاته' },
                      { id: 'companions', label: 'مع أصحابه' },
                    ] as Array<{ id: SeerahTab; label: string }>
                  ).map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => openSeerahTab(btn.id)}
                      className="min-h-[34px] px-3 rounded-lg border border-[#14532D]/35 dark:border-[#6EE7A0]/35 bg-white dark:bg-[#181D1A] text-xs font-medium text-[#14532D] dark:text-[#6EE7A0] hover:bg-[#14532D]/10 transition-colors whitespace-nowrap"
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {speechError && (
              <p className="text-xs text-red-700 dark:text-red-300">{speechError}</p>
            )}

            {/* Story Body */}
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                {activeProphet.shortSummary}
              </p>

              <div className="space-y-4 pt-2">
                {activeProphet.kidsStory.map((paragraph, i) => (
                  <p
                    key={i}
                    className="font-editorial text-xl md:text-2xl leading-[2] text-[#1C1917] dark:text-[#F1EFEA]"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>

            {/* Key Lessons */}
            <div className="pt-5 border-t border-[#EFEAE0] dark:border-[#262E29] space-y-2.5">
              <h3 className="text-sm font-bold text-[#14532D] dark:text-[#6EE7A0]">
                ماذا نتعلم من القصة؟
              </h3>
              <ul className="space-y-2 text-sm leading-relaxed text-[#292524] dark:text-[#D6D3D1]">
                {activeProphet.keyLessons.map((lesson) => (
                  <li key={lesson} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="text-[#9A7432] dark:text-[#C9A45C] mt-0.5 shrink-0"
                    >
                      ·
                    </span>
                    <span>{lesson}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Warm Moral Takeaway */}
            <p className="pt-4 border-t border-[#EFEAE0] dark:border-[#262E29] font-editorial text-lg text-[#7A5A22] dark:text-[#E5C989] leading-relaxed">
              العبرة الجميلة: {activeProphet.moral}
            </p>

            {/* Prev / Next Navigation */}
            <div className="pt-4 border-t border-[#EFEAE0] dark:border-[#262E29] flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={activeIndex <= 0}
                onClick={() =>
                  handleSelectProphet(PROPHETS_STORIES[Math.max(0, activeIndex - 1)].id)
                }
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#111412] text-xs font-medium text-[#1C1917] dark:text-[#EFECE6] disabled:opacity-40 whitespace-nowrap"
              >
                <ChevronRight className="w-4 h-4" />
                <span>القصة السابقة</span>
              </button>

              <button
                type="button"
                disabled={activeIndex >= PROPHETS_STORIES.length - 1}
                onClick={() =>
                  handleSelectProphet(
                    PROPHETS_STORIES[
                      Math.min(PROPHETS_STORIES.length - 1, activeIndex + 1)
                    ].id
                  )
                }
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#14532D] hover:bg-[#0F3F22] dark:bg-[#2E7D52] text-white text-xs font-medium disabled:opacity-40 whitespace-nowrap"
              >
                <span>القصة التالية</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </article>
        </div>
      )}
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  BookOpenCheck,
  ChevronLeft,
  ClipboardCheck,
  HeartHandshake,
  LayoutGrid,
  Scale,
  ScrollText,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { ASMA_AL_HUSNA } from '../data/asmaAlHusna';
import { FIQH_CHAPTERS } from '../data/fiqh';
import { HEART_ACTIONS, HEART_DISEASES } from '../data/hearts';
import { MUHLIKAT_BOOKS } from '../data/muhlikat';
import { QUIZ_QUESTIONS } from '../data/quizzes';
import { RIYAD_HADITHS } from '../data/riyad';
import { SAHIH_HADITHS } from '../data/sahihHadiths';
import { toArabicNumerals } from '../data/surahs';
import { TAJWEED_LESSONS } from '../data/tajweed';
import type { LearningSectionId } from '../types';
import { AsmaAlHusnaSection } from './AsmaAlHusnaSection';
import { FiqhSection } from './FiqhSection';
import { HeartsSection } from './HeartsSection';
import { MuhlikatSection } from './MuhlikatSection';
import { NawawiView } from './NawawiView';
import { QuizSection } from './QuizSection';
import { RiyadSection } from './RiyadSection';
import { SahihHadithSection } from './SahihHadithSection';
import { TajweedSection } from './TajweedSection';

interface LearningViewProps {
  completedTajweed: number[];
  onToggleTajweed: (id: number) => void;
  completedFiqh: string[];
  onToggleFiqh: (id: string) => void;
  readHadiths: number[];
  onToggleReadHadith: (num: number) => void;
  savedHadiths: number[];
  onToggleSavedHadith: (num: number) => void;
}

const SECTION_TABS: Array<{ id: LearningSectionId; label: string }> = [
  { id: 'hub', label: 'دليل التعلم' },
  { id: 'tajweed', label: 'علم التجويد' },
  { id: 'fiqh', label: 'فقه العبادات' },
  { id: 'sahih', label: 'الأحاديث الصحيحة' },
  { id: 'nawawi', label: 'الأربعون النووية' },
  { id: 'riyad', label: 'رياض الصالحين' },
  { id: 'asma', label: 'الأسماء الحسنى' },
  { id: 'muhlikat', label: 'ربع المهلكات' },
  { id: 'hearts', label: 'آفات وأعمال القلوب' },
  { id: 'quiz', label: 'أسئلة واختبارات' },
];

export function LearningView({
  completedTajweed,
  onToggleTajweed,
  completedFiqh,
  onToggleFiqh,
  readHadiths,
  onToggleReadHadith,
  savedHadiths,
  onToggleSavedHadith,
}: LearningViewProps) {
  const [activeSection, setActiveSection] = useState<LearningSectionId>('hub');

  const fiqhTotal = useMemo(
    () => FIQH_CHAPTERS.reduce((acc, ch) => acc + ch.topics.length, 0),
    []
  );

  const totalLessons = TAJWEED_LESSONS.length + fiqhTotal + 42;
  const totalDone = completedTajweed.length + completedFiqh.length + readHadiths.length;

  const tracks: Array<{
    id: Exclude<LearningSectionId, 'hub'>;
    title: string;
    subtitle: string;
    description: string;
    progressText: string;
    progressPct?: number;
    icon: typeof BookOpenCheck;
  }> = [
    {
      id: 'tajweed',
      title: 'علم التجويد',
      subtitle: `${toArabicNumerals(TAJWEED_LESSONS.length)} دروس · من الصفر`,
      description: 'شرح مبسط لقواعد التلاوة مع أمثلة قرآنية واضحة وتدريب سريع بعد كل درس.',
      progressText: `أتممت ${toArabicNumerals(completedTajweed.length)} من ${toArabicNumerals(TAJWEED_LESSONS.length)} دروس`,
      progressPct: Math.round((completedTajweed.length / TAJWEED_LESSONS.length) * 100),
      icon: BookOpenCheck,
    },
    {
      id: 'fiqh',
      title: 'فقه العبادات',
      subtitle: `${toArabicNumerals(FIQH_CHAPTERS.length)} كتب · ${toArabicNumerals(fiqhTotal)} مبحثاً من هداية الراغب`,
      description: 'أحكام الطهارة والصلاة والزكاة والصيام والحج، مع أسرار الصلاة لابن القيم وفلسفة الصوم.',
      progressText: `قرأت ${toArabicNumerals(completedFiqh.length)} من ${toArabicNumerals(fiqhTotal)} مبحثاً`,
      progressPct: Math.round((completedFiqh.length / Math.max(1, fiqhTotal)) * 100),
      icon: Scale,
    },
    {
      id: 'sahih',
      title: 'الأحاديث الصحيحة',
      subtitle: `${toArabicNumerals(SAHIH_HADITHS.length)} حديثاً · البخاري ومسلم`,
      description: 'مختارات صحيحة من الصحيحين مع الراوي والمصدر والشرح الميسّر والفوائد العملية.',
      progressText: 'تصفّح حسب الباب أو احفظ ما يعجبك',
      icon: BookMarked,
    },
    {
      id: 'nawawi',
      title: 'الأربعون النووية',
      subtitle: `${toArabicNumerals(42)} حديثاً · بالشرح والفوائد`,
      description: 'متن الأحاديث الجامعة للإمام النووي رحمه الله مع شرح ميسّر وفوائد عملية.',
      progressText: `قرأت ${toArabicNumerals(readHadiths.length)} من ${toArabicNumerals(42)} حديثاً`,
      progressPct: Math.round((readHadiths.length / 42) * 100),
      icon: ScrollText,
    },
    {
      id: 'riyad',
      title: 'رياض الصالحين',
      subtitle: `${toArabicNumerals(RIYAD_HADITHS.length)} مختارة · للإمام النووي`,
      description: 'أبواب الإخلاص والتوبة والصبر والرفق والذكر والدعاء مع شرح ميسّر ودروس عملية.',
      progressText: 'ابحث حسب الباب واحفظ ما يعينك',
      icon: BookOpen,
    },
    {
      id: 'asma',
      title: 'الأسماء الحسنى',
      subtitle: `${toArabicNumerals(ASMA_AL_HUSNA.length)} اسماً · الشرح والدعاء بها`,
      description: 'موسوعة الأسماء الحسنى كاملةً مع فضل الدعاء بها وكيفية التوسل بكل اسم وشرحه.',
      progressText: 'تصفّح حسب المعنى أو احفظ للورد اليومي',
      icon: Sparkles,
    },
    {
      id: 'muhlikat',
      title: 'ربع المهلكات',
      subtitle: `${toArabicNumerals(MUHLIKAT_BOOKS.length)} كتب · مختصر منهاج القاصدين`,
      description: 'تلخيص ميسّر لكتب ابن قدامة في آفات النفس واللسان والغضب والحسد والدنيا والكبر والغرور.',
      progressText: 'تعرّف على الداء وطريق علاجه ومجاهدته',
      icon: ShieldAlert,
    },
    {
      id: 'hearts',
      title: 'آفات القلوب وأعمالها',
      subtitle: `${toArabicNumerals(HEART_DISEASES.length)} آفات · ${toArabicNumerals(HEART_ACTIONS.length)} أعمال قلبية`,
      description: 'علامات أمراض القلوب وأسبابها وعلاجها ودعاؤها، ومقامات الإخلاص والتوكل والرضا والمراقبة.',
      progressText: 'دليل عملي لصفاء القلب وإصلاح الباطن',
      icon: HeartHandshake,
    },
    {
      id: 'quiz',
      title: 'أسئلة واختبارات',
      subtitle: `${toArabicNumerals(QUIZ_QUESTIONS.length)} سؤالاً · تصحيح فوري`,
      description: 'اختبر معلوماتك في علم التجويد وفقه العبادات والقرآن الكريم مع شرح الإجابة الصحيحة.',
      progressText: 'اختر ٥ أو ١٠ أو ٢٠ سؤالاً وابدأ الآن',
      icon: ClipboardCheck,
    },
  ];

  const handleSelectSection = (id: LearningSectionId) => {
    setActiveSection(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-6 pb-24 md:pb-10 space-y-6">
      {activeSection !== 'hub' && (
        <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#EFEAE0] dark:bg-[#181D1A] border border-[#E2DACB] dark:border-[#2C352F] overflow-x-auto no-scrollbar">
          {SECTION_TABS.map((tab) => {
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectSection(tab.id)}
                className={`min-h-[40px] px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-white dark:bg-[#202722] text-[#14532D] dark:text-[#6EE7A0] shadow-xs'
                    : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#EFECE6]'
                }`}
              >
                {tab.id === 'hub' && <LayoutGrid className="w-3.5 h-3.5" />}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {activeSection === 'hub' && (
        <div className="space-y-6">
          <header className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E2DACB] dark:border-[#2C352F]">
            <div>
              <h1 className="font-editorial text-3xl md:text-4xl font-bold text-[#1C1917] dark:text-[#EFECE6]">
                قسم التعلم والمعرفة
              </h1>
              <p className="text-xs md:text-sm text-[#78716C] dark:text-[#A8A29E] mt-1.5 tabular-nums">
                مسارك المنظّم للتجويد والفقه والحديث والتزكية والأسماء الحسنى · أتممت{' '}
                <strong className="text-[#14532D] dark:text-[#6EE7A0]">
                  {toArabicNumerals(totalDone)}
                </strong>{' '}
                من {toArabicNumerals(totalLessons)} درساً أساسياً
              </p>
            </div>
            <div className="w-44 sm:w-52 h-2 rounded-full bg-[#EFEAE0] dark:bg-[#202722] overflow-hidden">
              <div
                className="h-full bg-[#14532D] dark:bg-[#4ADE80] transition-all duration-300"
                style={{
                  width: `${Math.round((totalDone / Math.max(1, totalLessons)) * 100)}%`,
                }}
              />
            </div>
          </header>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tracks.map((track) => {
              const Icon = track.icon;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => handleSelectSection(track.id)}
                  className="group text-right rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-[#FFFDF8] dark:bg-[#181D1A] hover:border-[#14532D]/50 dark:hover:border-[#6EE7A0]/45 p-5 md:p-6 transition-colors flex flex-col justify-between min-h-[192px]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <span className="w-10 h-10 rounded-xl bg-[#F4EFE3] dark:bg-[#202722] text-[#14532D] dark:text-[#6EE7A0] inline-flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" strokeWidth={1.8} />
                      </span>
                      <ChevronLeft className="w-4 h-4 text-[#78716C] group-hover:text-[#14532D] dark:group-hover:text-[#6EE7A0] transition-transform group-hover:-translate-x-0.5 shrink-0 mt-1" />
                    </div>

                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                      {track.subtitle}
                    </p>
                    <h2 className="font-editorial text-2xl font-bold text-[#1C1917] dark:text-[#EFECE6] group-hover:text-[#14532D] dark:group-hover:text-[#6EE7A0] transition-colors mt-0.5">
                      {track.title}
                    </h2>
                    <p className="text-xs md:text-sm leading-relaxed text-[#57534E] dark:text-[#D6D3D1] mt-2">
                      {track.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-[#EFEAE0] dark:border-[#262E29] space-y-2">
                    <span className="block text-xs font-medium text-[#14532D] dark:text-[#6EE7A0] tabular-nums">
                      {track.progressText}
                    </span>
                    {typeof track.progressPct === 'number' && (
                      <div className="h-1.5 rounded-full bg-[#EFEAE0] dark:bg-[#202722] overflow-hidden">
                        <div
                          className="h-full bg-[#14532D] dark:bg-[#4ADE80] transition-all duration-200"
                          style={{ width: `${track.progressPct}%` }}
                        />
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {activeSection === 'tajweed' && (
        <TajweedSection
          completedIds={completedTajweed}
          onToggleComplete={onToggleTajweed}
        />
      )}

      {activeSection === 'fiqh' && (
        <FiqhSection
          completedIds={completedFiqh}
          onToggleComplete={onToggleFiqh}
        />
      )}

      {activeSection === 'sahih' && <SahihHadithSection />}

      {activeSection === 'nawawi' && (
        <NawawiView
          embedded
          readHadiths={readHadiths}
          onToggleRead={onToggleReadHadith}
          savedHadiths={savedHadiths}
          onToggleSaved={onToggleSavedHadith}
        />
      )}

      {activeSection === 'riyad' && <RiyadSection />}

      {activeSection === 'asma' && <AsmaAlHusnaSection />}

      {activeSection === 'muhlikat' && <MuhlikatSection />}

      {activeSection === 'hearts' && <HeartsSection />}

      {activeSection === 'quiz' && <QuizSection />}
    </div>
  );
}

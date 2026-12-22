import {
  Bell,
  BookHeart,
  BookOpen,
  CheckSquare,
  GraduationCap,
  Moon,
  MoonStar,
  Sun,
} from 'lucide-react';
import type { AppTab, ThemeMode } from '../types';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; shortLabel: string; icon: typeof BookOpen }> = [
  { id: 'mushaf', label: 'المصحف', shortLabel: 'المصحف', icon: BookOpen },
  { id: 'adhkar', label: 'الأذكار', shortLabel: 'الأذكار', icon: MoonStar },
  { id: 'prophets', label: 'الأنبياء والسيرة', shortLabel: 'الأنبياء', icon: BookHeart },
  { id: 'learning', label: 'التعلم', shortLabel: 'التعلم', icon: GraduationCap },
  { id: 'adhan', label: 'الأذان', shortLabel: 'الأذان', icon: Bell },
  { id: 'wird', label: 'الورد', shortLabel: 'الورد', icon: CheckSquare },
];

export function TopBar({ activeTab, onSelectTab, theme, onToggleTheme }: TopBarProps) {
  return (
    <>
      {/* Desktop & Mobile Top Navigation — Strict 3-zone contract */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-[#F8F5EE]/92 dark:bg-[#111412]/92 backdrop-blur-md border-b border-[#E2DACB] dark:border-[#2C352F]">
        <div className="max-w-7xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('mushaf')}
            className="font-editorial text-2xl font-bold tracking-tight text-[#14532D] dark:text-[#6EE7A0] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] dark:focus-visible:ring-[#4ADE80] rounded"
          >
            لِنَسْعَى
          </button>

          {/* Zone 2: Clean 5 single-line text nav links (desktop) */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] rounded ${
                    isActive
                      ? 'text-[#14532D] dark:text-[#6EE7A0] font-semibold'
                      : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#EFECE6]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 inset-x-0 h-[2px] bg-[#14532D] dark:bg-[#6EE7A0] rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single utility control (theme switch) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center gap-2 px-3 rounded-lg border border-[#E2DACB] dark:border-[#2C352F] bg-white dark:bg-[#181D1A] text-[#1C1917] dark:text-[#EFECE6] hover:bg-[#EFEAE0] dark:hover:bg-[#202722] transition-colors text-xs font-medium whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-[#C9A45C]" />
                  <span className="hidden sm:inline">نهاري</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-[#14532D]" />
                  <span className="hidden sm:inline">ليلي</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation Bar (5 concise tabs, 60px high) */}
      <nav
        aria-label="التنقل السفلي"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-[60px] bg-[#F8F5EE]/95 dark:bg-[#111412]/95 backdrop-blur-md border-t border-[#E2DACB] dark:border-[#2C352F]"
      >
        <div className="grid grid-cols-6 h-full">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#14532D] ${
                  isActive
                    ? 'text-[#14532D] dark:text-[#6EE7A0] font-semibold'
                    : 'text-[#78716C] dark:text-[#A8A29E]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.2 : 1.75} />
                <span className="text-[10px] leading-tight whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}

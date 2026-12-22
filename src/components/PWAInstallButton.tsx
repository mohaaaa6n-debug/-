import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#14532D]/35 dark:border-[#6EE7A0]/35 bg-[#14532D]/8 dark:bg-[#4ADE80]/10 text-[#14532D] dark:text-[#6EE7A0] hover:bg-[#14532D]/15 dark:hover:bg-[#4ADE80]/18 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5" />
        <span>تثبيت التطبيق</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
          onClick={() => setShowGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="تثبيت تطبيق لِنَسْعَى على جهازك"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#E2DACB] dark:border-[#2C352F] bg-[#FFFDF8] dark:bg-[#181D1A] p-6 shadow-xl text-right space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-editorial text-2xl font-bold text-[#14532D] dark:text-[#6EE7A0]">
                  تثبيت «لِنَسْعَى» على جهازك
                </h3>
                <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-1 leading-relaxed">
                  مجاني بالكامل · خفيف وسريع · آمن بدون تحذيرات الملفات الخارجية، ويُفتح مباشرة من شاشتك الرئيسية.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="إغلاق"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg hover:bg-[#EFEAE0] dark:hover:bg-[#202722] text-[#57534E] dark:text-[#A8A29E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-3 text-sm text-[#292524] dark:text-[#D6D3D1] leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-md bg-[#EFEAE0] dark:bg-[#202722] text-[#14532D] dark:text-[#6EE7A0] font-bold text-xs inline-flex items-center justify-center shrink-0 mt-0.5">
                    ١
                  </span>
                  <span>
                    افتح رابط التطبيق في متصفح <strong>Safari</strong> مباشرة.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-md bg-[#EFEAE0] dark:bg-[#202722] text-[#14532D] dark:text-[#6EE7A0] font-bold text-xs inline-flex items-center justify-center shrink-0 mt-0.5">
                    ٢
                  </span>
                  <span className="inline-flex flex-wrap items-center gap-1">
                    اضغط على أيقونة المشاركة
                    <Share className="w-4 h-4 text-[#14532D] dark:text-[#6EE7A0] inline" />
                    أسفل الشاشة.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-md bg-[#EFEAE0] dark:bg-[#202722] text-[#14532D] dark:text-[#6EE7A0] font-bold text-xs inline-flex items-center justify-center shrink-0 mt-0.5">
                    ٣
                  </span>
                  <span>
                    اختر <strong>إضافة إلى الشاشة الرئيسية</strong> (Add to Home Screen) ثم اضغط <strong>إضافة</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <div className="space-y-4 text-sm text-[#292524] dark:text-[#D6D3D1] leading-relaxed">
                <div className="flex items-start gap-3">
                  <Smartphone className="w-5 h-5 text-[#14532D] dark:text-[#6EE7A0] shrink-0 mt-0.5" />
                  <p>
                    على <strong>أندرويد (Chrome)</strong>: افتح رابط التطبيق في متصفح Chrome مباشرة، ثم اضغط القائمة <strong>⋮</strong> أعلى الشاشة واختر <strong>تثبيت التطبيق</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.
                  </p>
                </div>
                <div className="flex items-start gap-3 pt-3 border-t border-[#EFEAE0] dark:border-[#262E29]">
                  <Download className="w-5 h-5 text-[#9A7432] dark:text-[#C9A45C] shrink-0 mt-0.5" />
                  <p>
                    على <strong>الكمبيوتر (Chrome / Edge)</strong>: اضغط أيقونة التثبيت الموجودة يمين شريط العنوان أعلى المتصفح لإضافة «لِنَسْعَى» كبرنامج على سطح المكتب.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[42px] rounded-xl bg-[#14532D] hover:bg-[#0F3F22] dark:bg-[#2E7D52] text-white text-sm font-medium transition-colors"
            >
              حسناً، فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
}

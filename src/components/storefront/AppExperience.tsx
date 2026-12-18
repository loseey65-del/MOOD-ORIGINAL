'use client';

import { useEffect, useState } from 'react';
import {
  Smartphone,
  Download,
  RefreshCw,
  Sparkles,
  X,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import type { SiteSettings } from '@/lib/types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface AppExperienceProps {
  settings: SiteSettings;
  modalOpen: boolean;
  onCloseModal: () => void;
}

const SEEN_BUILD_KEY = 'mood_app_seen_build_v1';

export function AppExperience({
  settings,
  modalOpen,
  onCloseModal,
}: AppExperienceProps) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showUpdateBanner, setShowUpdateBanner] = useState(false);
  const [installingPwa, setInstallingPwa] = useState(false);
  const [pwaInstalledMsg, setPwaInstalledMsg] = useState(false);

  useEffect(() => {
    // Register PWA Service Worker
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // ignore SW errors
      });
    }

    // Detect if running inside installed app / standalone PWA / Android WebView
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      Boolean((window.navigator as any).standalone) ||
      navigator.userAgent.includes('MOODAndroidApp');
    setIsStandalone(standalone);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    // Check if an admin-pushed update exists
    try {
      const latestBuild = Number(settings.appBuildNumber || 1);
      const savedBuildRaw = localStorage.getItem(SEEN_BUILD_KEY);
      const savedBuild = savedBuildRaw ? Number(savedBuildRaw) : 0;

      if (!savedBuildRaw) {
        localStorage.setItem(SEEN_BUILD_KEY, String(latestBuild));
        if (settings.appForceUpdateBanner) setShowUpdateBanner(true);
      } else if (latestBuild > savedBuild || settings.appForceUpdateBanner) {
        setShowUpdateBanner(true);
      }
    } catch {
      // ignore
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, [settings.appBuildNumber, settings.appForceUpdateBanner]);

  async function handleInstallPwa() {
    if (!deferredPrompt) return;
    setInstallingPwa(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setPwaInstalledMsg(true);
        setDeferredPrompt(null);
      }
    } finally {
      setInstallingPwa(false);
    }
  }

  function handleDownloadUpdate() {
    try {
      localStorage.setItem(SEEN_BUILD_KEY, String(settings.appBuildNumber || 1));
    } catch {
      // ignore
    }
    if (settings.appApkUrl) {
      window.open(settings.appApkUrl, '_blank', 'noopener,noreferrer');
    }
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        regs.forEach((r) => r.update());
      });
    }
    setShowUpdateBanner(false);
  }

  function handleDismissUpdate() {
    try {
      localStorage.setItem(SEEN_BUILD_KEY, String(settings.appBuildNumber || 1));
    } catch {
      // ignore
    }
    setShowUpdateBanner(false);
  }

  if (!settings.appEnabled) return null;

  return (
    <>
      {/* Live In-App Update Banner */}
      {showUpdateBanner && (
        <div className="fixed bottom-20 right-4 left-4 sm:left-auto sm:max-w-md z-50 rounded-3xl bg-espresso text-ivory border border-gold/60 shadow-2xl p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <img
                src={settings.appIconUrl || '/images/app-icon.jpg'}
                alt={settings.appName}
                className="w-12 h-12 rounded-2xl object-cover border border-gold/50 shrink-0"
              />
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-gold text-espresso text-[10px] font-extrabold">
                    تحديث جديد v{settings.appVersion}
                  </span>
                  <span className="text-[11px] text-goldLight font-semibold">
                    {settings.appName}
                  </span>
                </div>
                <p className="text-xs text-ivory/85 leading-relaxed">
                  {settings.appReleaseNotes ||
                    'يتوفر إصدار محدث من تطبيق MOOD بمزايا وتحسينات جديدة.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismissUpdate}
              className="text-ivory/60 hover:text-ivory cursor-pointer"
              aria-label="إغلاق إشعار التحديث"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3.5 flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadUpdate}
              className="flex-1 py-2.5 px-4 rounded-full bg-gold text-espresso text-xs font-extrabold hover:bg-goldLight transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>تحميل التحديث الآن</span>
            </button>
            {isStandalone && (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2.5 rounded-full border border-gold/40 text-xs font-bold text-goldLight hover:bg-ivory/10 cursor-pointer"
              >
                تحديث الواجهة
              </button>
            )}
          </div>
        </div>
      )}

      {/* Android App Showcase & Download Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-espresso/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseModal();
          }}
        >
          <div className="relative w-full max-w-xl rounded-3xl bg-espresso text-ivory border border-gold/50 shadow-2xl overflow-hidden">
            <div className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-gold/15 blur-3xl" />
            <button
              type="button"
              onClick={onCloseModal}
              className="absolute top-4 left-4 z-10 w-9 h-9 rounded-full bg-charcoal border border-gold/30 flex items-center justify-center text-ivory hover:bg-gold hover:text-espresso transition cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="p-6 sm:p-8 space-y-6 relative z-10">
              <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-right">
                <div className="w-24 h-24 rounded-3xl overflow-hidden border-2 border-gold/60 shadow-xl shrink-0">
                  <img
                    src={settings.appIconUrl || '/images/app-icon.jpg'}
                    alt={settings.appName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/15 border border-gold/35 text-goldLight text-[11px] font-bold">
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>تطبيق الأندرويد الرسمي • v{settings.appVersion}</span>
                  </div>
                  <h3 className="font-editorial text-3xl font-bold text-ivory">
                    تطبيق {settings.appName}
                  </h3>
                  <p className="text-xs sm:text-sm text-ivory/75">
                    تجربة تسوق فاخرة وسريعة على هاتفك مع إشعارات التحديث الفوري.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-charcoal/80 border border-gold/25 p-4 space-y-2 text-xs text-ivory/85">
                <p className="font-bold text-goldLight flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>ما الجديد في الإصدار {settings.appVersion}:</span>
                </p>
                <p className="leading-relaxed">{settings.appReleaseNotes}</p>
              </div>

              {pwaInstalledMsg && (
                <div className="p-3 rounded-2xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>تم بدء تثبيت التطبيق على شاشة هاتفك بنجاح!</span>
                </div>
              )}

              <div className="space-y-3">
                {settings.appApkUrl && (
                  <a
                    href={settings.appApkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3.5 px-5 rounded-full bg-gold text-espresso font-extrabold text-sm hover:bg-goldLight transition flex items-center justify-center gap-2 shadow-xl"
                  >
                    <Download className="w-4 h-4" />
                    <span>تحميل ملف الأندرويد المباشر (APK)</span>
                  </a>
                )}

                {deferredPrompt ? (
                  <button
                    type="button"
                    disabled={installingPwa}
                    onClick={handleInstallPwa}
                    className="w-full py-3.5 px-5 rounded-full border border-gold/50 bg-charcoal text-goldLight font-bold text-sm hover:bg-gold/15 transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>تثبيت فوري كتطبيق على الهاتف (بدون انتظار)</span>
                  </button>
                ) : (
                  <div className="rounded-2xl bg-ivory/5 border border-ivory/10 p-3.5 text-[11px] text-ivory/75 leading-relaxed">
                    <strong className="text-goldLight block mb-1">
                      ميزة التثبيت السريع من المتصفح:
                    </strong>
                    من متصفح Chrome على الأندرويد اضغط على القائمة (⋮) ثم اختر{' '}
                    <strong>&ldquo;تثبيت التطبيق / Install app&rdquo;</strong> ليظهر بالأيقونة
                    الذهبية الفاخرة على شاشة هاتفك فوراً.
                  </div>
                )}
              </div>

              <div className="flex items-center justify-center gap-2 text-[11px] text-ivory/60 pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-gold" />
                <span>نسخة آمنة وموثقة • تحديث تلقائي متزامن مع المتجر</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

'use client';

import { useEffect, useState } from 'react';
import {
  Smartphone,
  Download,
  RefreshCw,
  Sparkles,
  X,
  ShieldCheck,
} from 'lucide-react';
import type { SiteSettings } from '@/lib/types';

interface MoodAndroidBridge {
  downloadAndInstallUpdate: (apkUrl: string) => void;
  getVersionCode?: () => number;
  getVersionName?: () => string;
}

declare global {
  interface Window {
    MoodAndroid?: MoodAndroidBridge;
  }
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
  const [isInsideAndroidApp, setIsInsideAndroidApp] = useState(false);
  const [showUpdateBanner, setShowUpdateBanner] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const ua = navigator.userAgent || '';
    const match = ua.match(/MOODAndroidApp\/(\d+)/);
    const nativeApp = Boolean(match || window.MoodAndroid);
    setIsInsideAndroidApp(nativeApp);

    const latestBuild = Number(settings.appBuildNumber || 1);
    const installedBuild = match
      ? Number(match[1])
      : window.MoodAndroid?.getVersionCode
      ? Number(window.MoodAndroid.getVersionCode())
      : 0;

    if (nativeApp && installedBuild > 0) {
      if (latestBuild > installedBuild || settings.appForceUpdateBanner) {
        setShowUpdateBanner(true);
      }
      return;
    }

    try {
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
  }, [settings.appBuildNumber, settings.appForceUpdateBanner]);

  function triggerApkDownload(apkUrl: string) {
    try {
      localStorage.setItem(SEEN_BUILD_KEY, String(settings.appBuildNumber || 1));
    } catch {
      // ignore
    }

    if (window.MoodAndroid?.downloadAndInstallUpdate) {
      window.MoodAndroid.downloadAndInstallUpdate(apkUrl);
    } else if (apkUrl) {
      window.open(apkUrl, '_blank', 'noopener,noreferrer');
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

  const apkDownloadUrl =
    settings.appApkUrl ||
    'https://github.com/loseey65-del/MOOD-ORIGINAL/releases/latest/download/MOOD-ORIGINAL.apk';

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
              onClick={() => triggerApkDownload(apkDownloadUrl)}
              className="flex-1 py-2.5 px-4 rounded-full bg-gold text-espresso text-xs font-extrabold hover:bg-goldLight transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>
                {isInsideAndroidApp ? 'تحميل وتثبيت التحديث الآن' : 'تحميل التحديث (APK)'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Android APK Showcase & Direct Download Modal */}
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
                    <span>تطبيق أندرويد رسمي (APK) • v{settings.appVersion}</span>
                  </div>
                  <h3 className="font-editorial text-3xl font-bold text-ivory">
                    تطبيق {settings.appName}
                  </h3>
                  <p className="text-xs sm:text-sm text-ivory/75">
                    ثبّت التطبيق الرسمي على هاتفك الأندرويد مع شاشة دخول فاخرة وإشعارات تحديث
                    فورية من داخل التطبيق.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-charcoal/80 border border-gold/25 p-4 space-y-2 text-xs text-ivory/85">
                <p className="font-bold text-goldLight flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>مميزات الإصدار v{settings.appVersion}:</span>
                </p>
                <p className="leading-relaxed">{settings.appReleaseNotes}</p>
              </div>

              <button
                type="button"
                onClick={() => triggerApkDownload(apkDownloadUrl)}
                className="w-full py-4 px-5 rounded-full bg-gold text-espresso font-extrabold text-sm hover:bg-goldLight transition flex items-center justify-center gap-2 shadow-xl cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>تحميل تطبيق الأندرويد المباشر (MOOD-ORIGINAL.apk)</span>
              </button>

              <div className="rounded-2xl bg-ivory/5 border border-ivory/10 p-3.5 text-[11px] text-ivory/75 leading-relaxed">
                بعد اكتمال تحميل ملف <span className="font-mono text-goldLight">MOOD-ORIGINAL.apk</span>{' '}
                افتحه واضغط <strong>تثبيت (Install)</strong> ليظهر بالأيقونة الذهبية على هاتفك،
                وعند نزول أي تحديث مستقبلاً سيصلك تنبيه تلقائي للتحميل من داخل التطبيق مباشرة.
              </div>

              <div className="flex items-center justify-center gap-2 text-[11px] text-ivory/60 pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-gold" />
                <span>نسخة أندرويد رسمية آمنة • تحديث مباشر من لوحة التحكم</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

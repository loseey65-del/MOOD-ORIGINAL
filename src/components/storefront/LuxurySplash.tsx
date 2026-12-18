'use client';

import { useEffect, useState } from 'react';
import type { SiteSettings } from '@/lib/types';

interface LuxurySplashProps {
  settings: SiteSettings;
}

const SPLASH_SESSION_KEY = 'mood_splash_shown_v1';

export function LuxurySplash({ settings }: LuxurySplashProps) {
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!settings.splashEnabled) return;
    try {
      const seen = sessionStorage.getItem(SPLASH_SESSION_KEY);
      if (seen) return;
      sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
      setVisible(true);
      const fadeTimer = setTimeout(() => setFading(true), 1250);
      const hideTimer = setTimeout(() => setVisible(false), 1750);
      return () => {
        clearTimeout(fadeTimer);
        clearTimeout(hideTimer);
      };
    } catch {
      return;
    }
  }, [settings.splashEnabled]);

  if (!visible) return null;

  return (
    <div
      onClick={() => {
        setFading(true);
        setTimeout(() => setVisible(false), 300);
      }}
      className={`fixed inset-0 z-[80] bg-espresso text-ivory flex flex-col items-center justify-center p-6 cursor-pointer transition-opacity duration-500 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="pointer-events-none absolute inset-0 luxury-grain opacity-70" />
      <div className="pointer-events-none absolute w-80 h-80 rounded-full bg-gold/15 blur-3xl" />

      <div className="relative z-10 flex flex-col items-center text-center space-y-5 max-w-sm">
        <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-[2rem] overflow-hidden border-2 border-gold/60 shadow-2xl shadow-gold/20 bg-espresso">
          <img
            src="/images/royal-crest.jpg"
            alt={settings.brandName}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="space-y-1.5">
          <p className="font-display text-2xl sm:text-3xl font-bold tracking-[0.2em] text-goldLight">
            {settings.brandName}
          </p>
          <p className="text-xs sm:text-sm text-ivory/80 font-medium">
            {settings.splashSubtitle || settings.brandTagline}
          </p>
        </div>

        <div className="w-28 h-0.5 bg-ivory/15 rounded-full overflow-hidden">
          <div className="h-full bg-gold animate-pulse w-full" />
        </div>
      </div>
    </div>
  );
}

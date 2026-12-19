import { useEffect, useState } from 'react';
import { BrandLogo } from './ui/BrandLogo';

interface SplashScreenProps {
  gymName: string;
  logoUrl: string;
  onFinish: () => void;
}

export function SplashScreen({ gymName, logoUrl, onFinish }: SplashScreenProps) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 850);
    const endTimer = window.setTimeout(() => onFinish(), 1200);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(endTimer);
    };
  }, [onFinish]);

  return (
    <div
      className={`fixed inset-0 z-[100] bg-[#0B0B0D] flex flex-col items-center justify-center transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-label="Loading REEMA GYM"
    >
      <img
        src="/src/assets/images/reema_gym_splash.jpg"
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-35"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D] via-[#0B0B0D]/75 to-[#0B0B0D]/80" />
      <div className="relative z-10 flex flex-col items-center text-center px-6">
        <BrandLogo logoUrl={logoUrl} gymName={gymName} size="lg" showWordmark={false} />
        <h1 className="mt-5 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
          {gymName}
        </h1>
        <p className="mt-1.5 text-sm text-zinc-400">Strength · Conditioning · Management</p>
        <div className="mt-7 w-28 h-0.5 bg-white/15 rounded-full overflow-hidden">
          <div className="h-full w-2/3 bg-gradient-to-r from-[#FF521B] to-[#E11D48] rounded-full animate-pulse" />
        </div>
      </div>
    </div>
  );
}

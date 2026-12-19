import { useState } from 'react';
import { Dumbbell } from 'lucide-react';

interface BrandLogoProps {
  logoUrl?: string;
  gymName?: string;
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

export function BrandLogo({
  logoUrl = '/src/assets/images/reema_gym_logo.jpg',
  gymName = 'REEMA GYM',
  size = 'md',
  showWordmark = true,
  className = '',
}: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const dims =
    size === 'sm'
      ? 'w-8 h-8 rounded-lg'
      : size === 'lg'
        ? 'w-14 h-14 rounded-2xl'
        : 'w-9 h-9 rounded-xl';

  const textCls =
    size === 'sm'
      ? 'text-base font-extrabold tracking-tight'
      : size === 'lg'
        ? 'text-2xl font-extrabold tracking-tight'
        : 'text-lg font-extrabold tracking-tight';

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      {!imgFailed && logoUrl ? (
        <img
          src={logoUrl}
          alt={gymName}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`${dims} object-cover shrink-0 border border-white/10`}
        />
      ) : (
        <div
          className={`${dims} shrink-0 bg-gradient-to-br from-[#FF521B] to-[#E11D48] flex items-center justify-center text-white`}
          aria-hidden="true"
        >
          <Dumbbell className={size === 'lg' ? 'w-7 h-7' : 'w-4 h-4'} strokeWidth={2.5} />
        </div>
      )}
      {showWordmark && (
        <span className={`font-display whitespace-nowrap text-zinc-900 dark:text-white ${textCls}`}>
          {gymName}
        </span>
      )}
    </div>
  );
}

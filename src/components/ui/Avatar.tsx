import { useState } from 'react';

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export function Avatar({ name, src, size = 'md', className = '' }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const sizeMap = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-xl',
  };

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeMap[size]} rounded-xl object-cover shrink-0 border border-black/10 dark:border-white/10 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeMap[size]} rounded-xl shrink-0 bg-gradient-to-br from-[#FF521B]/25 to-[#E11D48]/25 text-[#FF521B] dark:text-[#FF784E] border border-[#FF521B]/25 font-display font-bold flex items-center justify-center ${className}`}
      aria-label={name}
    >
      {initials || '?'}
    </div>
  );
}

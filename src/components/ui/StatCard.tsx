import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ReactNode;
  accent?: 'default' | 'flame' | 'crimson' | 'amber';
  onClick?: () => void;
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = 'default',
  onClick,
}: StatCardProps) {
  const iconTone = {
    default: 'bg-zinc-100 dark:bg-white/8 text-zinc-700 dark:text-zinc-200',
    flame: 'bg-[#FF521B]/12 text-[#FF521B]',
    crimson: 'bg-[#E11D48]/12 text-[#E11D48]',
    amber: 'bg-amber-500/12 text-amber-500',
  }[accent];

  const interactive = onClick
    ? 'cursor-pointer hover:border-[#FF521B]/45 active:scale-[0.99] transition-all text-left w-full'
    : '';

  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 leading-tight">
          {label}
        </span>
        <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconTone}`}>
          {icon}
        </span>
      </div>
      <div className="mt-2.5 font-mono tabular-nums text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-white truncate">
        {value}
      </div>
      {hint && (
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 truncate">{hint}</p>
      )}
    </>
  );

  const cls = `p-4 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8 ${interactive}`;

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cls}>
        {content}
      </button>
    );
  }

  return <div className={cls}>{content}</div>;
}

import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon, title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="py-12 px-6 text-center rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8">
      <div className="w-12 h-12 rounded-2xl mx-auto mb-3 bg-[#FF521B]/12 text-[#FF521B] flex items-center justify-center">
        {icon}
      </div>
      <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white">{title}</h3>
      <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto mt-1">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 min-h-[42px] px-4 py-2 rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-sm font-semibold transition-colors whitespace-nowrap"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

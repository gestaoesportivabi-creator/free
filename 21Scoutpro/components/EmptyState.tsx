import React from 'react';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, icon }) => (
  <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 px-4 py-10 text-center">
    {icon ? <div className="mb-3 flex justify-center text-zinc-400">{icon}</div> : null}
    <p className="text-sm font-bold text-zinc-200">{title}</p>
    {description ? <p className="mt-2 text-xs leading-relaxed text-zinc-400">{description}</p> : null}
  </div>
);

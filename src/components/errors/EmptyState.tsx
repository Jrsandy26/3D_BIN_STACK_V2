import React from 'react';
import { FileQuestion, Plus } from 'lucide-react';

interface EmptyStateProps {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export default function EmptyState({ 
  title = "No Data Available", 
  description = "Get started by creating a new item or adjusting your filters.",
  actionLabel = "Create New",
  onAction,
  icon
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center h-full w-full bg-slate-900/20 rounded-2xl border border-slate-800/50 border-dashed">
      <div className="w-16 h-16 bg-slate-800/50 rounded-2xl flex items-center justify-center text-slate-400 mb-6 shadow-inner">
        {icon || <FileQuestion className="w-8 h-8" />}
      </div>
      <h3 className="text-xl font-bold text-white mb-2 tracking-tight">{title}</h3>
      <p className="text-sm text-slate-400 max-w-sm mb-8">
        {description}
      </p>
      {onAction && (
        <button
          onClick={onAction}
          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl transition-all shadow-[0_0_15px_rgba(79,70,229,0.3)]"
        >
          <Plus className="w-4 h-4" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}

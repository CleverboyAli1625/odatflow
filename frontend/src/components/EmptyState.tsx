import { Link } from 'react-router-dom';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
}: EmptyStateProps) {
  return (
    <section className="bg-white border border-slate-200/80 rounded-2xl p-8 sm:p-10 text-center space-y-3">
      <h2 className="font-display text-lg font-semibold text-slate-900">
        {title}
      </h2>
      <p className="text-sm text-slate-600 max-w-md mx-auto">{description}</p>
      {actionLabel && actionTo && (
        <div className="pt-1">
          <Link
            to={actionTo}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#3843FF] text-white text-sm font-medium hover:bg-[#2B35E0] transition-colors whitespace-nowrap"
          >
            {actionLabel}
          </Link>
        </div>
      )}
      {actionLabel && onAction && !actionTo && (
        <div className="pt-1">
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#3843FF] text-white text-sm font-medium hover:bg-[#2B35E0] transition-colors cursor-pointer whitespace-nowrap"
          >
            {actionLabel}
          </button>
        </div>
      )}
    </section>
  );
}

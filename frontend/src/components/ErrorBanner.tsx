interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="px-4 py-3 rounded-2xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3 text-sm text-red-700"
    >
      <span>{message}</span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="px-3 py-1.5 rounded-xl bg-white border border-red-200 text-xs font-medium text-red-700 hover:bg-red-100 cursor-pointer shrink-0"
        >
          Qayta urinish
        </button>
      )}
    </div>
  );
}

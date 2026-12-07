"use client";

interface NivahErrorProps {
  message: string;
  onRetry?: () => void;
}

export function NivahError({ message, onRetry }: NivahErrorProps) {
  return (
    <div role="alert" className="border-2 border-red-500 bg-red-500/10 p-8 text-center">
      <p className="text-red-400">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 cursor-pointer border-2 border-[var(--color-border)] bg-red-500 px-4 py-2 text-sm font-bold uppercase tracking-widest text-white transition-colors hover:bg-red-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"
        >
          Try again
        </button>
      )}
    </div>
  );
}

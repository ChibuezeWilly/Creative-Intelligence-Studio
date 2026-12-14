import { AlertCircle, Inbox, Loader2 } from "lucide-react";
import React from "react";

export function LoadingState({ label = "Loading workspace data..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-[#e5e2dc] bg-white px-6 py-14 text-center">
      <Loader2 className="h-6 w-6 animate-spin text-[#1b4332]" />
      <p className="mt-3 text-sm font-medium text-[#141619]">{label}</p>
      <p className="mt-1 text-xs text-[#525866]">Syncing with Creative Intelligence Studio API</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#d8d4cb] bg-white px-6 py-14 text-center">
      <Inbox className="h-7 w-7 text-[#525866]" />
      <h3 className="mt-3 text-sm font-semibold text-[#141619]">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[#525866]">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-amber-300 bg-amber-50/70 p-5 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
        <div>
          <h3 className="text-sm font-semibold text-amber-950">Unable to load data</h3>
          <p className="mt-0.5 text-xs text-amber-900">{message}</p>
        </div>
      </div>
      {onRetry ? (
        <button
          onClick={onRetry}
          className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-950 hover:bg-amber-100"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}

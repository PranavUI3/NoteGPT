import { Loader2, CheckCircle2, AlertTriangle } from "lucide-react";

interface ProgressBarProps {
  status: string;
  totalVideos: number;
  processedVideos: number;
  completedVideos: number;
  failedVideos: number;
  progressPercent: number;
  currentVideoTitle?: string | null;
}

// Displays live processing progress and lecture completion breakdown.
export default function ProgressBar({
  status,
  totalVideos,
  processedVideos,
  completedVideos,
  failedVideos,
  progressPercent,
  currentVideoTitle,
}: ProgressBarProps) {
  const isProcessing = status === "processing";
  const barColor =
    status === "completed"
      ? "bg-emerald-500"
      : status === "failed"
        ? "bg-rose-500"
        : status === "partial"
          ? "bg-amber-500"
          : "bg-indigo-600";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          {isProcessing ? (
            <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
          ) : status === "completed" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          )}
          <span>
            {isProcessing
              ? "Generating course notes..."
              : status === "completed"
                ? "All lectures processed"
                : status === "partial"
                  ? "Finished with some skipped lectures"
                  : status === "failed"
                    ? "Processing failed"
                    : "Ready to process"}
          </span>
        </div>

        <span className="font-mono text-xs font-semibold text-slate-600">
          {processedVideos}/{totalVideos} ({progressPercent}%)
        </span>
      </div>

      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex items-center gap-4">
          <span className="font-medium text-emerald-700">{completedVideos} completed</span>
          {failedVideos > 0 && (
            <span className="font-medium text-rose-600">{failedVideos} failed / unavailable</span>
          )}
        </div>
        {isProcessing && currentVideoTitle && (
          <span className="max-w-md truncate text-indigo-700">
            Working on: <strong className="font-medium">{currentVideoTitle}</strong>
          </span>
        )}
      </div>
    </div>
  );
}

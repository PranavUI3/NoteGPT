import { CheckCircle2, Clock, Loader2, XCircle, Ban, RefreshCw, BookText } from "lucide-react";
import type { VideoItem } from "../types";

interface VideoListProps {
  videos: VideoItem[];
  selectedVideoId: number | null;
  onSelectCombined: () => void;
  onSelectVideo: (video: VideoItem) => void;
  onRetryVideo?: (video: VideoItem) => void;
  retryingVideoId?: number | null;
}

// Render a status icon matching a lecture's processing state.
function StatusIcon({ status }: { status: string }) {
  if (status === "completed") return <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />;
  if (status === "processing") return <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-600" />;
  if (status === "failed") return <XCircle className="h-4 w-4 shrink-0 text-rose-600" />;
  if (status === "unavailable") return <Ban className="h-4 w-4 shrink-0 text-slate-400" />;
  return <Clock className="h-4 w-4 shrink-0 text-slate-400" />;
}

// Sidebar listing combined course notes and all extracted playlist lectures.
export default function VideoList({
  videos,
  selectedVideoId,
  onSelectCombined,
  onSelectVideo,
  onRetryVideo,
  retryingVideoId,
}: VideoListProps) {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-3">
        <button
          type="button"
          onClick={onSelectCombined}
          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
            selectedVideoId === null
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-indigo-50/70 text-indigo-800 hover:bg-indigo-100"
          }`}
        >
          <BookText className="h-4 w-4 shrink-0" />
          <span>Combined Course Notes</span>
        </button>
      </div>

      <div className="flex items-center justify-between px-4 py-2.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
        <span>Lectures ({videos.length})</span>
      </div>

      <ul className="max-h-[65vh] divide-y divide-slate-100 overflow-y-auto px-2 pb-2">
        {videos.map((video) => {
          const isSelected = selectedVideoId === video.id;
          const isRetrying = retryingVideoId === video.id;
          const canRetry = video.status !== "unavailable" && video.status !== "processing" && onRetryVideo;

          return (
            <li key={video.id} className="group py-0.5">
              <div
                className={`flex items-start gap-2 rounded-xl px-2.5 py-2.5 transition-colors ${
                  isSelected ? "bg-indigo-50 ring-1 ring-indigo-200" : "hover:bg-slate-50"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectVideo(video)}
                  className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                >
                  <span className="mt-0.5">
                    <StatusIcon status={isRetrying ? "processing" : video.status} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`line-clamp-2 text-sm leading-snug font-medium ${
                        isSelected ? "text-indigo-900" : "text-slate-800"
                      }`}
                    >
                      <span className="mr-1.5 font-mono text-xs text-slate-400">
                        {String(video.position).padStart(2, "0")}
                      </span>
                      {video.title}
                    </p>
                    {video.error_message && (
                      <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-rose-600">
                        {video.error_message}
                      </p>
                    )}
                  </div>
                </button>

                {canRetry && (
                  <button
                    type="button"
                    onClick={() => onRetryVideo(video)}
                    disabled={isRetrying}
                    title={video.status === "completed" ? "Regenerate notes" : "Retry lecture"}
                    className="mt-0.5 rounded-lg p-1.5 text-slate-400 opacity-70 transition hover:bg-white hover:text-indigo-600 hover:opacity-100 disabled:opacity-40"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isRetrying ? "animate-spin" : ""}`} />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

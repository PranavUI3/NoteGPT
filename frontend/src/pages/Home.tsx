import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  BookOpenCheck,
  FileText,
  ListVideo,
  Loader2,
  Sparkles,
  Play,
  Ban,
} from "lucide-react";
import PlaylistInput from "../components/PlaylistInput";
import {
  createCourse,
  getApiErrorMessage,
  previewPlaylist,
  startCourseProcessing,
} from "../services/api";
import type { PlaylistPreview } from "../types";

// Landing page for pasting a YouTube playlist URL, previewing lectures, and starting generation.
export default function Home() {
  const navigate = useNavigate();
  const [preview, setPreview] = useState<PlaylistPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePreview = async (url: string) => {
    setPreviewLoading(true);
    setError(null);
    setPreview(null);
    try {
      const data = await previewPlaylist(url);
      setPreview(data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to extract playlist information."));
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleCreateAndProcess = async () => {
    if (!preview) return;
    setCreating(true);
    setError(null);
    try {
      const course = await createCourse(preview.playlist_url);
      await startCourseProcessing(course.id);
      navigate(`/courses/${course.id}`);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to create course."));
      setCreating(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <section className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Powered by Groq LLM · v1 (up to 50 videos)</span>
        </span>

        <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Turn YouTube playlists into{" "}
          <span className="text-indigo-600">structured Markdown notes</span>
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
          Paste any public YouTube playlist link. We extract the lectures, pull available
          transcripts, and generate detailed study notes per video plus a combined course document.
        </p>

        <div className="mt-8 text-left">
          <PlaylistInput onPreview={handlePreview} loading={previewLoading} error={error} />
        </div>
      </section>

      {preview && (
        <section className="mt-10 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-5 border-b border-slate-100 p-6 sm:flex-row sm:items-start">
            {preview.thumbnail_url ? (
              <img
                src={preview.thumbnail_url}
                alt={preview.title}
                className="h-32 w-full rounded-xl object-cover shadow-xs sm:h-28 sm:w-48"
              />
            ) : (
              <div className="flex h-28 w-48 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                <ListVideo className="h-8 w-8" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600">
                  {preview.total_videos} videos ready
                </span>
                {preview.is_capped && (
                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                    Capped at 50 (of {preview.original_total_videos})
                  </span>
                )}
              </div>
              <h2 className="mt-2 text-xl font-bold text-slate-900">{preview.title}</h2>
              <p className="mt-1 truncate text-xs text-slate-500">{preview.playlist_url}</p>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleCreateAndProcess}
                  disabled={creating || preview.total_videos === 0}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {creating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Starting Course...</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      <span>Create Course &amp; Generate Notes</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {preview.is_capped && (
            <div className="flex items-start gap-2.5 border-b border-amber-200/70 bg-amber-50 px-6 py-3.5 text-sm text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                <strong>50-video v1 limit:</strong> This playlist has{" "}
                <strong>{preview.original_total_videos}</strong> videos. Playlist NoteGPT v1 extracts
                and processes only the first <strong>50</strong> lectures.
              </span>
            </div>
          )}

          <div className="p-6">
            <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Extracted Lectures Preview ({preview.videos.length})
            </h3>
            <ul className="grid max-h-80 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {preview.videos.map((video) => (
                <li
                  key={`${video.position}-${video.video_id}`}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm ${
                    video.is_available
                      ? "border-slate-100 bg-slate-50/70 text-slate-800"
                      : "border-slate-200 bg-slate-100/70 text-slate-400"
                  }`}
                >
                  <span className="font-mono text-xs font-semibold text-slate-400">
                    {String(video.position).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-medium">{video.title}</span>
                  {!video.is_available && <Ban className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="mt-16 grid gap-6 sm:grid-cols-3">
        {[
          {
            icon: ListVideo,
            title: "1. Extract Lectures",
            desc: "Reads playlist metadata and up to 50 videos in original lecture order via YouTube Data API v3.",
          },
          {
            icon: FileText,
            title: "2. Fetch Transcripts",
            desc: "Pulls available captions cleanly and chunks long lectures so context limits never break notes.",
          },
          {
            icon: BookOpenCheck,
            title: "3. Generate Study Notes",
            desc: "Creates structured Markdown notes per lecture plus a downloadable combined course guide using Groq.",
          },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Icon className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{desc}</p>
          </div>
        ))}
      </section>
    </main>
  );
}

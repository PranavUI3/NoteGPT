import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpenCheck,
  FileText,
  Loader2,
  Play,
  Sparkles,
  Youtube,
} from "lucide-react";
import PlaylistInput from "../components/PlaylistInput";
import {
  createCourse,
  getApiErrorMessage,
  previewVideo,
  startCourseProcessing,
} from "../services/api";
import type { VideoPreview } from "../types";

// Home page for pasting a YouTube video URL, previewing metadata, and generating notes.
export default function Home() {
  const navigate = useNavigate();
  const [preview, setPreview] = useState<VideoPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePreview = async (url: string) => {
    setPreviewLoading(true);
    setError(null);
    setPreview(null);
    try {
      const data = await previewVideo(url);
      setPreview(data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to fetch video details."));
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleGenerateNotes = async () => {
    if (!preview) return;
    setCreating(true);
    setError(null);
    try {
      const entry = await createCourse(preview.video_url);
      await startCourseProcessing(entry.id);
      navigate(`/courses/${entry.id}`);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to start note generation."));
      setCreating(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <section className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Powered by Groq LLM · Per-Video Study Notes</span>
        </span>

        <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Turn any YouTube video into{" "}
          <span className="text-indigo-600">structured Markdown notes</span>
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
          Paste a YouTube video link. We pull its transcript, chunk long talks automatically, and
          generate clean, detailed study notes ready to copy or download as Markdown.
        </p>

        <div className="mt-8 text-left">
          <PlaylistInput onPreview={handlePreview} loading={previewLoading} error={error} />
        </div>
      </section>

      {preview && (
        <section className="mx-auto mt-10 max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
            {preview.thumbnail_url ? (
              <img
                src={preview.thumbnail_url}
                alt={preview.title}
                className="aspect-video w-full shrink-0 rounded-xl object-cover shadow-xs sm:w-56"
              />
            ) : (
              <div className="flex aspect-video w-full shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400 sm:w-56">
                <Youtube className="h-10 w-10" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              {preview.channel_title && (
                <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                  {preview.channel_title}
                </span>
              )}
              <h2 className="mt-2 line-clamp-2 text-xl font-bold text-slate-900">
                {preview.title}
              </h2>
              <p className="mt-1 truncate text-xs text-slate-500">{preview.video_url}</p>

              <div className="mt-5">
                <button
                  type="button"
                  onClick={handleGenerateNotes}
                  disabled={creating}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {creating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Starting...</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      <span>Generate Notes</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="mt-16 grid gap-6 sm:grid-cols-3">
        {[
          {
            icon: Youtube,
            title: "1. Paste Any Video",
            desc: "Works with watch?v=, youtu.be, Shorts, Live, and Embed YouTube URLs with automatic oEmbed fallback.",
          },
          {
            icon: FileText,
            title: "2. Extract Transcript",
            desc: "Pulls available captions cleanly and splits long videos into overlapping chunks so nothing gets cut off.",
          },
          {
            icon: BookOpenCheck,
            title: "3. Read & Download",
            desc: "Generates structured Markdown study notes with definitions, examples, code, takeaways, and revision questions.",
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

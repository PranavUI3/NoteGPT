import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  ExternalLink,
  Loader2,
  Play,
  RefreshCw,
} from "lucide-react";
import NotesViewer from "../components/NotesViewer";
import ProgressBar from "../components/ProgressBar";
import {
  getApiErrorMessage,
  getCourse,
  getCourseProgress,
  getPdfUrl,
  getVideoNotes,
  reprocessVideo,
  startCourseProcessing,
} from "../services/api";
import type { CourseDetail, VideoNotesDetail } from "../types";

// Single-video study notes view displaying the formatted PDF inline.
export default function CourseDetails() {
  const { id } = useParams();
  const courseId = Number(id);

  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [videoDetail, setVideoDetail] = useState<VideoNotesDetail | null>(null);
  const [pdfVersion, setPdfVersion] = useState<number>(Date.now());

  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!Number.isFinite(courseId)) return;
    try {
      const detail = await getCourse(courseId);
      setCourse(detail);
      if (detail.videos.length > 0) {
        const vn = await getVideoNotes(courseId, detail.videos[0].id);
        setVideoDetail(vn);
      }
      setPdfVersion(Date.now());
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load video notes."));
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!course || course.status !== "processing") return;

    const interval = setInterval(async () => {
      try {
        const progress = await getCourseProgress(courseId);
        setCourse((prev) =>
          prev
            ? {
                ...prev,
                status: progress.status,
                processed_videos: progress.processed_videos,
                completed_videos: progress.completed_videos,
                failed_videos: progress.failed_videos,
                progress_percent: progress.progress_percent,
                error_message: progress.error_message,
                videos: progress.videos,
              }
            : prev,
        );

        if (progress.status !== "processing" && progress.videos.length > 0) {
          const fresh = await getVideoNotes(courseId, progress.videos[0].id);
          setVideoDetail(fresh);
          setPdfVersion(Date.now());
        }
      } catch {
        // Ignore transient polling failures and retry on next interval.
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [course?.status, courseId]);

  const handleStart = async () => {
    setStarting(true);
    setError(null);
    try {
      await startCourseProcessing(courseId);
      setCourse((prev) => (prev ? { ...prev, status: "processing", error_message: null } : prev));
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not start note generation."));
    } finally {
      setStarting(false);
    }
  };

  const handleRegenerate = async () => {
    if (!course || course.videos.length === 0) return;
    setRegenerating(true);
    setError(null);
    try {
      const updated = await reprocessVideo(courseId, course.videos[0].id);
      setVideoDetail(updated);
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to regenerate PDF notes."));
    } finally {
      setRegenerating(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto flex max-w-5xl items-center justify-center px-4 py-24 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
        <span>Loading video notes...</span>
      </main>
    );
  }

  if (!course) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-xl font-bold text-slate-900">Video notes not found</h1>
        <p className="mt-2 text-sm text-slate-600">{error || "They may have been deleted."}</p>
        <Link
          to="/dashboard"
          className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to My Notes</span>
        </Link>
      </main>
    );
  }

  const isProcessing = course.status === "processing" || regenerating;
  const hasNotes = Boolean(videoDetail?.notes_content);
  const inlinePdfUrl = hasNotes && !isProcessing ? getPdfUrl(course.id, false, pdfVersion) : undefined;
  const downloadPdfUrl = hasNotes && !isProcessing ? getPdfUrl(course.id, true, pdfVersion) : undefined;
  const videoError = videoDetail?.error_message || course.error_message;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to My Notes</span>
        </Link>

        <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-1 items-start gap-4">
            {course.thumbnail_url && (
              <img
                src={course.thumbnail_url}
                alt={course.title}
                className="hidden aspect-video w-40 shrink-0 rounded-xl object-cover shadow-xs sm:block"
              />
            )}
            <div className="min-w-0">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {course.title}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <a
                  href={course.playlist_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:text-indigo-800"
                >
                  <span>Watch on YouTube</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                {videoDetail?.transcript_language && (
                  <span className="rounded-md bg-slate-200/70 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
                    captions: {videoDetail.transcript_language}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {!hasNotes && !isProcessing ? (
              <button
                type="button"
                onClick={handleStart}
                disabled={starting}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                <span>{course.status === "failed" ? "Retry" : "Generate PDF"}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRegenerate}
                disabled={isProcessing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${regenerating ? "animate-spin" : ""}`} />
                <span>{regenerating ? "Regenerating..." : "Regenerate"}</span>
              </button>
            )}

            {downloadPdfUrl && (
              <a
                href={downloadPdfUrl}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                <Download className="h-4 w-4" />
                <span>Download PDF</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isProcessing && (
        <div className="mb-6">
          <ProgressBar
            status="processing"
            totalVideos={course.total_videos}
            processedVideos={course.processed_videos}
            completedVideos={course.completed_videos}
            failedVideos={course.failed_videos}
            progressPercent={course.progress_percent}
            currentVideoTitle="Extracting transcript and generating PDF notes..."
          />
        </div>
      )}

      {!isProcessing && videoError && !hasNotes && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{videoError}</span>
        </div>
      )}

      <NotesViewer
        title="PDF Study Notes"
        subtitle={
          hasNotes
            ? "Formatted PDF generated with Groq & ReportLab"
            : isProcessing
              ? "Working on your PDF..."
              : `Status: ${course.status}`
        }
        pdfUrl={inlinePdfUrl}
        downloadUrl={downloadPdfUrl}
        transcriptText={videoDetail?.transcript_text}
        transcriptLanguage={videoDetail?.transcript_language}
        loading={isProcessing}
        emptyMessage={
          videoError
            ? `Could not generate PDF notes: ${videoError}`
            : "Click 'Generate PDF' to extract the transcript and build formatted PDF study notes."
        }
      />
    </main>
  );
}

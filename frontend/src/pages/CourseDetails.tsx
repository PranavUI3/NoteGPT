import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  ExternalLink,
  Loader2,
  Play,
} from "lucide-react";
import NotesViewer from "../components/NotesViewer";
import ProgressBar from "../components/ProgressBar";
import VideoList from "../components/VideoList";
import {
  getApiErrorMessage,
  getCourse,
  getCourseNotes,
  getCourseProgress,
  getDownloadNotesUrl,
  getVideoNotes,
  reprocessVideo,
  startCourseProcessing,
} from "../services/api";
import type {
  CourseDetail,
  CourseNotes,
  VideoItem,
  VideoNotesDetail,
} from "../types";

// Course workspace showing live progress, lecture sidebar, and rendered Markdown notes.
export default function CourseDetails() {
  const { id } = useParams();
  const courseId = Number(id);

  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [notesData, setNotesData] = useState<CourseNotes | null>(null);
  const [selectedVideoId, setSelectedVideoId] = useState<number | null>(null);
  const [videoDetail, setVideoDetail] = useState<VideoNotesDetail | null>(null);
  const [currentVideoTitle, setCurrentVideoTitle] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [notesLoading, setNotesLoading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [retryingVideoId, setRetryingVideoId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadCourseAndNotes = useCallback(async () => {
    if (!Number.isFinite(courseId)) return;
    try {
      const [detail, notes] = await Promise.all([
        getCourse(courseId),
        getCourseNotes(courseId),
      ]);
      setCourse(detail);
      setNotesData(notes);
      setCurrentVideoTitle(detail.videos.find((v) => v.status === "processing")?.title || null);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load course details."));
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadCourseAndNotes();
  }, [loadCourseAndNotes]);

  useEffect(() => {
    if (!course || course.status !== "processing") return;

    const interval = setInterval(async () => {
      try {
        const progress = await getCourseProgress(courseId);
        setCurrentVideoTitle(progress.current_video_title);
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

        if (progress.status !== "processing") {
          const freshNotes = await getCourseNotes(courseId);
          setNotesData(freshNotes);
          if (selectedVideoId !== null) {
            const freshVideo = await getVideoNotes(courseId, selectedVideoId);
            setVideoDetail(freshVideo);
          }
        }
      } catch {
        // Ignore transient polling failures and retry on the next tick.
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [course?.status, courseId, selectedVideoId]);

  const handleStartProcessing = async () => {
    setStarting(true);
    setError(null);
    try {
      await startCourseProcessing(courseId);
      setCourse((prev) => (prev ? { ...prev, status: "processing" } : prev));
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not start processing."));
    } finally {
      setStarting(false);
    }
  };

  const handleSelectCombined = () => {
    setSelectedVideoId(null);
    setVideoDetail(null);
  };

  const handleSelectVideo = async (video: VideoItem) => {
    setSelectedVideoId(video.id);
    setNotesLoading(true);
    try {
      const data = await getVideoNotes(courseId, video.id);
      setVideoDetail(data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load lecture notes."));
    } finally {
      setNotesLoading(false);
    }
  };

  const handleRetryVideo = async (video: VideoItem) => {
    setRetryingVideoId(video.id);
    setError(null);
    try {
      const updated = await reprocessVideo(courseId, video.id);
      await loadCourseAndNotes();
      if (selectedVideoId === video.id) {
        setVideoDetail(updated);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to reprocess lecture."));
    } finally {
      setRetryingVideoId(null);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto flex max-w-7xl items-center justify-center px-4 py-24 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
        <span>Loading course workspace...</span>
      </main>
    );
  }

  if (!course) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-xl font-bold text-slate-900">Course not found</h1>
        <p className="mt-2 text-sm text-slate-600">{error || "It may have been deleted."}</p>
        <Link
          to="/dashboard"
          className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </Link>
      </main>
    );
  }

  const hasPendingOrFailed = course.videos.some(
    (v) => v.status === "pending" || v.status === "failed",
  );
  const downloadUrl =
    course.completed_videos > 0 ? getDownloadNotesUrl(course.id) : undefined;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </Link>

        <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {course.title}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span>{course.total_videos} lectures tracked</span>
              <a
                href={course.playlist_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:text-indigo-800"
              >
                <span>Open Playlist</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {hasPendingOrFailed && course.status !== "processing" && (
              <button
                type="button"
                onClick={handleStartProcessing}
                disabled={starting}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {starting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                <span>
                  {course.completed_videos > 0 ? "Retry Remaining" : "Generate Notes"}
                </span>
              </button>
            )}

            {downloadUrl && (
              <a
                href={downloadUrl}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Download className="h-4 w-4" />
                <span>Download Course .md</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {course.is_capped && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>
            <strong>50-video v1 cap applied:</strong> This playlist contains{" "}
            <strong>{course.original_total_videos}</strong> videos. Only the first{" "}
            <strong>50</strong> videos are included in this course.
          </span>
        </div>
      )}

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mb-6">
        <ProgressBar
          status={course.status}
          totalVideos={course.total_videos}
          processedVideos={course.processed_videos}
          completedVideos={course.completed_videos}
          failedVideos={course.failed_videos}
          progressPercent={course.progress_percent}
          currentVideoTitle={currentVideoTitle}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr] lg:items-start">
        <div className="lg:sticky lg:top-24">
          <VideoList
            videos={course.videos}
            selectedVideoId={selectedVideoId}
            onSelectCombined={handleSelectCombined}
            onSelectVideo={handleSelectVideo}
            onRetryVideo={handleRetryVideo}
            retryingVideoId={retryingVideoId}
          />
        </div>

        <div className="min-w-0">
          {selectedVideoId === null ? (
            <NotesViewer
              title="Combined Course Notes"
              subtitle={`${notesData?.completed_videos ?? course.completed_videos} of ${course.total_videos} lectures compiled`}
              markdown={notesData?.combined_notes || ""}
              downloadUrl={downloadUrl}
              emptyMessage={
                course.status === "processing"
                  ? "Generating lecture notes in order. Combined course notes will appear here as soon as processing completes."
                  : "Combined notes are not ready yet. Click 'Generate Notes' to start processing this playlist."
              }
            />
          ) : (
            <NotesViewer
              title={
                videoDetail
                  ? `Lecture ${videoDetail.position}: ${videoDetail.title}`
                  : "Lecture Notes"
              }
              subtitle={videoDetail ? `Status: ${videoDetail.status}` : undefined}
              youtubeUrl={
                videoDetail
                  ? `https://www.youtube.com/watch?v=${videoDetail.youtube_video_id}`
                  : undefined
              }
              markdown={videoDetail?.notes_content || ""}
              transcriptText={videoDetail?.transcript_text}
              transcriptLanguage={videoDetail?.transcript_language}
              loading={notesLoading}
              emptyMessage={
                videoDetail?.error_message
                  ? `Unavailable: ${videoDetail.error_message}`
                  : "Notes have not been generated for this lecture yet."
              }
            />
          )}
        </div>
      </div>
    </main>
  );
}

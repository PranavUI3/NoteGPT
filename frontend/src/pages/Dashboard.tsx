import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { deleteCourse, getApiErrorMessage, getCourses } from "../services/api";
import type { CourseSummary } from "../types";

const STATUS_BADGE: Record<string, string> = {
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  processing: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  partial: "bg-amber-50 text-amber-800 ring-amber-200",
  failed: "bg-rose-50 text-rose-700 ring-rose-200",
  pending: "bg-slate-100 text-slate-700 ring-slate-200",
};

// Dashboard listing all saved courses, progress bars, and quick actions.
export default function Dashboard() {
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadCourses = async () => {
    setError(null);
    try {
      const data = await getCourses();
      setCourses(data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not load courses."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    const hasProcessing = courses.some((c) => c.status === "processing");
    if (!hasProcessing) return;
    const timer = setInterval(loadCourses, 3000);
    return () => clearInterval(timer);
  }, [courses]);

  const handleDelete = async (course: CourseSummary) => {
    if (!window.confirm(`Delete "${course.title}" and all its generated notes?`)) return;
    setDeletingId(course.id);
    try {
      await deleteCourse(course.id);
      setCourses((prev) => prev.filter((item) => item.id !== course.id));
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to delete course."));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Course Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track playlist processing and open your generated Markdown study notes.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadCourses}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Refresh</span>
          </button>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            <span>New Playlist</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
          <span>Loading courses...</span>
        </div>
      ) : courses.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <BookOpen className="h-6 w-6" />
          </span>
          <h2 className="text-lg font-bold text-slate-900">No courses yet</h2>
          <p className="mt-1 max-w-sm text-sm text-slate-600">
            Paste a YouTube playlist URL to generate your first structured course notes.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <span>Add Your First Playlist</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => {
            const badgeClass = STATUS_BADGE[course.status] || STATUS_BADGE.pending;
            return (
              <div
                key={course.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md"
              >
                <div className="relative h-40 w-full bg-slate-100">
                  {course.thumbnail_url ? (
                    <img
                      src={course.thumbnail_url}
                      alt={course.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-300">
                      <BookOpen className="h-10 w-10" />
                    </div>
                  )}
                  <span
                    className={`absolute top-3 left-3 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${badgeClass}`}
                  >
                    {course.status === "processing" && <Loader2 className="h-3 w-3 animate-spin" />}
                    {course.status}
                  </span>
                  {course.is_capped && (
                    <span className="absolute top-3 right-3 rounded-full bg-amber-100/95 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
                      50 max
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <h2 className="line-clamp-2 text-base font-bold text-slate-900">{course.title}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {course.completed_videos} of {course.total_videos} notes ready
                    {course.is_capped ? ` (playlist has ${course.original_total_videos})` : ""}
                  </p>

                  <div className="mt-4">
                    <div className="mb-1 flex justify-between font-mono text-[11px] text-slate-500">
                      <span>Progress</span>
                      <span>{course.progress_percent}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          course.status === "completed"
                            ? "bg-emerald-500"
                            : course.status === "failed"
                              ? "bg-rose-500"
                              : course.status === "partial"
                                ? "bg-amber-500"
                                : "bg-indigo-600"
                        }`}
                        style={{ width: `${course.progress_percent}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                    <Link
                      to={`/courses/${course.id}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 transition hover:text-indigo-800"
                    >
                      <span>Open Notes</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleDelete(course)}
                      disabled={deletingId === course.id}
                      title="Delete course"
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                    >
                      {deletingId === course.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}

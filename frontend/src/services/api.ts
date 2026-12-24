/// <reference types="vite/client" />
import axios from "axios";
import type {
  CourseDetail,
  CourseNotes,
  CourseProgress,
  CourseSummary,
  VideoNotesDetail,
  VideoPreview,
} from "../types";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Extract a readable error message from an Axios error response.
export function getApiErrorMessage(err: unknown, fallback = "Something went wrong."): string {
  if (axios.isAxiosError(err)) {
    const detail = err.response?.data?.detail;
    if (typeof detail === "string" && detail.trim()) return detail;
    if (err.message) return err.message;
  }
  return fallback;
}

// Fetch metadata preview for a single YouTube video without saving to the database.
export async function previewVideo(videoUrl: string): Promise<VideoPreview> {
  const { data } = await api.post<VideoPreview>("/video/preview", { video_url: videoUrl });
  return data;
}

// Create a new video-notes entry from a YouTube video URL.
export async function createCourse(videoUrl: string): Promise<CourseDetail> {
  const { data } = await api.post<CourseDetail>("/courses", { video_url: videoUrl });
  return data;
}

// Retrieve all saved video note entries for the dashboard.
export async function getCourses(): Promise<CourseSummary[]> {
  const { data } = await api.get<CourseSummary[]>("/courses");
  return data;
}

// Retrieve full details for one saved video note entry.
export async function getCourse(courseId: number): Promise<CourseDetail> {
  const { data } = await api.get<CourseDetail>(`/courses/${courseId}`);
  return data;
}

// Delete a saved video note entry and its transcript/notes.
export async function deleteCourse(courseId: number): Promise<void> {
  await api.delete(`/courses/${courseId}`);
}

// Start background transcript extraction and Groq note generation.
export async function startCourseProcessing(courseId: number): Promise<void> {
  await api.post(`/courses/${courseId}/process`);
}

// Poll live processing status.
export async function getCourseProgress(courseId: number): Promise<CourseProgress> {
  const { data } = await api.get<CourseProgress>(`/courses/${courseId}/progress`);
  return data;
}

// Fetch compiled Markdown notes for an entry.
export async function getCourseNotes(courseId: number): Promise<CourseNotes> {
  const { data } = await api.get<CourseNotes>(`/courses/${courseId}/notes`);
  return data;
}

// Fetch transcript and generated Markdown notes for one video record.
export async function getVideoNotes(courseId: number, videoId: number): Promise<VideoNotesDetail> {
  const { data } = await api.get<VideoNotesDetail>(`/courses/${courseId}/videos/${videoId}/notes`);
  return data;
}

// Reprocess a single video and refresh saved Markdown notes.
export async function reprocessVideo(courseId: number, videoId: number): Promise<VideoNotesDetail> {
  const { data } = await api.post<VideoNotesDetail>(`/courses/${courseId}/videos/${videoId}/process`);
  return data;
}

// Return the inline or download URL for the generated PDF notes.
export function getPdfUrl(courseId: number, download = false, cacheBust?: number): string {
  const params = new URLSearchParams();
  if (download) params.set("download", "true");
  if (cacheBust) params.set("t", String(cacheBust));
  const query = params.toString();
  return `${API_BASE_URL}/courses/${courseId}/pdf${query ? `?${query}` : ""}`;
}

// Return the direct download URL for the raw Markdown notes.
export function getDownloadNotesUrl(courseId: number): string {
  return `${API_BASE_URL}/courses/${courseId}/notes/download`;
}

export default api;

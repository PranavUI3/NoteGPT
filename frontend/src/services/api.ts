/// <reference types="vite/client" />
import axios from "axios";
import type {
  CourseDetail,
  CourseNotes,
  CourseProgress,
  CourseSummary,
  PlaylistPreview,
  VideoNotesDetail,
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

// Fetch playlist metadata and up to 50 videos without creating a course.
export async function previewPlaylist(playlistUrl: string): Promise<PlaylistPreview> {
  const { data } = await api.post<PlaylistPreview>("/playlist/preview", { playlist_url: playlistUrl });
  return data;
}

// Create a new course from a YouTube playlist URL.
export async function createCourse(playlistUrl: string): Promise<CourseDetail> {
  const { data } = await api.post<CourseDetail>("/courses", { playlist_url: playlistUrl });
  return data;
}

// Retrieve all saved courses for the dashboard.
export async function getCourses(): Promise<CourseSummary[]> {
  const { data } = await api.get<CourseSummary[]>("/courses");
  return data;
}

// Retrieve full details and video list for one course.
export async function getCourse(courseId: number): Promise<CourseDetail> {
  const { data } = await api.get<CourseDetail>(`/courses/${courseId}`);
  return data;
}

// Delete a course and all its saved videos, transcripts, and notes.
export async function deleteCourse(courseId: number): Promise<void> {
  await api.delete(`/courses/${courseId}`);
}

// Start background processing for a course.
export async function startCourseProcessing(courseId: number): Promise<void> {
  await api.post(`/courses/${courseId}/process`);
}

// Poll live progress for a course.
export async function getCourseProgress(courseId: number): Promise<CourseProgress> {
  const { data } = await api.get<CourseProgress>(`/courses/${courseId}/progress`);
  return data;
}

// Fetch combined Markdown notes and lecture notes list for a course.
export async function getCourseNotes(courseId: number): Promise<CourseNotes> {
  const { data } = await api.get<CourseNotes>(`/courses/${courseId}/notes`);
  return data;
}

// Fetch transcript and generated notes for a single lecture.
export async function getVideoNotes(courseId: number, videoId: number): Promise<VideoNotesDetail> {
  const { data } = await api.get<VideoNotesDetail>(`/courses/${courseId}/videos/${videoId}/notes`);
  return data;
}

// Reprocess a single lecture and refresh combined course notes.
export async function reprocessVideo(courseId: number, videoId: number): Promise<VideoNotesDetail> {
  const { data } = await api.post<VideoNotesDetail>(`/courses/${courseId}/videos/${videoId}/process`);
  return data;
}

// Return the direct download URL for a course's combined Markdown notes.
export function getDownloadNotesUrl(courseId: number): string {
  return `${API_BASE_URL}/courses/${courseId}/notes/download`;
}

export default api;

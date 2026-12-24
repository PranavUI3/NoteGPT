// Shared TypeScript interfaces matching the FastAPI response schemas.

export interface VideoPreview {
  video_id: string;
  video_url: string;
  title: string;
  channel_title: string | null;
  thumbnail_url: string | null;
}

export interface PlaylistPreviewVideo {
  video_id: string;
  title: string;
  position: number;
  thumbnail_url: string | null;
  is_available: boolean;
}

export interface PlaylistPreview {
  playlist_id: string;
  playlist_url: string;
  title: string;
  thumbnail_url: string | null;
  total_videos: number;
  original_total_videos: number;
  is_capped: boolean;
  videos: PlaylistPreviewVideo[];
}

export interface VideoItem {
  id: number;
  course_id: number;
  video_id: string;
  title: string;
  position: number;
  thumbnail_url: string | null;
  status: string;
  error_message: string | null;
  has_transcript: boolean;
  has_notes: boolean;
}

export interface CourseSummary {
  id: number;
  title: string;
  playlist_id: string;
  playlist_url: string;
  thumbnail_url: string | null;
  total_videos: number;
  original_total_videos: number;
  is_capped: boolean;
  status: string;
  error_message: string | null;
  processed_videos: number;
  completed_videos: number;
  failed_videos: number;
  progress_percent: number;
  created_at: string;
}

export interface CourseDetail extends CourseSummary {
  has_combined_notes: boolean;
  videos: VideoItem[];
}

export interface CourseProgress {
  course_id: number;
  status: string;
  total_videos: number;
  processed_videos: number;
  completed_videos: number;
  failed_videos: number;
  progress_percent: number;
  current_video_title: string | null;
  error_message: string | null;
  videos: VideoItem[];
}

export interface LectureNote {
  id: number;
  video_id: string;
  title: string;
  position: number;
  status: string;
  error_message: string | null;
  content: string | null;
  transcript_language: string | null;
  generated_at: string | null;
}

export interface CourseNotes {
  course_id: number;
  title: string;
  status: string;
  total_videos: number;
  completed_videos: number;
  is_capped: boolean;
  original_total_videos: number;
  combined_notes: string;
  lectures: LectureNote[];
}

export interface VideoNotesDetail {
  course_id: number;
  video_id: number;
  youtube_video_id: string;
  title: string;
  position: number;
  status: string;
  error_message: string | null;
  transcript_text: string | null;
  transcript_language: string | null;
  notes_content: string | null;
  generated_at: string | null;
}

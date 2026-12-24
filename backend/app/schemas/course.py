from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field
from app.schemas.video import PlaylistPreviewVideo, VideoOut


class PlaylistUrlRequest(BaseModel):
    # Request body containing a YouTube playlist URL.
    playlist_url: str = Field(..., min_length=5, max_length=500)


class PlaylistPreviewResponse(BaseModel):
    # Preview metadata and up to 50 extracted videos from a playlist.
    playlist_id: str
    playlist_url: str
    title: str
    thumbnail_url: Optional[str] = None
    total_videos: int
    original_total_videos: int
    is_capped: bool
    videos: List[PlaylistPreviewVideo]


class CourseSummary(BaseModel):
    # Course card summary returned by the dashboard listing endpoint.
    id: int
    title: str
    playlist_id: str
    playlist_url: str
    thumbnail_url: Optional[str] = None
    total_videos: int
    original_total_videos: int
    is_capped: bool
    status: str
    error_message: Optional[str] = None
    processed_videos: int = 0
    completed_videos: int = 0
    failed_videos: int = 0
    progress_percent: int = 0
    created_at: datetime

    model_config = {"from_attributes": True}


class CourseDetailResponse(CourseSummary):
    # Full course payload including ordered lecture videos.
    has_combined_notes: bool = False
    videos: List[VideoOut] = []


class CourseProgressResponse(BaseModel):
    # Live progress snapshot polled during background note generation.
    course_id: int
    status: str
    total_videos: int
    processed_videos: int
    completed_videos: int
    failed_videos: int
    progress_percent: int
    current_video_title: Optional[str] = None
    error_message: Optional[str] = None
    videos: List[VideoOut] = []

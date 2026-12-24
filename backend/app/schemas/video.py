from typing import Optional
from pydantic import BaseModel, Field


class VideoUrlRequest(BaseModel):
    # Request body containing a YouTube video URL.
    video_url: str = Field(..., min_length=5, max_length=500)


class VideoPreviewResponse(BaseModel):
    # Metadata preview returned for a single YouTube video.
    video_id: str
    video_url: str
    title: str
    channel_title: Optional[str] = None
    thumbnail_url: Optional[str] = None


class PlaylistPreviewVideo(BaseModel):
    # Single video item kept for compatibility with existing schema exports.
    video_id: str
    title: str
    position: int
    thumbnail_url: Optional[str] = None
    is_available: bool = True


class VideoOut(BaseModel):
    # Serialized video record for detail and progress responses.
    id: int
    course_id: int
    video_id: str
    title: str
    position: int
    thumbnail_url: Optional[str] = None
    status: str
    error_message: Optional[str] = None
    has_transcript: bool = False
    has_notes: bool = False

    model_config = {"from_attributes": True}

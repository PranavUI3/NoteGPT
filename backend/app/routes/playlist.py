from fastapi import APIRouter, HTTPException
from app.schemas.video import VideoPreviewResponse, VideoUrlRequest
from app.services.playlist import PlaylistError, fetch_video_metadata

router = APIRouter(tags=["Video"])


@router.post("/video/preview", response_model=VideoPreviewResponse)
def preview_video(payload: VideoUrlRequest):
    # Extract single YouTube video metadata without saving to the database.
    try:
        return fetch_video_metadata(payload.video_url)
    except PlaylistError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)

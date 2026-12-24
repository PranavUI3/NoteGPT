import os
import re
from urllib.parse import parse_qs, urlparse
import requests

YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3"
MAX_PLAYLIST_VIDEOS = 50
UNAVAILABLE_TITLES = {"deleted video", "private video"}


class PlaylistError(Exception):
    # Raised when a playlist URL is invalid or YouTube API calls fail.
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def extract_playlist_id(playlist_url: str) -> str:
    # Extract the YouTube playlist ID from a URL or validate a raw playlist ID.
    raw = (playlist_url or "").strip()
    if not raw:
        raise PlaylistError("Please provide a YouTube playlist URL.")

    parsed = urlparse(raw)
    if parsed.scheme in {"http", "https"}:
        host = (parsed.netloc or "").lower()
        if "youtube.com" not in host and "youtu.be" not in host:
            raise PlaylistError("Please enter a valid YouTube playlist URL.")
        list_values = parse_qs(parsed.query).get("list")
        if list_values and list_values[0].strip():
            return list_values[0].strip()
        raise PlaylistError("No playlist ID ('list=' parameter) found in that URL.")

    if re.fullmatch(r"[A-Za-z0-9_-]{10,100}", raw):
        return raw

    raise PlaylistError("Invalid YouTube playlist URL format.")


def _pick_thumbnail(thumbnails: dict | None) -> str | None:
    # Select the best available thumbnail URL from a YouTube snippet object.
    if not thumbnails:
        return None
    for key in ("high", "medium", "standard", "default"):
        url = (thumbnails.get(key) or {}).get("url")
        if url:
            return url
    return None


def _raise_api_error(response: requests.Response) -> None:
    # Translate YouTube Data API HTTP errors into clear user-facing messages.
    try:
        payload = response.json()
        err = payload.get("error", {})
        reason = ((err.get("errors") or [{}])[0]).get("reason", "")
        detail = err.get("message", "")
    except Exception:
        reason = ""
        detail = response.text[:200]

    if response.status_code == 404 or reason == "playlistNotFound":
        raise PlaylistError("Playlist not found or is private.", status_code=404)
    if reason in {"quotaExceeded", "dailyLimitExceeded"}:
        raise PlaylistError("YouTube API quota exceeded. Please try again later.", status_code=429)
    if response.status_code in {400, 403}:
        raise PlaylistError(f"YouTube API request rejected: {detail or reason or 'check YOUTUBE_API_KEY'}", status_code=400)
    raise PlaylistError(f"YouTube API error ({response.status_code}): {detail or 'request failed'}", status_code=502)


def fetch_playlist_preview(playlist_url: str) -> dict:
    # Fetch playlist metadata and up to 50 videos (no pagination in v1).
    api_key = os.getenv("YOUTUBE_API_KEY", "").strip()
    if not api_key:
        raise PlaylistError("YOUTUBE_API_KEY is not configured in .env.", status_code=500)

    playlist_id = extract_playlist_id(playlist_url)
    canonical_url = f"https://www.youtube.com/playlist?list={playlist_id}"

    try:
        meta_resp = requests.get(
            f"{YOUTUBE_API_BASE}/playlists",
            params={"part": "snippet,contentDetails", "id": playlist_id, "key": api_key},
            timeout=15,
        )
    except requests.RequestException as exc:
        raise PlaylistError(f"Could not reach YouTube API: {exc}", status_code=502)

    if meta_resp.status_code != 200:
        _raise_api_error(meta_resp)

    meta_items = meta_resp.json().get("items") or []
    if not meta_items:
        raise PlaylistError("Playlist not found or is private.", status_code=404)

    playlist_info = meta_items[0]
    snippet = playlist_info.get("snippet") or {}
    content_details = playlist_info.get("contentDetails") or {}
    reported_total = int(content_details.get("itemCount") or 0)

    try:
        items_resp = requests.get(
            f"{YOUTUBE_API_BASE}/playlistItems",
            params={
                "part": "snippet,contentDetails",
                "playlistId": playlist_id,
                "maxResults": MAX_PLAYLIST_VIDEOS,
                "key": api_key,
            },
            timeout=15,
        )
    except requests.RequestException as exc:
        raise PlaylistError(f"Could not fetch playlist videos: {exc}", status_code=502)

    if items_resp.status_code != 200:
        _raise_api_error(items_resp)

    items_json = items_resp.json()
    page_total = int((items_json.get("pageInfo") or {}).get("totalResults") or 0)
    original_total = max(reported_total, page_total)

    videos = []
    for index, item in enumerate(items_json.get("items") or [], start=1):
        item_snippet = item.get("snippet") or {}
        item_content = item.get("contentDetails") or {}
        vid_id = (item_content.get("videoId") or (item_snippet.get("resourceId") or {}).get("videoId") or "").strip()
        title = (item_snippet.get("title") or f"Lecture {index}").strip()
        is_available = bool(vid_id) and title.lower() not in UNAVAILABLE_TITLES
        videos.append(
            {
                "video_id": vid_id or f"unavailable-{index}",
                "title": title[:255],
                "position": index,
                "thumbnail_url": _pick_thumbnail(item_snippet.get("thumbnails")),
                "is_available": is_available,
            }
        )

    videos = videos[:MAX_PLAYLIST_VIDEOS]
    if original_total == 0:
        original_total = len(videos)

    is_capped = original_total > MAX_PLAYLIST_VIDEOS or bool(items_json.get("nextPageToken"))
    return {
        "playlist_id": playlist_id,
        "playlist_url": canonical_url,
        "title": (snippet.get("title") or "Untitled Playlist").strip()[:255],
        "thumbnail_url": _pick_thumbnail(snippet.get("thumbnails")),
        "total_videos": len(videos),
        "original_total_videos": original_total,
        "is_capped": is_capped,
        "videos": videos,
    }

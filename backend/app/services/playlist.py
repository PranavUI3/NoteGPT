import os
import re
from urllib.parse import parse_qs, urlparse
import requests

YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3"
YOUTUBE_OEMBED_URL = "https://www.youtube.com/oembed"


class PlaylistError(Exception):
    # Raised when a YouTube URL is invalid or metadata calls fail.
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def extract_video_id(video_url: str) -> str:
    # Extract a YouTube video ID from standard, short, shorts, live, or embed URLs.
    raw = (video_url or "").strip()
    if not raw:
        raise PlaylistError("Please provide a YouTube video URL.")

    parsed = urlparse(raw)
    if parsed.scheme in {"http", "https"}:
        host = (parsed.netloc or "").lower().replace("www.", "").replace("m.", "")
        path_parts = [p for p in parsed.path.split("/") if p]

        if host == "youtu.be" and path_parts:
            candidate = path_parts[0]
            if re.fullmatch(r"[A-Za-z0-9_-]{11}", candidate):
                return candidate

        if "youtube.com" in host:
            v_values = parse_qs(parsed.query).get("v")
            if v_values and re.fullmatch(r"[A-Za-z0-9_-]{11}", v_values[0].strip()):
                return v_values[0].strip()

            if len(path_parts) >= 2 and path_parts[0] in {"shorts", "embed", "live", "v"}:
                candidate = path_parts[1]
                if re.fullmatch(r"[A-Za-z0-9_-]{11}", candidate):
                    return candidate

            if "list=" in parsed.query:
                raise PlaylistError("Please paste an individual YouTube video URL (with 'v=' or youtu.be/...), not a playlist-only link.")

        raise PlaylistError("Please enter a valid YouTube video URL.")

    if re.fullmatch(r"[A-Za-z0-9_-]{11}", raw):
        return raw

    raise PlaylistError("Invalid YouTube video URL format.")


def _pick_thumbnail(thumbnails: dict | None, video_id: str) -> str:
    # Select the best available thumbnail URL or fall back to YouTube's standard thumbnail.
    if thumbnails:
        for key in ("maxres", "high", "medium", "standard", "default"):
            url = (thumbnails.get(key) or {}).get("url")
            if url:
                return url
    return f"https://img.youtube.com/vi/{video_id}/hqdefault.jpg"


def _fetch_via_oembed(canonical_url: str, video_id: str) -> dict | None:
    # Fallback metadata lookup using YouTube's public oEmbed endpoint (no API key needed).
    try:
        resp = requests.get(
            YOUTUBE_OEMBED_URL,
            params={"url": canonical_url, "format": "json"},
            timeout=10,
        )
        if resp.status_code != 200:
            return None
        data = resp.json()
        return {
            "video_id": video_id,
            "video_url": canonical_url,
            "title": (data.get("title") or f"YouTube Video ({video_id})").strip()[:255],
            "channel_title": (data.get("author_name") or "").strip() or None,
            "thumbnail_url": data.get("thumbnail_url") or f"https://img.youtube.com/vi/{video_id}/hqdefault.jpg",
        }
    except Exception:
        return None


def fetch_video_metadata(video_url: str) -> dict:
    # Fetch single-video metadata using YouTube Data API v3 with oEmbed fallback.
    video_id = extract_video_id(video_url)
    canonical_url = f"https://www.youtube.com/watch?v={video_id}"
    api_key = os.getenv("YOUTUBE_API_KEY", "").strip()

    if api_key:
        try:
            resp = requests.get(
                f"{YOUTUBE_API_BASE}/videos",
                params={"part": "snippet", "id": video_id, "key": api_key},
                timeout=12,
            )
            if resp.status_code == 200:
                items = resp.json().get("items") or []
                if not items:
                    raise PlaylistError("Video not found or is private.", status_code=404)
                snippet = items[0].get("snippet") or {}
                return {
                    "video_id": video_id,
                    "video_url": canonical_url,
                    "title": (snippet.get("title") or f"YouTube Video ({video_id})").strip()[:255],
                    "channel_title": (snippet.get("channelTitle") or "").strip() or None,
                    "thumbnail_url": _pick_thumbnail(snippet.get("thumbnails"), video_id),
                }
        except PlaylistError:
            raise
        except requests.RequestException:
            pass

    fallback = _fetch_via_oembed(canonical_url, video_id)
    if fallback:
        return fallback

    raise PlaylistError("Could not fetch video details. Make sure the video is public and the URL is valid.", status_code=404)

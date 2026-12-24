from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text
from sqlalchemy.orm import relationship
from app.database import Base


class Course(Base):
    # Stores playlist metadata, processing state, and compiled course notes.
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    playlist_id = Column(String(100), nullable=False, index=True)
    playlist_url = Column(String(500), nullable=False)
    thumbnail_url = Column(String(500), nullable=True)
    total_videos = Column(Integer, default=0, nullable=False)
    original_total_videos = Column(Integer, default=0, nullable=False)
    is_capped = Column(Boolean, default=False, nullable=False)
    status = Column(String(40), default="pending", nullable=False)
    error_message = Column(Text, nullable=True)
    combined_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    videos = relationship(
        "Video",
        back_populates="course",
        cascade="all, delete-orphan",
        order_by="Video.position",
    )

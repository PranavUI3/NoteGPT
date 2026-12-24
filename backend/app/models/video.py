from sqlalchemy import Column, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from app.database import Base


class Video(Base):
    # Stores individual lecture metadata and processing status within a course.
    __tablename__ = "videos"

    id = Column(Integer, primary_key=True, index=True)
    course_id = Column(Integer, ForeignKey("courses.id", ondelete="CASCADE"), nullable=False, index=True)
    video_id = Column(String(64), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    position = Column(Integer, nullable=False)
    thumbnail_url = Column(String(500), nullable=True)
    status = Column(String(40), default="pending", nullable=False)
    error_message = Column(Text, nullable=True)

    course = relationship("Course", back_populates="videos")
    transcript = relationship(
        "Transcript",
        back_populates="video",
        uselist=False,
        cascade="all, delete-orphan",
    )
    note = relationship(
        "Note",
        back_populates="video",
        uselist=False,
        cascade="all, delete-orphan",
    )

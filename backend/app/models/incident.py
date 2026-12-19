"""SQLAlchemy ORM models for incidents, feedback outcomes, local memory fallback, and settings."""

from datetime import datetime, timezone
from typing import List

from sqlalchemy import JSON, Boolean, DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database.connection import Base


def utc_now() -> datetime:
    """Return timezone-aware UTC timestamp."""
    return datetime.now(timezone.utc)


class Incident(Base):
    """Production or synthetic incident record stored in SQLite/SQL."""

    __tablename__ = "incidents"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    incident_id: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    team_name: Mapped[str] = mapped_column(String(128), nullable=False, default="Core Infrastructure SRE")
    service: Mapped[str] = mapped_column(String(128), index=True, nullable=False)
    severity: Mapped[str] = mapped_column(String(32), index=True, nullable=False, default="high")
    status: Mapped[str] = mapped_column(String(32), index=True, nullable=False, default="active")
    alert_text: Mapped[str] = mapped_column(Text, nullable=False)
    symptoms: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    root_cause: Mapped[str] = mapped_column(Text, nullable=False, default="")
    troubleshooting_attempts: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    successful_fixes: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    failed_fixes: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    resolution: Mapped[str] = mapped_column(Text, nullable=False, default="")
    lessons_learned: Mapped[str] = mapped_column(Text, nullable=False, default="")
    is_synthetic: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    memory_synced: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    memory_provider: Mapped[str] = mapped_column(String(64), nullable=False, default="none")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utc_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now)


class FeedbackRecord(Base):
    """Engineer feedback linking a recommended fix to a worked/failed outcome."""

    __tablename__ = "feedback_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    incident_id: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    fix_title: Mapped[str] = mapped_column(String(256), nullable=False)
    outcome: Mapped[str] = mapped_column(String(32), nullable=False)  # "worked" or "failed"
    engineer_notes: Mapped[str] = mapped_column(Text, nullable=False, default="")
    memory_retained: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    memory_provider: Mapped[str] = mapped_column(String(64), nullable=False, default="none")
    memory_error: Mapped[str] = mapped_column(Text, nullable=False, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utc_now)


class MemoryFallbackEntry(Base):
    """Local development memory store used ONLY when Hindsight Cloud is unconfigured or unavailable."""

    __tablename__ = "memory_fallback_entries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    bank_id: Mapped[str] = mapped_column(String(128), index=True, nullable=False)
    incident_id: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    context: Mapped[str] = mapped_column(String(128), nullable=False, default="incident")
    tags: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utc_now)

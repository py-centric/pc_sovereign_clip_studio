"""
Port interfaces (driver and driven) for pc_sovereign_clip_studio.

Hexagonal Architecture: Ports define contracts, adapters implement them.
"""

from __future__ import annotations

import builtins
from abc import ABC, abstractmethod
from typing import Any

from .domain import (
    CalmModeConfig,
    CaptionStyle,
    ClipManifest,
    CropWindow,
    Job,
    JobStatus,
    ViralityAxes,
    WordSegment,
)


class Transcriber(ABC):
    """Port: Transcribe audio/video to word-level segments."""

    @abstractmethod
    def transcribe(self, media_path: str, language: str | None = None) -> list[WordSegment]:
        """Transcribe media file to word segments."""
        ...

    @abstractmethod
    def get_supported_languages(self) -> list[str]:
        """Return list of supported language codes."""
        ...


class Cropper(ABC):
    """Port: Compute 9:16 crop windows from face detection."""

    @abstractmethod
    def detect_faces(self, video_path: str, sample_rate: int = 5) -> list[list[dict[str, float]]]:
        """Detect faces per frame. Returns list of [frame_idx, {x, y, w, h, conf}]."""
        ...

    @abstractmethod
    def plan_crop_trajectory(
        self,
        face_detections: list[list[dict[str, float]]],
        video_width: int,
        video_height: int,
        fps: float,
    ) -> list[CropWindow]:
        """Plan Kalman-smoothed 9:16 crop trajectory from face detections."""
        ...

    @abstractmethod
    def build_filtergraph(self, crop_windows: list[CropWindow], fps: float) -> str:
        """Build FFmpeg filtergraph for crop trajectory."""
        ...


class ViralityScorer(ABC):
    """Port: Score clip virality on 4 axes (hook, engagement, value, shareability)."""

    @abstractmethod
    def score(
        self,
        transcript: list[WordSegment],
        metadata: dict[str, Any],
    ) -> ViralityAxes:
        """Score virality from transcript and metadata."""
        ...

    @abstractmethod
    def get_model_info(self) -> dict[str, Any]:
        """Return model information (name, version, etc.)."""
        ...


class CaptionRenderer(ABC):
    """Port: Render captions to ASS/SSA format and burn into video."""

    @abstractmethod
    def render_ass(
        self,
        segments: list[WordSegment],
        style: CaptionStyle,
        calm_mode: CalmModeConfig | None = None,
        video_width: int = 1080,
        video_height: int = 1920,
    ) -> str:
        """Render word segments to ASS subtitle format."""
        ...

    @abstractmethod
    def burn_captions(
        self,
        video_path: str,
        ass_path: str,
        output_path: str,
    ) -> None:
        """Burn ASS captions into video using FFmpeg."""
        ...


class VideoProcessor(ABC):
    """Port: Video processing operations (extract audio, crop, burn)."""

    @abstractmethod
    def extract_audio(self, video_path: str, output_path: str, sample_rate: int = 16000) -> None:
        """Extract audio from video for transcription."""
        ...

    @abstractmethod
    def get_video_info(self, video_path: str) -> dict[str, Any]:
        """Get video metadata (width, height, fps, duration, codec)."""
        ...

    @abstractmethod
    def crop_video(
        self,
        input_path: str,
        output_path: str,
        filtergraph: str,
    ) -> None:
        """Apply crop filtergraph to video."""
        ...

    @abstractmethod
    def concat_videos(self, input_paths: list[str], output_path: str) -> None:
        """Concatenate multiple videos."""
        ...


class JobStore(ABC):
    """Port: Persistent job storage with encrypted PII."""

    @abstractmethod
    def create(self, job: Job) -> Job:
        """Create new job."""
        ...

    @abstractmethod
    def get(self, job_id: str) -> Job | None:
        """Get job by ID."""
        ...

    @abstractmethod
    def update(self, job: Job) -> Job:
        """Update existing job."""
        ...

    @abstractmethod
    def list(self, status: JobStatus | None = None, limit: int = 100) -> builtins.list[Job]:
        """List jobs, optionally filtered by status."""
        ...

    @abstractmethod
    def delete(self, job_id: str) -> bool:
        """Delete job by ID. Returns True if deleted."""
        ...


class ReviewApp(ABC):
    """Port: Static HTML5 review UI exporter."""

    @abstractmethod
    def emit(self, manifest: ClipManifest, output_dir: str) -> str:
        """Emit static review UI for clip manifest. Returns index.html path."""
        ...

    @abstractmethod
    def build_assets(self, output_dir: str) -> None:
        """Build static assets (JS, CSS) for review UI."""
        ...
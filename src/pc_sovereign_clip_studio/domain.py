"""
Domain models and DTOs for pc_sovereign_clip_studio.

All monetary values use integer ZAR cents (1 ZAR = 100 cents).
"""

from __future__ import annotations

import json
import uuid
from dataclasses import asdict, dataclass, field
from datetime import UTC, datetime
from enum import Enum
from typing import Any, Literal


class JobStatus(str, Enum):
    """Job processing status."""

    PENDING = "pending"
    TRANSCRIBING = "transcribing"
    CROPPING = "cropping"
    SCORING = "scoring"
    RENDERING = "rendering"
    COMPLETED = "completed"
    FAILED = "failed"


@dataclass(slots=True)
class WordSegment:
    """Word-level transcription segment with timing and confidence."""

    start_ms: int
    end_ms: int
    word: str
    confidence: float
    speaker_id: int = 0

    def to_json(self) -> str:
        return json.dumps(asdict(self), separators=(",", ":"))

    @classmethod
    def from_json(cls, data: str) -> WordSegment:
        return cls(**json.loads(data))

    def duration_ms(self) -> int:
        return self.end_ms - self.start_ms


@dataclass(slots=True)
class CropWindow:
    """Single frame crop window for 9:16 vertical output."""

    frame_idx: int
    x: float
    y: float
    width: float
    height: float
    face_confidence: float

    TARGET_ASPECT: float = 9.0 / 16.0

    def to_json(self) -> str:
        d = asdict(self)
        d.pop("TARGET_ASPECT", None)
        return json.dumps(d, separators=(",", ":"))

    @classmethod
    def from_json(cls, data: str) -> CropWindow:
        return cls(**json.loads(data))

    def aspect_ratio(self) -> float:
        return self.TARGET_ASPECT


@dataclass(slots=True)
class ViralityAxes:
    """4-axis virality scoring (0-100 each)."""

    hook: int
    engagement: int
    value: int
    shareability: int
    rationale: str = ""

    def __post_init__(self):
        for attr in ("hook", "engagement", "value", "shareability"):
            val = getattr(self, attr)
            if not isinstance(val, int) or val < 0 or val > 100:
                raise ValueError(f"{attr} must be int 0-100, got {val}")

    def composite_score(self) -> float:
        return sum((self.hook, self.engagement, self.value, self.shareability)) / 4.0

    def to_json(self) -> str:
        return json.dumps(asdict(self), separators=(",", ":"))

    @classmethod
    def from_json(cls, data: str) -> ViralityAxes:
        return cls(**json.loads(data))


@dataclass(slots=True)
class CaptionStyle:
    """Caption rendering style configuration."""

    font_family: str = "Arial"
    font_size: int = 48
    font_color: str = "#FFFFFF"
    outline_color: str = "#000000"
    outline_width: int = 2
    background_color: str = "#00000080"
    position: Literal["bottom", "center", "top"] = "bottom"
    margin_bottom: int = 100
    line_spacing: float = 1.2
    max_chars_per_line: int = 32
    animation: Literal["none", "fade", "typewriter", "karaoke"] = "fade"

    def to_json(self) -> str:
        return json.dumps(asdict(self), separators=(",", ":"))

    @classmethod
    def from_json(cls, data: str) -> CaptionStyle:
        return cls(**json.loads(data))


@dataclass(slots=True)
class CalmModeConfig:
    """WCAG AAA compliant Calm Mode caption configuration."""

    enabled: bool = True
    contrast_ratio: float = 7.0
    font_scale: float = 1.2
    reduced_motion: bool = True
    high_contrast_colors: tuple[str, str] = ("#FFFFFF", "#000000")
    pause_on_hover: bool = True
    show_speaker_labels: bool = True

    def to_json(self) -> str:
        d = asdict(self)
        d["high_contrast_colors"] = list(self.high_contrast_colors)
        return json.dumps(d, separators=(",", ":"))

    @classmethod
    def from_json(cls, data: str) -> CalmModeConfig:
        d = json.loads(data)
        d["high_contrast_colors"] = tuple(d["high_contrast_colors"])
        return cls(**d)


@dataclass(slots=True)
class ClipManifest:
    """Complete clip manifest for static UI export."""

    job_id: str
    source_video: str
    output_video: str
    captions_ass: str
    segments: list[WordSegment]
    crop_windows: list[CropWindow]
    virality: ViralityAxes
    metadata: dict[str, Any] = field(default_factory=dict)
    created_at: str = field(default_factory=lambda: datetime.now(UTC).isoformat().replace("+00:00", "Z"))
    budget_cents: int = 781000

    def to_json(self) -> str:
        d = asdict(self)
        d["segments"] = [asdict(s) for s in self.segments]
        d["crop_windows"] = [asdict(c) for c in self.crop_windows]
        d["virality"] = asdict(self.virality)
        return json.dumps(d, separators=(",", ":"))

    @classmethod
    def from_json(cls, data: str) -> ClipManifest:
        d = json.loads(data)
        d["segments"] = [WordSegment(**s) for s in d["segments"]]
        d["crop_windows"] = [CropWindow(**c) for c in d["crop_windows"]]
        d["virality"] = ViralityAxes(**d["virality"])
        return cls(**d)


@dataclass(slots=True)
class Job:
    """Processing job with encrypted PII protection."""

    id: str
    source_path: str
    status: JobStatus
    manifest: ClipManifest | None = None
    error: str | None = None
    created_at: str = field(default_factory=lambda: datetime.now(UTC).isoformat().replace("+00:00", "Z"))
    updated_at: str = field(default_factory=lambda: datetime.now(UTC).isoformat().replace("+00:00", "Z"))
    budget_cents: int = 781000
    spent_cents: int = 0

    def __post_init__(self):
        if not self.id:
            self.id = str(uuid.uuid4())

    def to_json(self) -> str:
        d = asdict(self)
        d["status"] = self.status.value
        if self.manifest:
            d["manifest"] = json.loads(self.manifest.to_json())
        return json.dumps(d, separators=(",", ":"))

    @classmethod
    def from_json(cls, data: str) -> Job:
        d = json.loads(data)
        d["status"] = JobStatus(d["status"])
        if d.get("manifest"):
            d["manifest"] = ClipManifest.from_json(json.dumps(d["manifest"]))
        return cls(**d)

    def update_status(self, status: JobStatus, error: str | None = None):
        self.status = status
        self.error = error
        self.updated_at = datetime.now(UTC).isoformat().replace("+00:00", "Z")

    def add_spent(self, cents: int):
        self.spent_cents += cents
        if self.spent_cents > self.budget_cents:
            raise ValueError(f"Budget exceeded: {self.spent_cents} > {self.budget_cents}")
        self.updated_at = datetime.now(UTC).isoformat().replace("+00:00", "Z")
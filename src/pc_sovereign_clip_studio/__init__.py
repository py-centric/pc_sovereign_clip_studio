"""
pc_sovereign_clip_studio - PyCentric Sovereign 9:16 AI Video Clip Studio.

A fully sovereign, zero-cloud AI video clip studio that transforms 16:9 source videos
into 9:16 vertical shorts with word-level synchronized captions, face-centered smart
cropping, 4-axis virality scoring, and WCAG AAA compliant "Calm Mode" captions.
"""

__version__ = "1.0.0"
__author__ = "PyCentric (Pty) Ltd"
__license__ = "MIT"

from .adapters import (
    StdlibCaptionRenderer,
    StdlibCropper,
    StdlibJobStore,
    StdlibTranscriber,
    StdlibVideoProcessor,
    StdlibViralityScorer,
)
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
from .ports import (
    CaptionRenderer,
    Cropper,
    JobStore,
    Transcriber,
    VideoProcessor,
    ViralityScorer,
)

__all__ = [
    "CalmModeConfig",
    "CaptionRenderer",
    "CaptionStyle",
    "ClipManifest",
    "CropWindow",
    "Cropper",
    "Job",
    "JobStatus",
    "JobStore",
    "StdlibCaptionRenderer",
    "StdlibCropper",
    "StdlibJobStore",
    "StdlibTranscriber",
    "StdlibVideoProcessor",
    "StdlibViralityScorer",
    "Transcriber",
    "VideoProcessor",
    "ViralityAxes",
    "ViralityScorer",
    "WordSegment",
]
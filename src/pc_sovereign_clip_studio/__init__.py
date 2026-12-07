"""
pc_sovereign_clip_studio - PyCentric Sovereign 9:16 AI Video Clip Studio.

A fully sovereign, zero-cloud AI video clip studio that transforms 16:9 source videos
into 9:16 vertical shorts with word-level synchronized captions, face-centered smart
cropping, 4-axis virality scoring, and WCAG AAA compliant "Calm Mode" captions.
"""

__version__ = "0.1.0"
__author__ = "PyCentric (Pty) Ltd"
__license__ = "MIT"

from .domain import (
    WordSegment,
    CropWindow,
    ViralityAxes,
    ClipManifest,
    CaptionStyle,
    CalmModeConfig,
    Job,
    JobStatus,
)
from .ports import (
    Transcriber,
    Cropper,
    ViralityScorer,
    CaptionRenderer,
    JobStore,
    VideoProcessor,
)
from .adapters import (
    StdlibTranscriber,
    StdlibCropper,
    StdlibViralityScorer,
    StdlibCaptionRenderer,
    StdlibJobStore,
    StdlibVideoProcessor,
)

__all__ = [
    "WordSegment",
    "CropWindow",
    "ViralityAxes",
    "ClipManifest",
    "CaptionStyle",
    "CalmModeConfig",
    "Job",
    "JobStatus",
    "Transcriber",
    "Cropper",
    "ViralityScorer",
    "CaptionRenderer",
    "JobStore",
    "VideoProcessor",
    "StdlibTranscriber",
    "StdlibCropper",
    "StdlibViralityScorer",
    "StdlibCaptionRenderer",
    "StdlibJobStore",
    "StdlibVideoProcessor",
]
# pc_sovereign_clip_studio

**PyCentric Sovereign 9:16 AI Video Clip Studio** - A fully sovereign, zero-cloud AI video clip studio that transforms 16:9 source videos into 9:16 vertical shorts with word-level synchronized captions, face-centered smart cropping, 4-axis virality scoring, and WCAG AAA compliant "Calm Mode" captions.

## Features

- **Zero-Cloud Architecture**: All processing runs locally on your workstation
- **Word-Level Transcription**: Faster-Whisper integration with JSON output
- **Smart 9:16 Cropping**: Kalman-smoothed face-centered crop trajectory planner
- **4-Axis Virality Scoring**: Hook, Engagement, Value, Shareability (0-100)
- **WCAG AAA Calm Mode**: High contrast, reduced motion, pause-on-hover captions
- **Static Review UI**: Zero-CDN HTML5 export for Afrihost Tier-0 hosting (R49/mo)
- **Encrypted Storage**: SQLite + Fernet encryption for PII protection
- **Budget Control**: Integer ZAR cents tracking (R7,810/mo ceiling = 781,000 cents)

## Quick Start

```bash
# Install dependencies
uv sync --all-extras --dev

# Run tests
uv run pytest --cov=src --cov-branch --cov-report=term-missing --cov-fail-under=90

# Lint
uv run ruff check .

# Transcribe a video
uv run pc_sovereign_clip_studio transcribe input.mp4

# Full pipeline (transcribe -> crop -> score -> render -> review)
uv run pc_sovereign_clip_studio pipeline input.mp4 output_dir
```

## Architecture

```
src/pc_sovereign_clip_studio/
├── __init__.py          # Package exports
├── domain.py            # Domain models (WordSegment, CropWindow, ViralityAxes, etc.)
├── ports.py             # Hexagonal Architecture port interfaces
├── adapters.py          # Stdlib-only implementations
├── cli.py               # CLI commands
└── web/index.html       # Static review UI template
```

### Hexagonal Architecture

**Driver Ports (Primary Actors):**
- `CLI Port` - `transcribe`, `crop`, `score`, `render`, `review-emit`, `pipeline`
- `Static UI Port` - `ReviewApp.emit()` exports zero-CDN HTML5 review page

**Driven Ports (Secondary Actors):**
- `Transcriber` - Audio to word segments
- `Cropper` - Face detection + Kalman-smoothed 9:16 crop trajectory
- `ViralityScorer` - 4-axis scoring via local LLM (Ollama) or heuristics
- `CaptionRenderer` - ASS/SSA generation + FFmpeg burn-in
- `VideoProcessor` - FFmpeg wrapper (extract, crop, concat)
- `JobStore` - SQLite + Fernet encrypted PII, blind SHA-256 index

## CLI Commands

```bash
# Transcribe video to word segments
pc_sovereign_clip_studio transcribe <video_path> [language]

# Detect faces and plan 9:16 crop trajectory
pc_sovereign_clip_studio crop <video_path> [sample_rate]

# Score virality from transcript
pc_sovereign_clip_studio score <transcript_json> [metadata_json]

# Render captions and burn into video
pc_sovereign_clip_studio render <video_path> <transcript_json> <output_path> [style_json] [calm_json]

# Emit static review UI
pc_sovereign_clip_studio review-emit <manifest_json> <output_dir>

# Full all-in-one pipeline
pc_sovereign_clip_studio pipeline <video_path> <output_dir> [job_id]
```

## Data Models

### WordSegment
```json
{
  "start_ms": 1234,
  "end_ms": 1567,
  "word": "hello",
  "confidence": 0.98,
  "speaker_id": 0
}
```

### CropWindow
```json
{
  "frame_idx": 42,
  "x": 0.12,
  "y": 0.05,
  "width": 0.5625,
  "height": 1.0,
  "face_confidence": 0.91
}
```

### ViralityAxes (4-axis, 0-100)
```json
{
  "hook": 87,
  "engagement": 72,
  "value": 65,
  "shareability": 78,
  "rationale": "Strong opening visual + emotional arc..."
}
```

### ClipManifest
Complete export for static review UI containing all processing results.

## Configuration

Environment variables:
- `WHISPER_CPP` - Path to whisper.cpp binary (default: `whisper-cpp`)
- `OLLAMA_URL` - Ollama API endpoint (default: `http://localhost:11434`)
- `FERNET_KEY` - 32-byte base64 encryption key for JobStore

## Budget Model

All monetary values use **integer ZAR cents** (1 ZAR = 100 cents).

| Item | Cost (cents) |
|------|-------------|
| Monthly ceiling | 781,000 (R7,810) |
| Transcription | ~1,000 per minute |
| Cropping | ~2,000 per minute |
| Virality scoring | ~500 per clip |
| Caption rendering | ~3,000 per minute |

## Static Review UI

The `review-emit` command generates a zero-dependency HTML5 page with:
- Video player with caption sync
- Virality radar (4-axis meters)
- Interactive caption timeline (click to seek)
- Real-time crop trajectory visualization
- WCAG AAA compliant (reduced motion, high contrast)

Deploy the output directory to Afrihost Tier-0 static hosting (R49/mo).

## Testing

```bash
# Run full test suite with coverage
uv run pytest --cov=src --cov-branch --cov-report=term-missing --cov-fail-under=90

# Fast test run
uv run pytest -q

# Lint
uv run ruff check .
```

## License

MIT License - Copyright (c) 2026 PyCentric (Pty) Ltd
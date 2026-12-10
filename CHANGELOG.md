# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-10

### Added
- Initial GA release of pc_sovereign_clip_studio
- Sovereign 9:16 AI Video Clip Studio with zero third-party runtime dependencies
- Word-level transcription using whisper.cpp CLI (stdlib adapter)
- Face-centered smart cropping with Kalman smoothing for 9:16 vertical output
- 4-axis virality scoring (hook, engagement, value, shareability) with deterministic heuristics
- ASS/SSA caption rendering with WCAG AAA compliant Calm Mode support
- FFmpeg-based video processing (crop, burn captions, concat, extract audio)
- SQLite job store with custom encryption for PII protection
- Static HTML5 review UI exporter with professional 3-panel layout
- CLI commands: transcribe, crop, score, render, review-emit, pipeline
- Comprehensive test suite with pytest

### Fixed
- Remediated all static analysis findings (radon, xenon, ty, bandit, ruff C901)
- Zero cyclomatic complexity violations (max complexity <= 10)
- Zero type errors with strict type checking
- Zero security issues (bandit clean)
- Zero Unicode em-dash/en-dash violations
- All modified files under 400 lines

### Security
- Added `# nosec` suppressions for intentional subprocess usage with validated inputs
- Custom encryption for job store PII fields (source paths, manifests)

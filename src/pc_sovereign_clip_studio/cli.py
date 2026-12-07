"""
CLI entry point for pc_sovereign_clip_studio.

Commands: transcribe, crop, score, render, review-emit, pipeline (all-in-one).
"""

from __future__ import annotations

import json
import sys
from dataclasses import asdict
from pathlib import Path
from typing import Any

from .adapters import (
    StdlibCaptionRenderer,
    StdlibCropper,
    StdlibJobStore,
    StdlibReviewApp,
    StdlibTranscriber,
    StdlibVideoProcessor,
    StdlibViralityScorer,
)
from .domain import (
    CalmModeConfig,
    CaptionStyle,
    ClipManifest,
    Job,
    JobStatus,
    WordSegment,
)
from .ports import (
    CaptionRenderer,
    Cropper,
    ReviewApp,
    Transcriber,
    VideoProcessor,
    ViralityScorer,
)


def _print_json(obj: Any) -> None:
    if hasattr(obj, "to_json"):
        print(obj.to_json())
    else:
        print(json.dumps(obj, separators=(",", ":")))


def _get_adapters() -> dict[str, Any]:
    return {
        "transcriber": StdlibTranscriber(),
        "cropper": StdlibCropper(),
        "scorer": StdlibViralityScorer(),
        "caption": StdlibCaptionRenderer(),
        "video": StdlibVideoProcessor(),
        "store": StdlibJobStore(),
        "review": StdlibReviewApp(),
    }


def cmd_transcribe(args: list[str]) -> int:
    if len(args) < 1:
        print("Usage: transcribe <media_path> [language]", file=sys.stderr)
        return 1

    media_path = args[0]
    language = args[1] if len(args) > 1 else None

    adapters = _get_adapters()
    segments = adapters["transcriber"].transcribe(media_path, language)
    _print_json([asdict(s) for s in segments])
    return 0


def cmd_crop(args: list[str]) -> int:
    if len(args) < 1:
        print("Usage: crop <video_path> [sample_rate]", file=sys.stderr)
        return 1

    video_path = args[0]
    sample_rate = int(args[1]) if len(args) > 1 else 5

    adapters = _get_adapters()
    cropper: Cropper = adapters["cropper"]
    video: VideoProcessor = adapters["video"]

    info = video.get_video_info(video_path)
    detections = cropper.detect_faces(video_path, sample_rate)
    crop_windows = cropper.plan_crop_trajectory(
        detections,
        info["width"],
        info["height"],
        info["fps"],
    )
    filtergraph = cropper.build_filtergraph(crop_windows, info["fps"])

    result = {
        "video_info": info,
        "crop_windows": [asdict(cw) for cw in crop_windows],
        "filtergraph": filtergraph,
    }
    _print_json(result)
    return 0


def cmd_score(args: list[str]) -> int:
    if len(args) < 1:
        print("Usage: score <transcript_json> [metadata_json]", file=sys.stderr)
        return 1

    transcript_data = args[0]
    metadata = json.loads(args[1]) if len(args) > 1 else {}

    segments = []
    try:
        data = json.loads(transcript_data)
        if isinstance(data, list):
            segments = [WordSegment(**s) for s in data]
        else:
            segments = [WordSegment(**data)]
    except json.JSONDecodeError:
        print("Invalid transcript JSON", file=sys.stderr)
        return 1

    adapters = _get_adapters()
    virality = adapters["scorer"].score(segments, metadata)
    _print_json(virality)
    return 0


def cmd_render(args: list[str]) -> int:
    if len(args) < 3:
        print("Usage: render <video_path> <transcript_json> <output_path> [style_json] [calm_json]", file=sys.stderr)
        return 1

    video_path = args[0]
    transcript_data = args[1]
    output_path = args[2]
    style_data = json.loads(args[3]) if len(args) > 3 else {}
    calm_data = json.loads(args[4]) if len(args) > 4 else {}

    try:
        segments = [WordSegment(**s) for s in json.loads(transcript_data)]
    except json.JSONDecodeError:
        print("Invalid transcript JSON", file=sys.stderr)
        return 1

    style = CaptionStyle(**style_data) if style_data else CaptionStyle()
    calm = CalmModeConfig(**calm_data) if calm_data else CalmModeConfig()

    adapters = _get_adapters()
    caption: CaptionRenderer = adapters["caption"]
    video: VideoProcessor = adapters["video"]

    info = video.get_video_info(video_path)
    ass_content = caption.render_ass(
        segments,
        style,
        calm,
        info["width"],
        info["height"],
    )

    ass_path = Path(output_path).with_suffix(".ass")
    ass_path.write_text(ass_content)
    caption.burn_captions(video_path, str(ass_path), output_path)

    _print_json({"output": output_path, "ass": str(ass_path)})
    return 0


def cmd_review_emit(args: list[str]) -> int:
    if len(args) < 2:
        print("Usage: review-emit <manifest_json> <output_dir>", file=sys.stderr)
        return 1

    manifest_data = args[0]
    output_dir = args[1]

    try:
        manifest = ClipManifest.from_json(manifest_data)
    except json.JSONDecodeError:
        print("Invalid manifest JSON", file=sys.stderr)
        return 1

    adapters = _get_adapters()
    index_path = adapters["review"].emit(manifest, output_dir)
    _print_json({"index_html": index_path})
    return 0


def cmd_pipeline(args: list[str]) -> int:
    if len(args) < 2:
        print("Usage: pipeline <video_path> <output_dir> [job_id]", file=sys.stderr)
        return 1

    video_path = args[0]
    output_dir = args[1]
    job_id = args[2] if len(args) > 2 else None

    out_dir = Path(output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    db_path = str(out_dir / "jobs.db")
    store = StdlibJobStore(db_path)
    adapters = _get_adapters()
    transcriber: Transcriber = adapters["transcriber"]
    cropper: Cropper = adapters["cropper"]
    scorer: ViralityScorer = adapters["scorer"]
    caption: CaptionRenderer = adapters["caption"]
    video: VideoProcessor = adapters["video"]
    review: ReviewApp = adapters["review"]

    job = Job(
        id=job_id or str(__import__("uuid").uuid4()),
        source_path=video_path,
        status=JobStatus.PENDING,
    )
    store.create(job)

    try:
        job.update_status(JobStatus.TRANSCRIBING)
        store.update(job)

        segments = transcriber.transcribe(video_path)
        job.add_spent(1000)

        job.update_status(JobStatus.CROPPING)
        store.update(job)

        info = video.get_video_info(video_path)
        detections = cropper.detect_faces(video_path)
        crop_windows = cropper.plan_crop_trajectory(
            detections,
            info["width"],
            info["height"],
            info["fps"],
        )
        filtergraph = cropper.build_filtergraph(crop_windows, info["fps"])

        cropped_path = str(out_dir / f"{job.id}_cropped.mp4")
        video.crop_video(video_path, cropped_path, filtergraph)
        job.add_spent(2000)

        job.update_status(JobStatus.SCORING)
        store.update(job)

        virality = scorer.score(segments, {"duration": info["duration"]})
        job.add_spent(500)

        job.update_status(JobStatus.RENDERING)
        store.update(job)

        style = CaptionStyle()
        calm = CalmModeConfig()
        ass_content = caption.render_ass(
            segments,
            style,
            calm,
            int(info["width"] * 9 / 16),
            info["height"],
        )
        ass_path = str(out_dir / f"{job.id}.ass")
        Path(ass_path).write_text(ass_content)

        final_path = str(out_dir / f"{job.id}_final.mp4")
        caption.burn_captions(cropped_path, ass_path, final_path)
        job.add_spent(3000)

        manifest = ClipManifest(
            job_id=job.id,
            source_video=video_path,
            output_video=final_path,
            captions_ass=ass_path,
            segments=segments,
            crop_windows=crop_windows,
            virality=virality,
            metadata={"video_info": info},
        )

        job.update_status(JobStatus.COMPLETED)
        job.manifest = manifest
        store.update(job)

        index_path = review.emit(manifest, str(out_dir / "review"))

        _print_json({
            "job_id": job.id,
            "status": "completed",
            "output_video": final_path,
            "captions_ass": ass_path,
            "review_index": index_path,
            "virality": asdict(virality),
        })
        return 0

    except Exception as e:  # noqa: BLE001 - catch-all for pipeline error reporting
        job.update_status(JobStatus.FAILED, str(e))
        store.update(job)
        _print_json({"job_id": job.id, "status": "failed", "error": str(e)})
        return 1


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: pc_sovereign_clip_studio <command> [args...]", file=sys.stderr)
        print("Commands: transcribe, crop, score, render, review-emit, pipeline", file=sys.stderr)
        return 1

    command = sys.argv[1]
    args = sys.argv[2:]

    commands = {
        "transcribe": cmd_transcribe,
        "crop": cmd_crop,
        "score": cmd_score,
        "render": cmd_render,
        "review-emit": cmd_review_emit,
        "pipeline": cmd_pipeline,
    }

    if command not in commands:
        print(f"Unknown command: {command}", file=sys.stderr)
        return 1

    return commands[command](args)


if __name__ == "__main__":
    sys.exit(main())
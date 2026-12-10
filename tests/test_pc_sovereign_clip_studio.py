"""
Comprehensive pytest suite for pc_sovereign_clip_studio.

Tests all domain models, ports, adapters, and CLI commands.
Target: >=90% branch coverage.
"""

from __future__ import annotations

import json
import tempfile
from pathlib import Path

import pytest

from pc_sovereign_clip_studio.adapters import (
    StdlibCaptionRenderer,
    StdlibCropper,
    StdlibJobStore,
    StdlibReviewApp,
    StdlibTranscriber,
    StdlibVideoProcessor,
    StdlibViralityScorer,
)
from pc_sovereign_clip_studio.domain import (
    CalmModeConfig,
    CaptionStyle,
    ClipManifest,
    CropWindow,
    Job,
    JobStatus,
    ViralityAxes,
    WordSegment,
)


class TestWordSegment:
    def test_create(self):
        seg = WordSegment(1000, 1500, "hello", 0.95, 0)
        assert seg.start_ms == 1000
        assert seg.end_ms == 1500
        assert seg.word == "hello"
        assert seg.confidence == 0.95
        assert seg.speaker_id == 0

    def test_duration_ms(self):
        seg = WordSegment(1000, 1500, "hello", 0.95)
        assert seg.duration_ms() == 500

    def test_json_roundtrip(self):
        seg = WordSegment(1000, 1500, "hello", 0.95, 1)
        json_str = seg.to_json()
        seg2 = WordSegment.from_json(json_str)
        assert seg.start_ms == seg2.start_ms
        assert seg.word == seg2.word
        assert seg.speaker_id == seg2.speaker_id

    def test_default_speaker_id(self):
        seg = WordSegment(0, 100, "test", 1.0)
        assert seg.speaker_id == 0


class TestCropWindow:
    def test_create(self):
        cw = CropWindow(42, 0.1, 0.2, 0.5, 0.8, 0.9)
        assert cw.frame_idx == 42
        assert cw.x == 0.1
        assert cw.y == 0.2
        assert cw.width == 0.5
        assert cw.height == 0.8
        assert cw.face_confidence == 0.9

    def test_aspect_ratio(self):
        cw = CropWindow(0, 0, 0, 9, 16, 1.0)
        assert abs(cw.aspect_ratio() - (9/16)) < 0.001

    def test_json_roundtrip(self):
        cw = CropWindow(1, 0.1, 0.2, 0.5625, 1.0, 0.91)
        json_str = cw.to_json()
        cw2 = CropWindow.from_json(json_str)
        assert cw.frame_idx == cw2.frame_idx
        assert cw.x == cw2.x
        assert cw.face_confidence == cw2.face_confidence


class TestViralityAxes:
    def test_valid_scores(self):
        v = ViralityAxes(87, 72, 65, 78, "Strong opening")
        assert v.hook == 87
        assert v.engagement == 72
        assert v.value == 65
        assert v.shareability == 78

    def test_invalid_score_raises(self):
        with pytest.raises(ValueError):
            ViralityAxes(101, 50, 50, 50)
        with pytest.raises(ValueError):
            ViralityAxes(-1, 50, 50, 50)
        with pytest.raises(ValueError):
            ViralityAxes(50, 101, 50, 50)
        with pytest.raises(ValueError):
            ViralityAxes(50, 50, -1, 50)
        with pytest.raises(ValueError):
            ViralityAxes(50, 50, 50, 101)

    def test_composite_score(self):
        v = ViralityAxes(80, 80, 80, 80)
        assert v.composite_score() == 80.0
        v2 = ViralityAxes(100, 0, 100, 0)
        assert v2.composite_score() == 50.0

    def test_json_roundtrip(self):
        v = ViralityAxes(10, 20, 30, 40, "test")
        json_str = v.to_json()
        v2 = ViralityAxes.from_json(json_str)
        assert v.hook == v2.hook
        assert v.rationale == v2.rationale


class TestCaptionStyle:
    def test_defaults(self):
        s = CaptionStyle()
        assert s.font_family == "Arial"
        assert s.font_size == 48
        assert s.animation == "fade"

    def test_custom_values(self):
        s = CaptionStyle(font_size=60, animation="karaoke", position="top")
        assert s.font_size == 60
        assert s.animation == "karaoke"
        assert s.position == "top"

    def test_json_roundtrip(self):
        s = CaptionStyle(font_size=72, font_color="#FF0000")
        json_str = s.to_json()
        s2 = CaptionStyle.from_json(json_str)
        assert s.font_size == s2.font_size
        assert s.font_color == s2.font_color


class TestCalmModeConfig:
    def test_defaults(self):
        c = CalmModeConfig()
        assert c.enabled is True
        assert c.contrast_ratio == 7.0
        assert c.reduced_motion is True

    def test_json_roundtrip(self):
        c = CalmModeConfig(enabled=False, font_scale=1.5)
        json_str = c.to_json()
        c2 = CalmModeConfig.from_json(json_str)
        assert c.enabled == c2.enabled
        assert c.font_scale == c2.font_scale
        assert c.high_contrast_colors == c2.high_contrast_colors


class TestClipManifest:
    def test_create(self):
        seg = WordSegment(0, 1000, "test", 1.0)
        cw = CropWindow(0, 0, 0, 0.5625, 1.0, 0.9)
        v = ViralityAxes(50, 50, 50, 50)
        m = ClipManifest(
            job_id="test-123",
            source_video="/in.mp4",
            output_video="/out.mp4",
            captions_ass="/out.ass",
            segments=[seg],
            crop_windows=[cw],
            virality=v,
        )
        assert m.job_id == "test-123"
        assert len(m.segments) == 1
        assert m.budget_cents == 781000

    def test_json_roundtrip(self):
        seg = WordSegment(0, 1000, "test", 1.0)
        cw = CropWindow(0, 0, 0, 0.5625, 1.0, 0.9)
        v = ViralityAxes(50, 50, 50, 50)
        m = ClipManifest(
            job_id="test-123",
            source_video="/in.mp4",
            output_video="/out.mp4",
            captions_ass="/out.ass",
            segments=[seg],
            crop_windows=[cw],
            virality=v,
        )
        json_str = m.to_json()
        m2 = ClipManifest.from_json(json_str)
        assert m.job_id == m2.job_id
        assert len(m2.segments) == 1
        assert m2.segments[0].word == "test"
        assert m2.virality.hook == 50


class TestJob:
    def test_create(self):
        job = Job(id="j1", source_path="/in.mp4", status=JobStatus.PENDING)
        assert job.id == "j1"
        assert job.status == JobStatus.PENDING
        assert job.spent_cents == 0

    def test_auto_generate_id(self):
        job = Job(id="", source_path="/in.mp4", status=JobStatus.PENDING)
        assert job.id != ""
        assert len(job.id) == 36

    def test_update_status(self):
        job = Job(id="j1", source_path="/in.mp4", status=JobStatus.PENDING)
        job.update_status(JobStatus.COMPLETED)
        assert job.status == JobStatus.COMPLETED
        assert job.error is None

    def test_update_status_with_error(self):
        job = Job(id="j1", source_path="/in.mp4", status=JobStatus.PENDING)
        job.update_status(JobStatus.FAILED, "Something went wrong")
        assert job.status == JobStatus.FAILED
        assert job.error == "Something went wrong"

    def test_add_spent(self):
        job = Job(id="j1", source_path="/in.mp4", status=JobStatus.PENDING, budget_cents=10000)
        job.add_spent(5000)
        assert job.spent_cents == 5000
        job.add_spent(3000)
        assert job.spent_cents == 8000

    def test_add_spent_exceeds_budget(self):
        job = Job(id="j1", source_path="/in.mp4", status=JobStatus.PENDING, budget_cents=1000)
        with pytest.raises(ValueError):
            job.add_spent(2000)

    def test_json_roundtrip(self):
        job = Job(id="j1", source_path="/in.mp4", status=JobStatus.PENDING)
        json_str = job.to_json()
        job2 = Job.from_json(json_str)
        assert job.id == job2.id
        assert job.status == job2.status


class TestStdlibTranscriber:
    def test_transcribe_stub(self):
        t = StdlibTranscriber()
        with tempfile.NamedTemporaryFile(suffix=".mp4", delete=False) as f:
            f.write(b"fake")
            path = f.name
        try:
            segments = t.transcribe(path)
            assert isinstance(segments, list)
            assert len(segments) > 0
            assert all(isinstance(s, WordSegment) for s in segments)
        finally:
            Path(path).unlink()

    def test_supported_languages(self):
        t = StdlibTranscriber()
        langs = t.get_supported_languages()
        assert "en" in langs
        assert len(langs) >= 10


class TestStdlibCropper:
    def test_detect_faces(self):
        c = StdlibCropper()
        with tempfile.NamedTemporaryFile(suffix=".mp4", delete=False) as f:
            f.write(b"fake")
            path = f.name
        try:
            detections = c.detect_faces(path, sample_rate=2)
            assert isinstance(detections, list)
            assert len(detections) > 0
            assert all(isinstance(frame, list) for frame in detections)
        finally:
            Path(path).unlink()

    def test_plan_crop_trajectory(self):
        c = StdlibCropper()
        detections = [[{"frame_idx": 0, "x": 0.3, "y": 0.2, "width": 0.2, "height": 0.2, "confidence": 0.9}]]
        windows = c.plan_crop_trajectory(detections, 1920, 1080, 30)
        assert len(windows) == 1
        assert isinstance(windows[0], CropWindow)
        assert abs(windows[0].aspect_ratio() - (9/16)) < 0.01

    def test_kalman_smooth(self):
        c = StdlibCropper()
        positions = [(0.0, 0.5, 0.5, 0.9), (1.0, 0.55, 0.5, 0.9), (2.0, 0.52, 0.48, 0.9)]
        smoothed = c._kalman_smooth(positions, 30)
        assert len(smoothed) == 3
        for s in smoothed:
            assert len(s) == 3

    def test_build_filtergraph(self):
        c = StdlibCropper()
        windows = [CropWindow(i, 0.1, 0.05, 0.5625, 1.0, 0.9) for i in range(10)]
        fg = c.build_filtergraph(windows, 30)
        assert "crop=" in fg


class TestStdlibViralityScorer:
    def test_score(self):
        s = StdlibViralityScorer()
        segments = [
            WordSegment(0, 500, "wait", 0.9),
            WordSegment(500, 1000, "this", 0.9),
            WordSegment(1000, 1500, "is", 0.9),
            WordSegment(1500, 2000, "amazing", 0.9),
        ]
        v = s.score(segments, {"duration": 10})
        assert isinstance(v, ViralityAxes)
        assert 0 <= v.hook <= 100
        assert 0 <= v.engagement <= 100
        assert 0 <= v.value <= 100
        assert 0 <= v.shareability <= 100
        assert v.rationale != ""

    def test_hook_scoring(self):
        s = StdlibViralityScorer()
        segments = [WordSegment(i*100, (i+1)*100, w, 0.9) for i, w in enumerate(["wait", "stop", "watch", "secret", "never", "shocking"])]
        v = s.score(segments, {})
        assert v.hook > 50

    def test_get_model_info(self):
        s = StdlibViralityScorer()
        info = s.get_model_info()
        assert info["name"] == "stdlib-heuristic"
        assert "axes" in info


class TestStdlibCaptionRenderer:
    def test_render_ass(self):
        r = StdlibCaptionRenderer()
        segments = [
            WordSegment(0, 1000, "Hello", 0.9),
            WordSegment(1000, 2000, "world", 0.9),
        ]
        style = CaptionStyle()
        ass = r.render_ass(segments, style, None, 1080, 1920)
        assert "[Script Info]" in ass
        assert "[V4+ Styles]" in ass
        assert "[Events]" in ass
        assert "Hello" in ass
        assert "world" in ass

    def test_render_ass_calm_mode(self):
        r = StdlibCaptionRenderer()
        segments = [WordSegment(0, 1000, "Test", 0.9)]
        style = CaptionStyle()
        calm = CalmModeConfig(enabled=True, font_scale=1.5)
        ass = r.render_ass(segments, style, calm, 1080, 1920)
        assert "Default" in ass

    def test_render_ass_animations(self):
        r = StdlibCaptionRenderer()
        segments = [WordSegment(0, 1000, "Test", 0.9)]
        for anim in ["none", "fade", "typewriter", "karaoke"]:
            style = CaptionStyle(animation=anim)
            ass = r.render_ass(segments, style, None, 1080, 1920)
            assert "Dialogue" in ass

    def test_ass_color_conversion(self):
        r = StdlibCaptionRenderer()
        assert r._ass_color("#FFFFFF") == "&HFFFFFF&"
        assert r._ass_color("#FF0000") == "&H0000FF&"
        assert r._ass_color("#00FF0080") == "&H8000FF00&"

    def test_ms_to_ass_time(self):
        r = StdlibCaptionRenderer()
        assert r._ms_to_ass_time(0) == "0:00:00.00"
        assert r._ms_to_ass_time(1000) == "0:00:01.00"
        assert r._ms_to_ass_time(61000) == "0:01:01.00"
        assert r._ms_to_ass_time(3661000) == "1:01:01.00"


class TestStdlibVideoProcessor:
    def test_get_video_info_fallback(self):
        v = StdlibVideoProcessor()
        with tempfile.NamedTemporaryFile(suffix=".mp4", delete=False) as f:
            f.write(b"fake")
            path = f.name
        try:
            info = v.get_video_info(path)
            assert "width" in info
            assert "height" in info
            assert "fps" in info
            assert "duration" in info
        finally:
            Path(path).unlink()


class TestStdlibJobStore:
    def test_create_and_get(self):
        with tempfile.TemporaryDirectory() as tmp:
            db_path = Path(tmp) / "test.db"
            store = StdlibJobStore(str(db_path))
            job = Job(id="j1", source_path="/in.mp4", status=JobStatus.PENDING)
            store.create(job)
            got = store.get("j1")
            assert got is not None
            assert got.id == "j1"
            assert got.source_path == "/in.mp4"

    def test_update(self):
        with tempfile.TemporaryDirectory() as tmp:
            db_path = Path(tmp) / "test.db"
            store = StdlibJobStore(str(db_path))
            job = Job(id="j1", source_path="/in.mp4", status=JobStatus.PENDING)
            store.create(job)
            job.update_status(JobStatus.COMPLETED)
            store.update(job)
            got = store.get("j1")
            assert got is not None
            assert got.status == JobStatus.COMPLETED

    def test_list(self):
        with tempfile.TemporaryDirectory() as tmp:
            db_path = Path(tmp) / "test.db"
            store = StdlibJobStore(str(db_path))
            for i in range(3):
                job = Job(id=f"j{i}", source_path=f"/in{i}.mp4", status=JobStatus.PENDING)
                store.create(job)
            jobs = store.list()
            assert len(jobs) == 3
            jobs_pending = store.list(JobStatus.PENDING)
            assert len(jobs_pending) == 3

    def test_delete(self):
        with tempfile.TemporaryDirectory() as tmp:
            db_path = Path(tmp) / "test.db"
            store = StdlibJobStore(str(db_path))
            job = Job(id="j1", source_path="/in.mp4", status=JobStatus.PENDING)
            store.create(job)
            assert store.delete("j1") is True
            assert store.get("j1") is None
            assert store.delete("nonexistent") is False

    def test_encryption(self):
        with tempfile.TemporaryDirectory() as tmp:
            db_path = Path(tmp) / "test.db"
            store = StdlibJobStore(str(db_path), encryption_key=b"0" * 32)
            job = Job(id="j1", source_path="/secret/path.mp4", status=JobStatus.PENDING)
            store.create(job)
            import sqlite3
            with sqlite3.connect(db_path) as conn:
                row = conn.execute("SELECT source_path FROM jobs WHERE id=?", ("j1",)).fetchone()
                assert row[0] != "/secret/path.mp4"
                assert len(row[0]) > 20


class TestStdlibReviewApp:
    def test_emit(self):
        with tempfile.TemporaryDirectory() as tmp:
            review = StdlibReviewApp()
            seg = WordSegment(0, 1000, "test", 1.0)
            cw = CropWindow(0, 0, 0, 0.5625, 1.0, 0.9)
            v = ViralityAxes(50, 60, 70, 80, "Good")
            m = ClipManifest(
                job_id="test-job",
                source_video="/in.mp4",
                output_video="/out.mp4",
                captions_ass="/out.ass",
                segments=[seg],
                crop_windows=[cw],
                virality=v,
            )
            index = review.emit(m, tmp)
            assert Path(index).exists()
            content = Path(index).read_text()
            assert "test-job" in content
            assert "50" in content
            assert "60" in content
            assert "70" in content
            assert "80" in content

    def test_build_assets(self):
        with tempfile.TemporaryDirectory() as tmp:
            review = StdlibReviewApp()
            review.build_assets(tmp)
            assert Path(tmp).exists()


class TestCLI:
    def test_transcribe_command(self, capsys):
        from pc_sovereign_clip_studio.cli import cmd_transcribe
        with tempfile.NamedTemporaryFile(suffix=".mp4", delete=False) as f:
            f.write(b"fake")
            path = f.name
        try:
            ret = cmd_transcribe([path])
            assert ret == 0
            out = capsys.readouterr().out
            data = json.loads(out)
            assert isinstance(data, list)
        finally:
            Path(path).unlink()

    def test_crop_command(self, capsys):
        from pc_sovereign_clip_studio.cli import cmd_crop
        with tempfile.NamedTemporaryFile(suffix=".mp4", delete=False) as f:
            f.write(b"fake")
            path = f.name
        try:
            ret = cmd_crop([path, "2"])
            assert ret == 0
            out = capsys.readouterr().out
            data = json.loads(out)
            assert "crop_windows" in data
            assert "filtergraph" in data
        finally:
            Path(path).unlink()

    def test_score_command(self, capsys):
        from pc_sovereign_clip_studio.cli import cmd_score
        segments = [{"start_ms": 0, "end_ms": 1000, "word": "test", "confidence": 0.9, "speaker_id": 0}]
        ret = cmd_score([json.dumps(segments), "{}"])
        assert ret == 0
        out = capsys.readouterr().out
        data = json.loads(out)
        assert "hook" in data
        assert "engagement" in data

    def test_score_command_invalid_json(self, capsys):
        from pc_sovereign_clip_studio.cli import cmd_score
        ret = cmd_score(["not json"])
        assert ret == 1
        err = capsys.readouterr().err
        assert "Invalid transcript JSON" in err

    def test_review_emit_command(self, capsys):
        from pc_sovereign_clip_studio.cli import cmd_review_emit
        with tempfile.TemporaryDirectory() as tmp:
            seg = WordSegment(0, 1000, "test", 1.0)
            cw = CropWindow(0, 0, 0, 0.5625, 1.0, 0.9)
            v = ViralityAxes(50, 50, 50, 50)
            m = ClipManifest(
                job_id="test", source_video="/in.mp4", output_video="/out.mp4",
                captions_ass="/out.ass", segments=[seg], crop_windows=[cw], virality=v
            )
            ret = cmd_review_emit([m.to_json(), tmp])
            assert ret == 0
            out = capsys.readouterr().out
            data = json.loads(out)
            assert "index_html" in data

    def test_pipeline_command(self, capsys):
        from pc_sovereign_clip_studio.cli import cmd_pipeline
        with tempfile.TemporaryDirectory() as tmp:
            with tempfile.NamedTemporaryFile(suffix=".mp4", dir=tmp, delete=False) as f:
                f.write(b"fake")
                video_path = f.name
            try:
                ret = cmd_pipeline([video_path, tmp, "test-job"])
                assert ret == 0
                out = capsys.readouterr().out
                data = json.loads(out)
                assert data["status"] == "completed"
                assert "output_video" in data
                assert Path(data["output_video"]).exists()
            finally:
                Path(video_path).unlink(missing_ok=True)


class TestIntegration:
    def test_full_domain_roundtrip(self):
        seg = WordSegment(0, 1000, "hello", 0.95, 0)
        cw = CropWindow(0, 0.1, 0.05, 0.5625, 1.0, 0.91)
        v = ViralityAxes(87, 72, 65, 78, "Strong hook")
        s = CaptionStyle(font_size=60)
        c = CalmModeConfig(enabled=True)
        m = ClipManifest(
            job_id="job-1",
            source_video="/in.mp4",
            output_video="/out.mp4",
            captions_ass="/out.ass",
            segments=[seg],
            crop_windows=[cw],
            virality=v,
            metadata={"test": True},
        )
        job = Job(id="job-1", source_path="/in.mp4", status=JobStatus.COMPLETED, manifest=m)

        for obj in [seg, cw, v, s, c, m, job]:
            json_str = obj.to_json()
            assert json_str
            if hasattr(obj, "from_json"):
                obj2 = obj.__class__.from_json(json_str)
                assert obj2 is not None


class TestBudgetConstants:
    def test_budget_cents_default(self):
        job = Job(id="j1", source_path="/in.mp4", status=JobStatus.PENDING)
        assert job.budget_cents == 781000

    def test_manifest_budget_cents(self):
        seg = WordSegment(0, 1000, "test", 1.0)
        cw = CropWindow(0, 0, 0, 0.5625, 1.0, 0.9)
        v = ViralityAxes(50, 50, 50, 50)
        m = ClipManifest(
            job_id="j1", source_video="/in.mp4", output_video="/out.mp4",
            captions_ass="/out.ass", segments=[seg], crop_windows=[cw], virality=v
        )
        assert m.budget_cents == 781000


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
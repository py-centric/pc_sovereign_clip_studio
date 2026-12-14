import {
  Crosshair,
  Download,
  Pause,
  Play,
  Shield,
  SkipBack,
  SkipForward,
  Subtitles,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import type {
  AspectRatio,
  BrandKit,
  CaptionAnimation,
  CaptionPosition,
  CaptionStyleConfig,
  ClipProject,
  SafeZonePreset,
} from '../types/studio';
import { formatTimecode, getActiveSegments } from '../utils/exporters';

interface PreviewStageProps {
  clip: ClipProject | null;
  brandKit: BrandKit;
  aspectRatio: AspectRatio;
  onAspectChange: (aspect: AspectRatio) => void;
  safeZone: SafeZonePreset;
  onSafeZoneChange: (preset: SafeZonePreset) => void;
  showKalmanOverlay: boolean;
  onToggleKalmanOverlay: () => void;
  captionStyle: CaptionStyleConfig;
  onCaptionStyleChange: (patch: Partial<CaptionStyleConfig>) => void;
  currentTimeMs: number;
  isPlaying: boolean;
  playbackRate: number;
  onTogglePlay: () => void;
  onSeek: (timeMs: number) => void;
  onPlaybackRateChange: (rate: number) => void;
  onQueueExport: () => void;
}

export function PreviewStage({
  clip,
  brandKit,
  aspectRatio,
  onAspectChange,
  safeZone,
  onSafeZoneChange,
  showKalmanOverlay,
  onToggleKalmanOverlay,
  captionStyle,
  onCaptionStyleChange,
  currentTimeMs,
  isPlaying,
  playbackRate,
  onTogglePlay,
  onSeek,
  onPlaybackRateChange,
  onQueueExport,
}: PreviewStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const canvasWidth = aspectRatio === '9:16' ? 270 : 480;
  const canvasHeight = aspectRatio === '9:16' ? 480 : 270;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Studio broadcast gradient backdrop
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.5, '#161b33');
    grad.addColorStop(1, '#090d18');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle broadcast grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    if (!clip) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No active clip loaded', w / 2, h / 2);
      return;
    }

    const tSec = currentTimeMs / 1000;
    const frameIdx = Math.floor(tSec * clip.fps);
    const cw =
      clip.cropWindows.find((win) => win.frameIdx >= frameIdx) ??
      clip.cropWindows[clip.cropWindows.length - 1];

    // Simulated executive studio speaker silhouette / subject tracking target
    const subjectX = cw ? (cw.x + cw.width * 0.5) * w : w * 0.5;
    const subjectY = h * 0.36;

    ctx.fillStyle = 'rgba(124, 58, 237, 0.14)';
    ctx.beginPath();
    ctx.arc(subjectX, subjectY, aspectRatio === '9:16' ? 54 : 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(subjectX, subjectY - 12, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(subjectX - 36, subjectY + 14, 72, 46, 18);
    ctx.fill();

    // Audio waveform visualizer bars
    const barCount = 24;
    const barAreaW = w * 0.68;
    const barStartX = (w - barAreaW) / 2;
    const barY = h * 0.58;
    for (let i = 0; i < barCount; i++) {
      const energy = Math.abs(Math.sin(tSec * 5.2 + i * 0.65)) * 22 + 4;
      ctx.fillStyle = i % 3 === 0 ? brandKit.primaryAccent : 'rgba(148, 163, 184, 0.45)';
      ctx.fillRect(barStartX + i * (barAreaW / barCount), barY - energy / 2, 4, energy);
    }

    // Kalman face-tracking / crop trajectory overlay
    if (showKalmanOverlay && cw) {
      ctx.save();
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      const boxW = aspectRatio === '9:16' ? w * 0.78 : w * cw.width;
      const boxH = aspectRatio === '9:16' ? h * 0.72 : h * 0.86;
      const boxX = aspectRatio === '9:16' ? (w - boxW) / 2 : cw.x * w;
      const boxY = (h - boxH) / 2;
      ctx.strokeRect(boxX, boxY, boxW, boxH);
      ctx.setLineDash([]);
      ctx.fillStyle = '#a78bfa';
      ctx.font = '600 10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        `KALMAN LOCK f:${cw.frameIdx} conf:${Math.round(cw.faceConfidence * 100)}%`,
        boxX + 6,
        boxY + 14,
      );
      ctx.restore();
    }

    // Safe-zone guides
    if (safeZone !== 'none') {
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.75)';
      ctx.fillStyle = 'rgba(245, 158, 11, 0.1)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);

      if (aspectRatio === '9:16') {
        const topSafe = Math.round(h * 0.13);
        const bottomSafe = Math.round(h * 0.2);
        const rightSafe = safeZone === 'tiktok-reels' ? Math.round(w * 0.17) : Math.round(w * 0.12);
        ctx.fillRect(0, 0, w, topSafe);
        ctx.fillRect(0, h - bottomSafe, w, bottomSafe);
        ctx.fillRect(w - rightSafe, topSafe, rightSafe, h - topSafe - bottomSafe);
        ctx.strokeRect(10, topSafe, w - rightSafe - 10, h - topSafe - bottomSafe);
      } else {
        const mx = Math.round(w * 0.05);
        const my = Math.round(h * 0.05);
        ctx.strokeRect(mx, my, w - mx * 2, h - my * 2);
      }
      ctx.restore();
    }

    // Top brand watermark + timecode burn-in
    ctx.fillStyle = 'rgba(11, 15, 25, 0.78)';
    ctx.fillRect(10, 10, w - 20, 22);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(brandKit.watermarkLabel, 16, 24);
    ctx.textAlign = 'right';
    ctx.fillText(`${formatTimecode(currentTimeMs)} | ${aspectRatio}`, w - 16, 24);

    // Live Kinetic Captions
    const activeWords = getActiveSegments(clip.segments);
    const activeIdx = activeWords.findIndex(
      (s) => currentTimeMs >= s.startMs && currentTimeMs < s.endMs,
    );
    const idx = activeIdx >= 0 ? activeIdx : 0;
    const chunkSize = Math.max(1, captionStyle.maxWordsPerLine);
    const chunkStart = Math.floor(idx / chunkSize) * chunkSize;
    const lineWords = activeWords.slice(chunkStart, chunkStart + chunkSize);

    if (lineWords.length > 0) {
      const scaledFont = Math.max(12, Math.round(captionStyle.fontSize * (aspectRatio === '9:16' ? 0.34 : 0.38)));
      const yPos =
        captionStyle.position === 'top'
          ? h * 0.22
          : captionStyle.position === 'center'
            ? h * 0.52
            : h * 0.77;

      const fullText = lineWords.map((item) => item.word).join(' ');
      ctx.font = `700 ${scaledFont}px ${captionStyle.fontFamily}, sans-serif`;
      const textWidth = ctx.measureText(fullText).width;
      const boxPadX = 12;
      const boxPadY = 8;

      if (captionStyle.highContrastBackdrop) {
        ctx.fillStyle = 'rgba(5, 7, 13, 0.88)';
        ctx.beginPath();
        ctx.roundRect(
          (w - textWidth) / 2 - boxPadX,
          yPos - scaledFont - boxPadY / 2,
          textWidth + boxPadX * 2,
          scaledFont + boxPadY * 2,
          6,
        );
        ctx.fill();
      }

      if (captionStyle.showSpeakerLabels) {
        ctx.fillStyle = '#c4b5fd';
        ctx.font = '600 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(lineWords[0].speaker.toUpperCase(), w / 2, yPos - scaledFont - 8);
      }

      // Render word-by-word highlight
      ctx.font = `700 ${scaledFont}px ${captionStyle.fontFamily}, sans-serif`;
      ctx.textAlign = 'left';
      let cursorX = (w - textWidth) / 2;
      for (const wordSeg of lineWords) {
        const isCurrent = wordSeg.id === activeWords[idx]?.id;
        const wordText = `${wordSeg.word} `;
        const wordW = ctx.measureText(wordText).width;

        if (isCurrent && (captionStyle.animation === 'karaoke' || captionStyle.animation === 'word-pop')) {
          ctx.fillStyle = captionStyle.highlightColor;
          ctx.beginPath();
          ctx.roundRect(cursorX - 3, yPos - scaledFont + 1, wordW, scaledFont + 5, 4);
          ctx.fill();
        }

        ctx.fillStyle = '#ffffff';
        ctx.fillText(wordSeg.word, cursorX, yPos);
        cursorX += wordW;
      }
    }
  }, [
    clip,
    brandKit,
    aspectRatio,
    safeZone,
    showKalmanOverlay,
    captionStyle,
    currentTimeMs,
  ]);

  const durationMs = clip?.durationMs ?? 1;

  return (
    <section className="panel panel-preview" aria-label="Safe-zone preview and caption studio">
      <div className="panel-header">
        <span className="panel-title">
          Safe-Zone Preview &amp; Kinetic Captions
        </span>
        <button
          type="button"
          className="btn btn-sm btn-primary"
          onClick={onQueueExport}
          disabled={!clip || clip.status !== 'ready'}
          data-testid="queue-export-btn"
        >
          <Download size={12} aria-hidden="true" />
          <span>Queue Export</span>
        </button>
      </div>

      <div className="preview-controls-bar">
        <div className="theme-segmented" role="group" aria-label="Aspect ratio">
          <button
            type="button"
            className="theme-btn"
            aria-pressed={aspectRatio === '9:16'}
            onClick={() => onAspectChange('9:16')}
            data-testid="aspect-9-16-btn"
          >
            9:16 Vertical
          </button>
          <button
            type="button"
            className="theme-btn"
            aria-pressed={aspectRatio === '16:9'}
            onClick={() => onAspectChange('16:9')}
            data-testid="aspect-16-9-btn"
          >
            16:9 Widescreen
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label htmlFor="safe-zone-select" className="skip-link">
            Safe-zone overlay
          </label>
          <select
            id="safe-zone-select"
            aria-label="Safe-zone overlay"
            className="kit-select"
            style={{ height: 28, fontSize: 11 }}
            value={safeZone}
            onChange={(e) => onSafeZoneChange(e.target.value as SafeZonePreset)}
          >
            <option value="tiktok-reels">Safe-Zone: TikTok / Reels</option>
            <option value="youtube-shorts">Safe-Zone: YouTube Shorts</option>
            <option value="broadcast-16-9">Safe-Zone: Broadcast 16:9</option>
            <option value="none">Safe-Zone: Off</option>
          </select>

          <button
            type="button"
            className={`btn btn-sm ${showKalmanOverlay ? 'btn-primary' : ''}`}
            aria-pressed={showKalmanOverlay}
            onClick={onToggleKalmanOverlay}
            title="Toggle Kalman face-tracking crop bounds"
          >
            <Crosshair size={12} aria-hidden="true" />
            <span>Kalman</span>
          </button>
        </div>
      </div>

      <div className="stage-canvas-frame">
        <canvas
          ref={canvasRef}
          width={canvasWidth}
          height={canvasHeight}
          className="preview-canvas"
          aria-label={`Live ${aspectRatio} video preview with safe-zone and kinetic captions`}
        />
      </div>

      <div className="transport-bar">
        <input
          type="range"
          min={0}
          max={durationMs}
          step={50}
          value={Math.min(currentTimeMs, durationMs)}
          onChange={(e) => onSeek(Number(e.target.value))}
          className="scrubber"
          aria-label="Clip playback position"
        />

        <div className="transport-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="btn btn-sm btn-icon"
              onClick={() => onSeek(Math.max(0, currentTimeMs - 2000))}
              aria-label="Rewind 2 seconds"
            >
              <SkipBack size={13} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={onTogglePlay}
              disabled={!clip || clip.status !== 'ready'}
              data-testid="play-pause-btn"
            >
              {isPlaying ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
            <button
              type="button"
              className="btn btn-sm btn-icon"
              onClick={() => onSeek(Math.min(durationMs, currentTimeMs + 2000))}
              aria-label="Forward 2 seconds"
            >
              <SkipForward size={13} aria-hidden="true" />
            </button>
          </div>

          <span className="mono" style={{ fontSize: 12 }}>
            {formatTimecode(currentTimeMs)} / {formatTimecode(durationMs)}
          </span>

          <select
            aria-label="Playback speed"
            className="kit-select"
            style={{ height: 28, fontSize: 11 }}
            value={playbackRate}
            onChange={(e) => onPlaybackRateChange(Number(e.target.value))}
          >
            <option value={0.75}>0.75x</option>
            <option value={1}>1.0x</option>
            <option value={1.25}>1.25x</option>
            <option value={1.5}>1.5x</option>
          </select>
        </div>
      </div>

      <div className="panel-body">
        <div className="inspector-section" style={{ padding: 0 }}>
          <div className="panel-title">
            <Subtitles size={12} aria-hidden="true" /> Kinetic Caption Styling
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="caption-animation">Animation Engine</label>
              <select
                id="caption-animation"
                value={captionStyle.animation}
                onChange={(e) =>
                  onCaptionStyleChange({ animation: e.target.value as CaptionAnimation })
                }
              >
                <option value="karaoke">Karaoke Active Word</option>
                <option value="word-pop">Word Pop Highlight</option>
                <option value="broadcast-line">Broadcast Line</option>
                <option value="static">Static WCAG AAA</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="caption-position">Vertical Placement</label>
              <select
                id="caption-position"
                value={captionStyle.position}
                onChange={(e) =>
                  onCaptionStyleChange({ position: e.target.value as CaptionPosition })
                }
              >
                <option value="bottom">Lower Safe Third</option>
                <option value="center">Center Frame</option>
                <option value="top">Upper Safe Third</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="caption-font">Typeface</label>
              <select
                id="caption-font"
                value={captionStyle.fontFamily}
                onChange={(e) => onCaptionStyleChange({ fontFamily: e.target.value })}
              >
                <option value="Inter">Inter (Enterprise Sans)</option>
                <option value="IBM Plex Sans">IBM Plex Sans</option>
                <option value="System UI">System UI</option>
                <option value="JetBrains Mono">JetBrains Mono</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="caption-size">
                Font Size <span className="mono">({captionStyle.fontSize}px)</span>
              </label>
              <input
                id="caption-size"
                type="range"
                min={28}
                max={68}
                value={captionStyle.fontSize}
                onChange={(e) => onCaptionStyleChange({ fontSize: Number(e.target.value) })}
                className="scrubber"
              />
            </div>
          </div>

          <div className="toggle-row">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Shield size={13} style={{ color: 'var(--accent-ink)' }} aria-hidden="true" />
              WCAG AAA High-Contrast Caption Plate
            </span>
            <input
              type="checkbox"
              aria-label="WCAG AAA High-Contrast Caption Plate"
              checked={captionStyle.highContrastBackdrop}
              onChange={(e) => onCaptionStyleChange({ highContrastBackdrop: e.target.checked })}
            />
          </div>

          <div className="toggle-row">
            <span>Display Speaker Attribution Labels</span>
            <input
              type="checkbox"
              aria-label="Display Speaker Attribution Labels"
              checked={captionStyle.showSpeakerLabels}
              onChange={(e) => onCaptionStyleChange({ showSpeakerLabels: e.target.checked })}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

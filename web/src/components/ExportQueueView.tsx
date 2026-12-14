import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import type {
  AspectRatio,
  BrandKit,
  CaptionStyleConfig,
  ClipProject,
  ExportFormat,
  ExportJob,
} from '../types/studio';
import {
  generateAss,
  generateFfmpegCommand,
  generateManifestJson,
  generateSrt,
  generateVtt,
} from '../utils/exporters';

interface ExportQueueViewProps {
  clips: ClipProject[];
  exportsList: ExportJob[];
  captionStyle: CaptionStyleConfig;
  brandKit: BrandKit;
  onAddExport: (clipId: string, format: ExportFormat, aspect: AspectRatio) => void;
  onRetryExport: (id: string) => void;
  onDeleteExport: (id: string) => void;
  onClearCompleted: () => void;
  onNotify: (msg: string) => void;
}

export function ExportQueueView({
  clips,
  exportsList,
  captionStyle,
  brandKit,
  onAddExport,
  onRetryExport,
  onDeleteExport,
  onClearCompleted,
  onNotify,
}: ExportQueueViewProps) {
  const readyClips = clips.filter((c) => c.status === 'ready');
  const [selectedClipId, setSelectedClipId] = useState(readyClips[0]?.id ?? '');
  const [format, setFormat] = useState<ExportFormat>('MP4');
  const [aspect, setAspect] = useState<AspectRatio>('9:16');

  const failedCount = exportsList.filter((j) => j.status === 'failed').length;

  function triggerDownload(job: ExportJob) {
    const clip = clips.find((c) => c.id === job.clipId);
    if (!clip) return;

    let content = '';
    let ext = job.format.toLowerCase();
    let mime = 'text/plain;charset=utf-8';

    if (job.format === 'SRT') {
      content = generateSrt(clip.segments, captionStyle.maxWordsPerLine);
    } else if (job.format === 'VTT') {
      content = generateVtt(clip.segments, captionStyle.maxWordsPerLine);
      mime = 'text/vtt;charset=utf-8';
    } else if (job.format === 'ASS') {
      content = generateAss(clip.segments, captionStyle, job.aspectRatio);
    } else if (job.format === 'JSON') {
      content = generateManifestJson(clip, captionStyle, brandKit);
      mime = 'application/json;charset=utf-8';
    } else {
      content = `#!/usr/bin/env bash\n# Sovereign Local Render Script for ${clip.title}\n${generateFfmpegCommand(clip, job.aspectRatio)}\n`;
      ext = 'render.sh';
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${clip.id}_${job.id}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Exported ${job.format} artifact for ${clip.id}`);
  }

  function copyFfmpeg(job: ExportJob) {
    const clip = clips.find((c) => c.id === job.clipId);
    if (!clip) return;
    const cmd = generateFfmpegCommand(clip, job.aspectRatio);
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(cmd);
    }
    onNotify('Copied local FFmpeg render command to clipboard');
  }

  return (
    <div className="page-container" data-testid="export-queue-view">
      <div className="page-header">
        <div>
          <h1 className="page-title">Batch Export Queue</h1>
          <p className="page-desc">
            Deterministic sovereign exports for MP4 render pipelines, SRT, WebVTT, ASS subtitles, and JSON ClipManifests.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn"
            onClick={onClearCompleted}
            disabled={!exportsList.some((j) => j.status === 'completed')}
          >
            Clear Completed
          </button>
        </div>
      </div>

      {failedCount > 0 && (
        <div className="alert-banner" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={16} style={{ color: 'var(--status-danger)' }} aria-hidden="true" />
            <span>
              <strong>{failedCount} export job</strong> encountered a local write lock. Use Retry to resume safely without duplicating ZAR spend.
            </span>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-title">Add Batch Export Job</div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(220px, 2fr) 140px 140px auto',
            gap: 10,
            alignItems: 'end',
          }}
        >
          <div className="field">
            <label htmlFor="export-clip-select">Source Clip</label>
            <select
              id="export-clip-select"
              value={selectedClipId}
              onChange={(e) => setSelectedClipId(e.target.value)}
            >
              {readyClips.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="export-format-select">Format</label>
            <select
              id="export-format-select"
              value={format}
              onChange={(e) => setFormat(e.target.value as ExportFormat)}
            >
              <option value="MP4">MP4 (H.264 + AAC)</option>
              <option value="SRT">SRT Subtitles</option>
              <option value="VTT">WebVTT</option>
              <option value="ASS">ASS Burn-in</option>
              <option value="JSON">JSON Manifest</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="export-aspect-select">Aspect Ratio</label>
            <select
              id="export-aspect-select"
              value={aspect}
              onChange={(e) => setAspect(e.target.value as AspectRatio)}
            >
              <option value="9:16">9:16 (1080x1920)</option>
              <option value="16:9">16:9 (1920x1080)</option>
            </select>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            disabled={!selectedClipId}
            onClick={() => onAddExport(selectedClipId, format, aspect)}
            data-testid="add-export-job-btn"
          >
            <Plus size={14} aria-hidden="true" />
            <span>Enqueue Export</span>
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {exportsList.length === 0 ? (
          <div className="state-box" style={{ border: 'none' }} data-testid="export-queue-empty">
            <FileCode2 size={24} style={{ color: 'var(--ink-muted)' }} aria-hidden="true" />
            <div className="state-title">Export queue is empty</div>
            <div className="state-desc">
              Select a clip and output format above to generate local MP4 render scripts, SRT/VTT captions, or JSON manifests.
            </div>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Job ID</th>
                <th>Clip</th>
                <th>Format</th>
                <th>Target</th>
                <th>Status</th>
                <th>Progress</th>
                <th>Size</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {exportsList.map((job) => (
                <tr key={job.id}>
                  <td className="mono">{job.id}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{job.clipTitle}</div>
                    {job.errorMessage && (
                      <div style={{ fontSize: 11, color: 'var(--status-danger)', marginTop: 2 }}>
                        {job.errorMessage}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className="tag tag-violet">{job.format}</span>
                  </td>
                  <td className="mono">
                    {job.aspectRatio} | {job.resolution}
                  </td>
                  <td>
                    {job.status === 'completed' && (
                      <span className="tag tag-success">
                        <CheckCircle2 size={10} aria-hidden="true" /> Completed
                      </span>
                    )}
                    {job.status === 'rendering' && (
                      <span className="tag tag-warning">
                        <Loader2 size={10} aria-hidden="true" /> Rendering
                      </span>
                    )}
                    {job.status === 'queued' && <span className="tag">Queued</span>}
                    {job.status === 'failed' && (
                      <span className="tag tag-danger">
                        <AlertTriangle size={10} aria-hidden="true" /> Failed
                      </span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${job.progress}%` }} />
                      </div>
                      <span className="mono">{job.progress}%</span>
                    </div>
                  </td>
                  <td className="mono">{job.sizeLabel}</td>
                  <td>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                      {job.status === 'failed' ? (
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => onRetryExport(job.id)}
                          data-testid={`retry-export-${job.id}`}
                        >
                          <RefreshCw size={12} aria-hidden="true" />
                          <span>Retry</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => triggerDownload(job)}
                          disabled={job.status !== 'completed'}
                        >
                          <Download size={12} aria-hidden="true" />
                          <span>Download</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={() => copyFfmpeg(job)}
                        title="Copy FFmpeg CLI command"
                        aria-label={`Copy FFmpeg command for ${job.id}`}
                      >
                        <Copy size={12} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={() => onDeleteExport(job.id)}
                        aria-label={`Remove export job ${job.id}`}
                      >
                        <Trash2 size={12} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

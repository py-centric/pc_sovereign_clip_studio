import {
  AlertTriangle,
  RotateCcw,
  Scissors,
  Search,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ClipProject, WordSegment } from '../types/studio';
import {
  calculateCompositeVirality,
  formatTimecode,
  formatZarCents,
  getActiveSegments,
} from '../utils/exporters';

interface TranscriptEditorProps {
  clip: ClipProject | null;
  currentTimeMs: number;
  onSeek: (timeMs: number) => void;
  onToggleWordCut: (wordId: string) => void;
  onStripFillers: () => void;
  onRestoreAllWords: () => void;
  onRetryClip: () => void;
}

export function TranscriptEditor({
  clip,
  currentTimeMs,
  onSeek,
  onToggleWordCut,
  onStripFillers,
  onRestoreAllWords,
  onRetryClip,
}: TranscriptEditorProps) {
  const [query, setQuery] = useState('');
  const [cutMode, setCutMode] = useState(false);

  const speakerBlocks = useMemo(() => {
    if (!clip) return [];
    const blocks: { speaker: string; startMs: number; segments: WordSegment[] }[] = [];
    for (const seg of clip.segments) {
      const last = blocks[blocks.length - 1];
      if (!last || last.speaker !== seg.speaker) {
        blocks.push({ speaker: seg.speaker, startMs: seg.startMs, segments: [seg] });
      } else {
        last.segments.push(seg);
      }
    }
    return blocks;
  }, [clip]);

  if (!clip) {
    return (
      <section className="panel" aria-label="Transcript editor">
        <div className="panel-header">
          <span className="panel-title">Transcript-Driven Clip Editor</span>
        </div>
        <div className="panel-body">
          <div className="state-box">
            <div className="state-title">No clip selected</div>
            <div className="state-desc">
              Select a clip from the Project Bin or ingest a video to edit its word-level transcript.
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (clip.status === 'processing') {
    return (
      <section className="panel" aria-label="Transcript processing">
        <div className="panel-header">
          <span className="panel-title">Transcript-Driven Clip Editor</span>
          <span className="tag tag-warning">Whisper.cpp Local Inference</span>
        </div>
        <div className="panel-body" data-testid="transcript-loading">
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="state-title">Transcribing {clip.title}...</div>
            <div className="state-desc">
              Running local word-level alignment, Kalman face tracking, and 4-axis virality scoring.
            </div>
            <div className="skeleton-line" style={{ width: '92%' }} />
            <div className="skeleton-line" style={{ width: '80%' }} />
            <div className="skeleton-line" style={{ width: '68%' }} />
          </div>
        </div>
      </section>
    );
  }

  if (clip.status === 'error') {
    return (
      <section className="panel" aria-label="Transcript error">
        <div className="panel-header">
          <span className="panel-title">Transcript-Driven Clip Editor</span>
          <span className="tag tag-danger">Pipeline Fault</span>
        </div>
        <div className="panel-body" data-testid="transcript-error">
          <div className="alert-banner" role="alert">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <AlertTriangle size={18} style={{ color: 'var(--status-danger)', flexShrink: 0 }} />
              <div>
                <strong>Local Pipeline Interrupted</strong>
                <div style={{ color: 'var(--ink-secondary)', marginTop: 2 }}>
                  {clip.errorMessage || 'FFprobe stream inspection returned a non-zero exit status.'}
                </div>
              </div>
            </div>
            <button type="button" className="btn btn-sm btn-primary" onClick={onRetryClip}>
              Retry Analysis
            </button>
          </div>
        </div>
      </section>
    );
  }

  const activeCount = getActiveSegments(clip.segments).length;
  const cutCount = clip.segments.length - activeCount;
  const fillerCount = clip.segments.filter((s) => s.isFiller && !s.cut).length;
  const composite = calculateCompositeVirality(clip.virality);
  const normalizedQuery = query.trim().toLowerCase();

  return (
    <section className="panel" aria-label="Transcript-driven clip editor">
      <div className="panel-header">
        <span className="panel-title">
          Transcript Editor <span className="mono">({activeCount}/{clip.segments.length} words)</span>
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="tag mono">Budget {formatZarCents(clip.spentCents)}</span>
          <span className="tag tag-violet mono">Score {composite}/100</span>
        </div>
      </div>

      <div className="transcript-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${cutMode ? 'btn-primary' : ''}`}
            aria-pressed={cutMode}
            onClick={() => setCutMode((v) => !v)}
            data-testid="toggle-cut-mode-btn"
          >
            <Scissors size={12} aria-hidden="true" />
            <span>{cutMode ? 'Cut Mode: ON' : 'Cut Mode'}</span>
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={onStripFillers}
            disabled={fillerCount === 0}
            data-testid="strip-fillers-btn"
          >
            <Wand2 size={12} aria-hidden="true" />
            <span>Strip Fillers ({fillerCount})</span>
          </button>

          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={onRestoreAllWords}
            disabled={cutCount === 0}
          >
            <RotateCcw size={12} aria-hidden="true" />
            <span>Restore ({cutCount})</span>
          </button>
        </div>

        <div className="search-input-wrap" style={{ marginBottom: 0, width: 190 }}>
          <Search size={12} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            className="search-input"
            style={{ height: 28 }}
            placeholder="Find word..."
            aria-label="Search transcript"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="panel-body">
        {speakerBlocks.map((block) => (
          <div key={`${block.speaker}-${block.startMs}`} className="speaker-block">
            <div className="speaker-header">
              <span className="speaker-name">{block.speaker}</span>
              <span className="mono" style={{ color: 'var(--ink-muted)' }}>
                {formatTimecode(block.startMs)}
              </span>
            </div>
            <div className="word-flow">
              {block.segments.map((seg) => {
                const isActive = currentTimeMs >= seg.startMs && currentTimeMs < seg.endMs;
                const isMatch =
                  normalizedQuery.length > 0 && seg.word.toLowerCase().includes(normalizedQuery);
                const cls = [
                  'word-chip',
                  isActive ? 'active' : '',
                  seg.cut ? 'cut' : '',
                  seg.isFiller ? 'filler' : '',
                  isMatch ? 'match' : '',
                ]
                  .filter(Boolean)
                  .join(' ');

                return (
                  <button
                    key={seg.id}
                    type="button"
                    className={cls}
                    title={`${formatTimecode(seg.startMs)} | Confidence ${Math.round(seg.confidence * 100)}% | ${cutMode ? 'Click to toggle cut' : 'Click to seek (Shift+Click to cut)'}`}
                    onClick={(e) => {
                      if (cutMode || e.shiftKey) {
                        onToggleWordCut(seg.id);
                      } else {
                        onSeek(seg.startMs);
                      }
                    }}
                  >
                    {seg.word}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <div className="telemetry-strip" aria-label="Virality scoring telemetry">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="panel-title">
              <Sparkles size={12} aria-hidden="true" /> 4-Axis Virality Telemetry
            </span>
            <span className="mono" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
              Composite {composite}/100
            </span>
          </div>

          <div className="virality-grid">
            {[
              { label: 'Hook', value: clip.virality.hook },
              { label: 'Engagement', value: clip.virality.engagement },
              { label: 'Value', value: clip.virality.value },
              { label: 'Shareability', value: clip.virality.shareability },
            ].map((axis) => (
              <div key={axis.label} className="score-cell">
                <div className="score-label">{axis.label}</div>
                <div className="score-val tabular">{axis.value}</div>
                <div className="score-bar" aria-hidden="true">
                  <div className="score-bar-fill" style={{ width: `${axis.value}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="rationale-box">{clip.virality.rationale}</div>
        </div>
      </div>
    </section>
  );
}

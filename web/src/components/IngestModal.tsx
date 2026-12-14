import { AlertTriangle, FileVideo, Upload, X } from 'lucide-react';
import { useState } from 'react';
import type { AspectRatio } from '../types/studio';

interface IngestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onIngestSubmit: (payload: {
    title: string;
    sourceFile: string;
    aspectRatio: AspectRatio;
    language: string;
  }) => void;
}

const ALLOWED_EXTENSIONS = ['.mp4', '.mov', '.mkv', '.webm'];

export function IngestModal({ isOpen, onClose, onIngestSubmit }: IngestModalProps) {
  const [title, setTitle] = useState('Executive Board Strategy Update - Clip 04');
  const [sourceFile, setSourceFile] = useState('/media/ingest/board_strategy_q4_1080p.mp4');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  const [language, setLanguage] = useState('en');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  function validateAndSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedFile = sourceFile.trim();
    if (!trimmedTitle) {
      setError('Clip title is required.');
      return;
    }
    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) =>
      trimmedFile.toLowerCase().endsWith(ext),
    );
    if (!hasValidExt) {
      setError('Unsupported container format. Use .mp4, .mov, .mkv, or .webm.');
      return;
    }
    setError(null);
    onIngestSubmit({
      title: trimmedTitle,
      sourceFile: trimmedFile,
      aspectRatio,
      language,
    });
    onClose();
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="ingest-modal-title">
      <div className="modal-card" data-testid="ingest-modal">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileVideo size={16} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
            <h2 id="ingest-modal-title" style={{ fontSize: 15, fontWeight: 700 }}>
              Sovereign Video Ingest
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={onClose}
            aria-label="Close ingest dialog"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={validateAndSubmit}>
          <div className="modal-body">
            {error && (
              <div className="alert-banner" role="alert">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <AlertTriangle size={14} style={{ color: 'var(--status-danger)' }} aria-hidden="true" />
                  {error}
                </span>
              </div>
            )}

            <label className="dropzone">
              <input
                type="file"
                accept="video/mp4,video/quicktime,video/webm,.mkv"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setSourceFile(`/media/ingest/${file.name}`);
                    setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
                    setError(null);
                  }
                }}
              />
              <Upload size={20} style={{ color: 'var(--accent-primary)', marginBottom: 6 }} aria-hidden="true" />
              <div style={{ fontWeight: 600 }}>Select local media file or specify sovereign path</div>
              <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 2 }}>
                Processed 100% locally via Whisper.cpp and FFmpeg. Zero cloud upload.
              </div>
            </label>

            <div className="field">
              <label htmlFor="ingest-title">Clip Title</label>
              <input
                id="ingest-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="ingest-source">Source Media Path</label>
              <input
                id="ingest-source"
                type="text"
                className="mono"
                value={sourceFile}
                onChange={(e) => setSourceFile(e.target.value)}
              />
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="ingest-aspect">Target Output Aspect</label>
                <select
                  id="ingest-aspect"
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                >
                  <option value="9:16">9:16 Vertical (1080x1920)</option>
                  <option value="16:9">16:9 Widescreen (1920x1080)</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="ingest-lang">Transcription Language</label>
                <select
                  id="ingest-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                >
                  <option value="en">English (en)</option>
                  <option value="af">Afrikaans (af)</option>
                  <option value="zu">isiZulu (zu)</option>
                  <option value="fr">French (fr)</option>
                  <option value="de">German (de)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" data-testid="confirm-ingest-btn">
              Run Local Ingest Pipeline
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { AlertTriangle, FolderOpen, Loader2, Plus, Search } from 'lucide-react';
import type { ClipProject } from '../types/studio';
import { calculateCompositeVirality, formatTimecode } from '../utils/exporters';

interface ClipRailProps {
  clips: ClipProject[];
  activeClipId: string | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSelectClip: (id: string) => void;
  onOpenIngest: () => void;
  onSimulateError: () => void;
}

export function ClipRail({
  clips,
  activeClipId,
  searchQuery,
  onSearchChange,
  onSelectClip,
  onOpenIngest,
  onSimulateError,
}: ClipRailProps) {
  const filtered = clips.filter((clip) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      clip.title.toLowerCase().includes(q) ||
      clip.sourceFile.toLowerCase().includes(q) ||
      clip.id.toLowerCase().includes(q)
    );
  });

  return (
    <aside className="panel" aria-label="Project clips">
      <div className="panel-header">
        <span className="panel-title">
          Project Bin <span className="mono">({clips.length})</span>
        </span>
        <button
          type="button"
          className="btn btn-sm"
          onClick={onOpenIngest}
          aria-label="Add new clip"
        >
          <Plus size={12} aria-hidden="true" />
          <span>Add</span>
        </button>
      </div>

      <div className="panel-body">
        <div className="search-input-wrap">
          <Search size={13} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            className="search-input"
            placeholder="Filter clips or source files..."
            aria-label="Filter clips"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        {filtered.length === 0 ? (
          <div className="state-box" data-testid="clip-rail-empty">
            <FolderOpen size={20} style={{ color: 'var(--ink-muted)' }} aria-hidden="true" />
            <div className="state-title">No matching clips</div>
            <div className="state-desc">
              Adjust your search filter or ingest a new sovereign media asset.
            </div>
            <button type="button" className="btn btn-sm btn-primary" onClick={onOpenIngest}>
              Ingest Media
            </button>
          </div>
        ) : (
          <div className="clip-list" role="list">
            {filtered.map((clip) => {
              const composite = calculateCompositeVirality(clip.virality);
              const isSelected = clip.id === activeClipId;
              return (
                <button
                  key={clip.id}
                  type="button"
                  role="listitem"
                  className="clip-card"
                  aria-pressed={isSelected}
                  onClick={() => onSelectClip(clip.id)}
                  data-testid={`clip-item-${clip.id}`}
                >
                  <div className="clip-card-title">{clip.title}</div>
                  <div className="clip-meta-row">
                    <span className="mono">{formatTimecode(clip.durationMs)}</span>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <span className="tag">{clip.aspectRatio}</span>
                      {clip.status === 'processing' && (
                        <span className="tag tag-warning">
                          <Loader2 size={10} aria-hidden="true" /> Processing
                        </span>
                      )}
                      {clip.status === 'error' && (
                        <span className="tag tag-danger">
                          <AlertTriangle size={10} aria-hidden="true" /> Error
                        </span>
                      )}
                      {clip.status === 'ready' && (
                        <span className="tag tag-violet mono">V {composite}</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid var(--border-hairline)' }}>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            style={{ width: '100%' }}
            onClick={onSimulateError}
          >
            Test Pipeline Diagnostics
          </button>
        </div>
      </div>
    </aside>
  );
}

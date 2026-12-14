import { useEffect, useState } from 'react';
import {
  Contrast,
  Download,
  Film,
  Keyboard,
  Moon,
  Scissors,
  Settings,
  Sun,
  Upload,
} from 'lucide-react';
import type { BrandKit, StudioView, ThemeMode } from '../types/studio';
import { formatZarCents } from '../utils/exporters';

interface SessionHeaderProps {
  brandKits: BrandKit[];
  activeKitId: string;
  onSelectKit: (id: string) => void;
  activeView: StudioView;
  onSelectView: (view: StudioView) => void;
  theme: ThemeMode;
  onSelectTheme: (theme: ThemeMode) => void;
  exportCount: number;
  totalSpentCents: number;
  budgetCapCents: number;
  onOpenIngest: () => void;
  onOpenShortcuts: () => void;
}

export function SessionHeader({
  brandKits,
  activeKitId,
  onSelectKit,
  activeView,
  onSelectView,
  theme,
  onSelectTheme,
  exportCount,
  totalSpentCents,
  budgetCapCents,
  onOpenIngest,
  onOpenShortcuts,
}: SessionHeaderProps) {
  const [calmMode, setCalmMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('pycentric_calm_mode') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.dataset.calm = calmMode ? 'true' : 'false';
    try {
      window.localStorage.setItem('pycentric_calm_mode', String(calmMode));
    } catch {
      // Ignore storage errors
    }
  }, [calmMode]);

  return (
    <header className="session-header" role="banner">
      <div className="header-group">
        <div className="brand-mark">
          <div className="brand-icon" aria-hidden="true">
            <Film size={16} />
          </div>
          <div>
            <span className="brand-title">PyCentric Sovereign Clip Studio</span>
            <span className="brand-subtitle">Enterprise Media Engine v1.0</span>
          </div>
        </div>

        <div className="divider-v" aria-hidden="true" />

        <label htmlFor="brand-kit-select" className="skip-link">
          Workspace Brand Kit
        </label>
        <select
          id="brand-kit-select"
          aria-label="Workspace Brand Kit"
          className="kit-select"
          value={activeKitId}
          onChange={(e) => onSelectKit(e.target.value)}
        >
          {brandKits.map((kit) => (
            <option key={kit.id} value={kit.id}>
              {kit.name}
            </option>
          ))}
        </select>

        <nav className="nav-tabs" aria-label="Studio navigation">
          <button
            type="button"
            className="nav-tab"
            aria-current={activeView === 'editor' ? 'page' : undefined}
            onClick={() => onSelectView('editor')}
          >
            <Scissors size={13} aria-hidden="true" />
            <span>Clip Editor</span>
          </button>
          <button
            type="button"
            className="nav-tab"
            aria-current={activeView === 'exports' ? 'page' : undefined}
            onClick={() => onSelectView('exports')}
          >
            <Download size={13} aria-hidden="true" />
            <span>Export Queue</span>
            <span className="nav-count">{exportCount}</span>
          </button>
          <button
            type="button"
            className="nav-tab"
            aria-current={activeView === 'settings' ? 'page' : undefined}
            onClick={() => onSelectView('settings')}
          >
            <Settings size={13} aria-hidden="true" />
            <span>Settings</span>
          </button>
        </nav>
      </div>

      <div className="header-group">
        <div className="session-pill" title="Sovereign local processing active - zero external telemetry">
          <span className="status-dot" aria-hidden="true" />
          <span>Local Engine</span>
          <span className="divider-v" style={{ height: 12 }} aria-hidden="true" />
          <span className="mono">
            {formatZarCents(totalSpentCents)} / {formatZarCents(budgetCapCents)}
          </span>
        </div>

        <div className="theme-segmented" role="group" aria-label="Color theme">
          <button
            type="button"
            className="theme-btn"
            aria-pressed={theme === 'dark'}
            onClick={() => onSelectTheme('dark')}
            title="Obsidian Dark"
          >
            <Moon size={12} aria-hidden="true" />
            <span>Dark</span>
          </button>
          <button
            type="button"
            className="theme-btn"
            aria-pressed={theme === 'light'}
            onClick={() => onSelectTheme('light')}
            title="Daylight Ivory"
          >
            <Sun size={12} aria-hidden="true" />
            <span>Light</span>
          </button>
          <button
            type="button"
            className="theme-btn"
            aria-pressed={theme === 'high-contrast'}
            onClick={() => onSelectTheme('high-contrast')}
            title="High-Contrast AAA"
          >
            <Contrast size={12} aria-hidden="true" />
            <span>AAA</span>
          </button>
        </div>

        <button
          type="button"
          className="btn"
          aria-pressed={calmMode}
          onClick={() => setCalmMode((prev) => !prev)}
          title="Calm Mode (reduce motion & saturate)"
          data-testid="calm-mode-toggle"
        >
          <span>{calmMode ? 'Calm: On' : 'Calm'}</span>
        </button>

        <button
          type="button"
          className="btn btn-primary"
          onClick={onOpenIngest}
          data-testid="open-ingest-btn"
        >
          <Upload size={13} aria-hidden="true" />
          <span>Ingest Video</span>
        </button>

        <button
          type="button"
          className="btn btn-icon"
          onClick={onOpenShortcuts}
          aria-label="Keyboard shortcuts"
          title="Keyboard shortcuts (?)"
          data-testid="open-shortcuts-btn"
        >
          <Keyboard size={14} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}

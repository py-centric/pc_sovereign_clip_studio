import type { BrandKit, StudioSettings, ThemeMode } from '../types/studio';
import { formatZarCents } from '../utils/exporters';

interface SettingsViewProps {
  brandKit: BrandKit;
  onUpdateBrandKit: (patch: Partial<BrandKit>) => void;
  settings: StudioSettings;
  onUpdateSettings: (patch: Partial<StudioSettings>) => void;
  theme: ThemeMode;
  onSelectTheme: (theme: ThemeMode) => void;
  onResetOnboarding: () => void;
  onNotify: (msg: string) => void;
}

export function SettingsView({
  brandKit,
  onUpdateBrandKit,
  settings,
  onUpdateSettings,
  theme,
  onSelectTheme,
  onResetOnboarding,
  onNotify,
}: SettingsViewProps) {
  return (
    <div className="page-container" data-testid="settings-view">
      <div className="page-header">
        <div>
          <h1 className="page-title">Workspace &amp; Sovereign Pipeline Settings</h1>
          <p className="page-desc">
            Configure enterprise brand kits, local Whisper.cpp inference models, Kalman crop smoothing, and ZAR integer-cent budget limits.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onNotify('Workspace settings saved to local session')}
        >
          Save Configuration
        </button>
      </div>

      <div className="form-grid-2" style={{ gap: 18 }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="card-title">Active Brand Kit ({brandKit.id})</div>

          <div className="field">
            <label htmlFor="kit-name-input">Workspace Name</label>
            <input
              id="kit-name-input"
              type="text"
              value={brandKit.name}
              onChange={(e) => onUpdateBrandKit({ name: e.target.value })}
            />
          </div>

          <div className="field">
            <label htmlFor="kit-org-input">Legal Entity / Organization</label>
            <input
              id="kit-org-input"
              type="text"
              value={brandKit.organization}
              onChange={(e) => onUpdateBrandKit({ organization: e.target.value })}
            />
          </div>

          <div className="field">
            <label htmlFor="kit-watermark-input">Broadcast Watermark Burn-In</label>
            <input
              id="kit-watermark-input"
              type="text"
              className="mono"
              value={brandKit.watermarkLabel}
              onChange={(e) => onUpdateBrandKit({ watermarkLabel: e.target.value })}
            />
          </div>

          <div className="field">
            <label htmlFor="kit-budget-input">
              Monthly Compute Budget Cap (ZAR Cents) -{' '}
              <span className="mono">{formatZarCents(brandKit.budgetCapCents)}</span>
            </label>
            <input
              id="kit-budget-input"
              type="number"
              min={10000}
              step={10000}
              className="mono"
              value={brandKit.budgetCapCents}
              onChange={(e) => onUpdateBrandKit({ budgetCapCents: Math.max(0, Number(e.target.value)) })}
            />
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="card-title">Sovereign Local Engine</div>

          <div className="field">
            <label htmlFor="whisper-model-select">Whisper.cpp Local Model</label>
            <select
              id="whisper-model-select"
              value={settings.whisperModel}
              onChange={(e) =>
                onUpdateSettings({
                  whisperModel: e.target.value as StudioSettings['whisperModel'],
                })
              }
            >
              <option value="ggml-base.en">ggml-base.en (Fast CPU / Low RAM)</option>
              <option value="ggml-small.en">ggml-small.en (Balanced Accuracy)</option>
              <option value="ggml-medium.en">ggml-medium.en (Broadcast Precision)</option>
            </select>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="kalman-q">Kalman Process Noise (Q)</label>
              <input
                id="kalman-q"
                type="number"
                step={0.005}
                min={0.001}
                max={0.5}
                className="mono"
                value={settings.kalmanProcessNoise}
                onChange={(e) => onUpdateSettings({ kalmanProcessNoise: Number(e.target.value) })}
              />
            </div>

            <div className="field">
              <label htmlFor="kalman-r">Kalman Measurement Noise (R)</label>
              <input
                id="kalman-r"
                type="number"
                step={0.05}
                min={0.01}
                max={1.0}
                className="mono"
                value={settings.kalmanMeasurementNoise}
                onChange={(e) => onUpdateSettings({ kalmanMeasurementNoise: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="toggle-row">
            <span>Auto-strip filler words (um, uh, like) on ingest</span>
            <input
              type="checkbox"
              aria-label="Auto-strip filler words on ingest"
              checked={settings.autoStripFillers}
              onChange={(e) => onUpdateSettings({ autoStripFillers: e.target.checked })}
            />
          </div>
        </div>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="card-title">Accessibility &amp; Appearance (WCAG 2.2 AA/AAA)</div>
        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="settings-theme-select">Studio Theme</label>
            <select
              id="settings-theme-select"
              value={theme}
              onChange={(e) => onSelectTheme(e.target.value as ThemeMode)}
            >
              <option value="dark">Obsidian Dark (#0B0F19)</option>
              <option value="light">Daylight Ivory (#F8F7FC)</option>
              <option value="high-contrast">High-Contrast AAA (#000000)</option>
            </select>
          </div>

          <div className="toggle-row" style={{ alignSelf: 'end', height: 32 }}>
            <span>Enforce Reduced Motion</span>
            <input
              type="checkbox"
              aria-label="Enforce Reduced Motion"
              checked={settings.enforceReducedMotion}
              onChange={(e) => onUpdateSettings({ enforceReducedMotion: e.target.checked })}
            />
          </div>
        </div>

        <div>
          <button type="button" className="btn btn-sm" onClick={onResetOnboarding}>
            Re-open Quick Start Onboarding Guide
          </button>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { ClipRail } from './components/ClipRail';
import { ExportQueueView } from './components/ExportQueueView';
import { IngestModal } from './components/IngestModal';
import { OnboardingBanner } from './components/OnboardingBanner';
import { PreviewStage } from './components/PreviewStage';
import { SessionHeader } from './components/SessionHeader';
import { SettingsView } from './components/SettingsView';
import { ShortcutsModal } from './components/ShortcutsModal';
import { TranscriptEditor } from './components/TranscriptEditor';
import {
  DEFAULT_CAPTION_STYLE,
  DEFAULT_SETTINGS,
  INITIAL_BRAND_KITS,
  INITIAL_CLIPS,
  INITIAL_EXPORTS,
} from './data/fixtures';
import type {
  AspectRatio,
  BrandKit,
  CaptionStyleConfig,
  ClipProject,
  ExportFormat,
  ExportJob,
  SafeZonePreset,
  StudioSettings,
  StudioView,
  ThemeMode,
} from './types/studio';

export function App() {
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [activeView, setActiveView] = useState<StudioView>('editor');
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [brandKits, setBrandKits] = useState<BrandKit[]>(INITIAL_BRAND_KITS);
  const [activeKitId, setActiveKitId] = useState<string>(INITIAL_BRAND_KITS[0].id);
  const [clips, setClips] = useState<ClipProject[]>(INITIAL_CLIPS);
  const [activeClipId, setActiveClipId] = useState<string | null>(INITIAL_CLIPS[0].id);
  const [clipSearch, setClipSearch] = useState('');
  const [exportsList, setExportsList] = useState<ExportJob[]>(INITIAL_EXPORTS);
  const [captionStyle, setCaptionStyle] = useState<CaptionStyleConfig>(DEFAULT_CAPTION_STYLE);
  const [settings, setSettings] = useState<StudioSettings>(DEFAULT_SETTINGS);

  const [safeZone, setSafeZone] = useState<SafeZonePreset>('tiktok-reels');
  const [showKalmanOverlay, setShowKalmanOverlay] = useState(true);
  const [currentTimeMs, setCurrentTimeMs] = useState(1450);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);

  const [ingestOpen, setIngestOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const activeKit = useMemo(
    () => brandKits.find((k) => k.id === activeKitId) ?? brandKits[0],
    [brandKits, activeKitId],
  );

  const activeClip = useMemo(
    () => clips.find((c) => c.id === activeClipId) ?? null,
    [clips, activeClipId],
  );

  const totalSpentCents = useMemo(
    () => clips.reduce((acc, c) => acc + c.spentCents, 0),
    [clips],
  );

  function notify(message: string) {
    setToast(message);
  }

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-reduced-motion',
      settings.enforceReducedMotion ? 'true' : 'false',
    );
  }, [settings.enforceReducedMotion]);

  // Playback timer
  useEffect(() => {
    if (!isPlaying || !activeClip) return;
    const interval = window.setInterval(() => {
      setCurrentTimeMs((prev) => {
        const next = prev + 50 * playbackRate;
        if (next >= activeClip.durationMs) {
          setIsPlaying(false);
          return 0;
        }
        return next;
      });
    }, 50);
    return () => window.clearInterval(interval);
  }, [isPlaying, playbackRate, activeClip]);

  // Global keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        setIngestOpen(false);
        setShortcutsOpen(false);
        return;
      }

      if (isTyping) return;

      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      } else if (e.key === ' ' && activeView === 'editor' && activeClip?.status === 'ready') {
        e.preventDefault();
        setIsPlaying((v) => !v);
      } else if (e.key.toLowerCase() === 'j' && activeClip) {
        setCurrentTimeMs((t) => Math.max(0, t - 2000));
      } else if (e.key.toLowerCase() === 'l' && activeClip) {
        setCurrentTimeMs((t) => Math.min(activeClip.durationMs, t + 2000));
      } else if (e.key === '1') {
        setActiveView('editor');
      } else if (e.key === '2') {
        setActiveView('exports');
      } else if (e.key === '3') {
        setActiveView('settings');
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, activeClip]);

  function handleSelectKit(kitId: string) {
    setActiveKitId(kitId);
    const kit = brandKits.find((k) => k.id === kitId);
    if (kit) {
      setCaptionStyle((prev) => ({
        ...prev,
        fontFamily: kit.captionFont,
        highlightColor: kit.primaryAccent,
      }));
      notify(`Switched workspace to ${kit.name}`);
    }
  }

  function handleSelectClip(clipId: string) {
    setActiveClipId(clipId);
    setCurrentTimeMs(0);
    setIsPlaying(false);
  }

  function handleAspectChange(aspect: AspectRatio) {
    if (!activeClip) return;
    setClips((prev) =>
      prev.map((c) => (c.id === activeClip.id ? { ...c, aspectRatio: aspect } : c)),
    );
    if (aspect === '16:9' && safeZone === 'tiktok-reels') {
      setSafeZone('broadcast-16-9');
    } else if (aspect === '9:16' && safeZone === 'broadcast-16-9') {
      setSafeZone('tiktok-reels');
    }
  }

  function handleToggleWordCut(wordId: string) {
    if (!activeClip) return;
    setClips((prev) =>
      prev.map((c) =>
        c.id === activeClip.id
          ? {
              ...c,
              segments: c.segments.map((s) =>
                s.id === wordId ? { ...s, cut: !s.cut } : s,
              ),
            }
          : c,
      ),
    );
  }

  function handleStripFillers() {
    if (!activeClip) return;
    let stripped = 0;
    setClips((prev) =>
      prev.map((c) => {
        if (c.id !== activeClip.id) return c;
        return {
          ...c,
          segments: c.segments.map((s) => {
            if (s.isFiller && !s.cut) {
              stripped += 1;
              return { ...s, cut: true };
            }
            return s;
          }),
        };
      }),
    );
    notify(`Stripped ${stripped} filler word(s) from transcript`);
  }

  function handleRestoreAllWords() {
    if (!activeClip) return;
    setClips((prev) =>
      prev.map((c) =>
        c.id === activeClip.id
          ? { ...c, segments: c.segments.map((s) => ({ ...s, cut: false })) }
          : c,
      ),
    );
    notify('Restored all cut words in clip');
  }

  function handleIngestSubmit(payload: {
    title: string;
    sourceFile: string;
    aspectRatio: AspectRatio;
    language: string;
  }) {
    const newId = `clip-ingest-${Date.now().toString().slice(-4)}`;
    const processingClip: ClipProject = {
      id: newId,
      title: payload.title,
      sourceFile: payload.sourceFile,
      brandKitId: activeKit.id,
      status: 'processing',
      durationMs: 14000,
      fps: 30,
      sourceWidth: 1920,
      sourceHeight: 1080,
      aspectRatio: payload.aspectRatio,
      budgetCents: activeKit.budgetCapCents,
      spentCents: 6500,
      createdAt: new Date().toISOString(),
      segments: [],
      cropWindows: INITIAL_CLIPS[0].cropWindows,
      virality: {
        hook: 87,
        engagement: 84,
        value: 90,
        shareability: 83,
        rationale: `Ingested locally (${payload.language}) via ${settings.whisperModel} with zero external upload.`,
      },
    };

    setClips((prev) => [processingClip, ...prev]);
    setActiveClipId(newId);
    setActiveView('editor');
    notify(`Ingesting ${payload.title} locally...`);

    window.setTimeout(() => {
      const generatedWords = [
        'Sovereign',
        'enterprise',
        'video',
        'ingest',
        'completed',
        'locally',
        'with',
        'deterministic',
        'Kalman',
        'crop',
        'tracking',
        'and',
        'WCAG',
        'AAA',
        'captions.',
      ];
      let cursor = 0;
      const segments = generatedWords.map((word, idx) => {
        const dur = Math.max(260, word.length * 65);
        const seg = {
          id: `${newId}-w-${idx}`,
          startMs: cursor,
          endMs: cursor + dur,
          word,
          confidence: 0.96,
          speaker: 'Executive Speaker',
          cut: false,
          isFiller: false,
        };
        cursor += dur + 75;
        return seg;
      });

      setClips((prev) =>
        prev.map((c) =>
          c.id === newId
            ? { ...c, status: 'ready', durationMs: cursor + 400, segments }
            : c,
        ),
      );
      notify(`Ingest complete: ${payload.title}`);
    }, 900);
  }

  function handleSimulateError() {
    const errId = 'clip-diag-fault';
    const existing = clips.find((c) => c.id === errId);
    if (existing) {
      setActiveClipId(errId);
      return;
    }
    const faultClip: ClipProject = {
      ...INITIAL_CLIPS[0],
      id: errId,
      title: 'Diagnostics Check - Corrupted Codec Stream',
      sourceFile: '/media/ingest/corrupt_stream_sample.mov',
      status: 'error',
      errorMessage:
        'FFprobe detected unsupported HEVC 10-bit variable frame rate stream. Transcode to CFR H.264 or retry.',
    };
    setClips((prev) => [faultClip, ...prev]);
    setActiveClipId(errId);
  }

  function handleRetryClip() {
    if (!activeClip) return;
    setClips((prev) =>
      prev.map((c) =>
        c.id === activeClip.id
          ? { ...c, status: 'ready', errorMessage: undefined }
          : c,
      ),
    );
    notify(`Recovered pipeline for ${activeClip.title}`);
  }

  function handleAddExport(clipId: string, format: ExportFormat, aspectRatio: AspectRatio) {
    const clip = clips.find((c) => c.id === clipId);
    if (!clip) return;
    const jobId = `exp-${Math.floor(9100 + Math.random() * 899)}`;
    const resolution =
      format === 'MP4'
        ? aspectRatio === '9:16'
          ? '1080x1920 @ 30fps'
          : '1920x1080 @ 30fps'
        : format === 'JSON'
          ? 'ClipManifest v1'
          : 'UTF-8 Timecoded';

    const newJob: ExportJob = {
      id: jobId,
      clipId: clip.id,
      clipTitle: clip.title,
      format,
      aspectRatio,
      resolution,
      status: 'completed',
      progress: 100,
      createdAt: 'Just now',
      sizeLabel: format === 'MP4' ? '14.2 MB' : '2.4 KB',
    };
    setExportsList((prev) => [newJob, ...prev]);
    notify(`Queued and built ${format} (${aspectRatio}) export ${jobId}`);
  }

  function handleQueueExportFromStage() {
    if (!activeClip) return;
    handleAddExport(activeClip.id, 'MP4', activeClip.aspectRatio);
    setActiveView('exports');
  }

  function handleRetryExport(jobId: string) {
    setExportsList((prev) =>
      prev.map((j) =>
        j.id === jobId
          ? {
              ...j,
              status: 'completed',
              progress: 100,
              sizeLabel: '3.2 KB',
              errorMessage: undefined,
            }
          : j,
      ),
    );
    notify(`Resumed and completed export ${jobId}`);
  }

  function handleDeleteExport(jobId: string) {
    setExportsList((prev) => prev.filter((j) => j.id !== jobId));
  }

  function handleClearCompleted() {
    setExportsList((prev) => prev.filter((j) => j.status !== 'completed'));
    notify('Cleared completed jobs from export queue');
  }

  return (
    <div className="studio-shell">
      <a href="#main-workspace" className="skip-link">
        Skip to studio workspace
      </a>

      <SessionHeader
        brandKits={brandKits}
        activeKitId={activeKit.id}
        onSelectKit={handleSelectKit}
        activeView={activeView}
        onSelectView={setActiveView}
        theme={theme}
        onSelectTheme={setTheme}
        exportCount={exportsList.length}
        totalSpentCents={totalSpentCents}
        budgetCapCents={activeKit.budgetCapCents}
        onOpenIngest={() => setIngestOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      {showOnboarding && activeView === 'editor' && (
        <OnboardingBanner
          onDismiss={() => setShowOnboarding(false)}
          onStartIngest={() => setIngestOpen(true)}
        />
      )}

      <main id="main-workspace" className="studio-main" tabIndex={-1}>
        {activeView === 'editor' && (
          <div className="editor-grid">
            <ClipRail
              clips={clips}
              activeClipId={activeClipId}
              searchQuery={clipSearch}
              onSearchChange={setClipSearch}
              onSelectClip={handleSelectClip}
              onOpenIngest={() => setIngestOpen(true)}
              onSimulateError={handleSimulateError}
            />

            <TranscriptEditor
              clip={activeClip}
              currentTimeMs={currentTimeMs}
              onSeek={setCurrentTimeMs}
              onToggleWordCut={handleToggleWordCut}
              onStripFillers={handleStripFillers}
              onRestoreAllWords={handleRestoreAllWords}
              onRetryClip={handleRetryClip}
            />

            <PreviewStage
              clip={activeClip}
              brandKit={activeKit}
              aspectRatio={activeClip?.aspectRatio ?? '9:16'}
              onAspectChange={handleAspectChange}
              safeZone={safeZone}
              onSafeZoneChange={setSafeZone}
              showKalmanOverlay={showKalmanOverlay}
              onToggleKalmanOverlay={() => setShowKalmanOverlay((v) => !v)}
              captionStyle={captionStyle}
              onCaptionStyleChange={(patch) =>
                setCaptionStyle((prev) => ({ ...prev, ...patch }))
              }
              currentTimeMs={currentTimeMs}
              isPlaying={isPlaying}
              playbackRate={playbackRate}
              onTogglePlay={() => setIsPlaying((v) => !v)}
              onSeek={setCurrentTimeMs}
              onPlaybackRateChange={setPlaybackRate}
              onQueueExport={handleQueueExportFromStage}
            />
          </div>
        )}

        {activeView === 'exports' && (
          <ExportQueueView
            clips={clips}
            exportsList={exportsList}
            captionStyle={captionStyle}
            brandKit={activeKit}
            onAddExport={handleAddExport}
            onRetryExport={handleRetryExport}
            onDeleteExport={handleDeleteExport}
            onClearCompleted={handleClearCompleted}
            onNotify={notify}
          />
        )}

        {activeView === 'settings' && (
          <SettingsView
            brandKit={activeKit}
            onUpdateBrandKit={(patch) =>
              setBrandKits((prev) =>
                prev.map((k) => (k.id === activeKit.id ? { ...k, ...patch } : k)),
              )
            }
            settings={settings}
            onUpdateSettings={(patch) =>
              setSettings((prev) => ({ ...prev, ...patch }))
            }
            theme={theme}
            onSelectTheme={setTheme}
            onResetOnboarding={() => {
              setShowOnboarding(true);
              setActiveView('editor');
              notify('Quick Start Onboarding Guide restored');
            }}
            onNotify={notify}
          />
        )}
      </main>

      <IngestModal
        isOpen={ingestOpen}
        onClose={() => setIngestOpen(false)}
        onIngestSubmit={handleIngestSubmit}
      />

      <ShortcutsModal
        isOpen={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;

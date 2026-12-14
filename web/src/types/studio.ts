export type ThemeMode = 'dark' | 'light' | 'high-contrast';

export type StudioView = 'editor' | 'exports' | 'settings';

export type AspectRatio = '9:16' | '16:9';

export type SafeZonePreset = 'none' | 'tiktok-reels' | 'youtube-shorts' | 'broadcast-16-9';

export type CaptionAnimation = 'karaoke' | 'word-pop' | 'broadcast-line' | 'static';

export type CaptionPosition = 'bottom' | 'center' | 'top';

export type ExportFormat = 'MP4' | 'SRT' | 'VTT' | 'ASS' | 'JSON';

export type ExportStatus = 'queued' | 'rendering' | 'completed' | 'failed';

export interface WordSegment {
  id: string;
  startMs: number;
  endMs: number;
  word: string;
  confidence: number;
  speaker: string;
  cut?: boolean;
  isFiller?: boolean;
}

export interface CropWindow {
  frameIdx: number;
  x: number;
  y: number;
  width: number;
  height: number;
  faceConfidence: number;
}

export interface ViralityAxes {
  hook: number;
  engagement: number;
  value: number;
  shareability: number;
  rationale: string;
}

export interface BrandKit {
  id: string;
  name: string;
  organization: string;
  primaryAccent: string;
  captionFont: string;
  defaultAspect: AspectRatio;
  budgetCapCents: number;
  watermarkLabel: string;
}

export interface CaptionStyleConfig {
  fontFamily: string;
  fontSize: number;
  position: CaptionPosition;
  animation: CaptionAnimation;
  highlightColor: string;
  highContrastBackdrop: boolean;
  showSpeakerLabels: boolean;
  maxWordsPerLine: number;
}

export interface ClipProject {
  id: string;
  title: string;
  sourceFile: string;
  brandKitId: string;
  status: 'ready' | 'processing' | 'error';
  errorMessage?: string;
  durationMs: number;
  fps: number;
  sourceWidth: number;
  sourceHeight: number;
  aspectRatio: AspectRatio;
  budgetCents: number;
  spentCents: number;
  createdAt: string;
  segments: WordSegment[];
  cropWindows: CropWindow[];
  virality: ViralityAxes;
}

export interface ExportJob {
  id: string;
  clipId: string;
  clipTitle: string;
  format: ExportFormat;
  aspectRatio: AspectRatio;
  resolution: string;
  status: ExportStatus;
  progress: number;
  createdAt: string;
  sizeLabel: string;
  errorMessage?: string;
}

export interface StudioSettings {
  whisperModel: 'ggml-base.en' | 'ggml-small.en' | 'ggml-medium.en';
  kalmanProcessNoise: number;
  kalmanMeasurementNoise: number;
  defaultBudgetCapCents: number;
  enforceReducedMotion: boolean;
  autoStripFillers: boolean;
}

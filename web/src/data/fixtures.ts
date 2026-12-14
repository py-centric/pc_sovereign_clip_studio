import type {
  BrandKit,
  CaptionStyleConfig,
  ClipProject,
  CropWindow,
  ExportJob,
  StudioSettings,
  WordSegment,
} from '../types/studio';

export const INITIAL_BRAND_KITS: BrandKit[] = [
  {
    id: 'kit-pycentric',
    name: 'PyCentric Enterprise Media',
    organization: 'PyCentric Systems (Pty) Ltd',
    primaryAccent: '#7C3AED',
    captionFont: 'Inter',
    defaultAspect: '9:16',
    budgetCapCents: 781000,
    watermarkLabel: 'PYCENTRIC SOVEREIGN',
  },
  {
    id: 'kit-fintech',
    name: 'Johannesburg FinTech Summit',
    organization: 'ZA FinTech Executive Council',
    primaryAccent: '#6D28D9',
    captionFont: 'IBM Plex Sans',
    defaultAspect: '16:9',
    budgetCapCents: 1250000,
    watermarkLabel: 'FINTECH SUMMIT ZA',
  },
  {
    id: 'kit-broadcast',
    name: 'Public Sector Broadcast Unit',
    organization: 'Sovereign Digital Communications',
    primaryAccent: '#5B21B6',
    captionFont: 'System UI',
    defaultAspect: '9:16',
    budgetCapCents: 950000,
    watermarkLabel: 'SOVEREIGN BROADCAST',
  },
];

export const DEFAULT_CAPTION_STYLE: CaptionStyleConfig = {
  fontFamily: 'Inter',
  fontSize: 44,
  position: 'bottom',
  animation: 'karaoke',
  highlightColor: '#7C3AED',
  highContrastBackdrop: true,
  showSpeakerLabels: true,
  maxWordsPerLine: 4,
};

export const DEFAULT_SETTINGS: StudioSettings = {
  whisperModel: 'ggml-base.en',
  kalmanProcessNoise: 0.01,
  kalmanMeasurementNoise: 0.1,
  defaultBudgetCapCents: 781000,
  enforceReducedMotion: false,
  autoStripFillers: false,
};

function buildSegments(
  speaker: string,
  words: string[],
  startOffsetMs = 0,
): WordSegment[] {
  const fillers = new Set(['um', 'uh', 'like']);
  let cursor = startOffsetMs;
  return words.map((word, idx) => {
    const clean = word.replace(/[.,?!]/g, '').toLowerCase();
    const dur = Math.max(240, word.length * 68);
    const seg: WordSegment = {
      id: `seg-${startOffsetMs}-${idx}`,
      startMs: cursor,
      endMs: cursor + dur,
      word,
      confidence: Number((0.97 - (idx % 5) * 0.015).toFixed(3)),
      speaker,
      isFiller: fillers.has(clean),
      cut: false,
    };
    cursor += dur + 70;
    return seg;
  });
}

function buildCropWindows(frameCount: number, phaseShift = 0): CropWindow[] {
  const windows: CropWindow[] = [];
  for (let i = 0; i < frameCount; i += 5) {
    const t = i / 30;
    const x = 0.218 + 0.065 * Math.sin(t * 0.7 + phaseShift);
    const y = 0.0 + 0.02 * Math.cos(t * 0.4 + phaseShift);
    windows.push({
      frameIdx: i,
      x: Number(Math.max(0.05, Math.min(0.38, x)).toFixed(4)),
      y: Number(Math.max(0, Math.min(0.06, y)).toFixed(4)),
      width: 0.5625,
      height: 1.0,
      faceConfidence: Number((0.93 + 0.04 * Math.sin(t)).toFixed(3)),
    });
  }
  return windows;
}

const keynoteSegments = [
  ...buildSegments(
    'Dr. N. Khumalo (CTO)',
    [
      'Stop',
      'sending',
      'confidential',
      'executive',
      'video',
      'to',
      'offshore',
      'SaaS',
      'clouds.',
      'Um,',
      'with',
      'PyCentric',
      'Sovereign',
      'Clip',
      'Studio,',
      'every',
      'frame,',
      'transcript,',
      'and',
      'Kalman',
      'crop',
      'runs',
      'locally',
      'under',
      'POPIA',
      'governance.',
    ],
    0,
  ),
  ...buildSegments(
    'T. Mokoena (VP Product)',
    [
      'Watch',
      'how',
      'transcript-driven',
      'editing',
      'cuts',
      'uh,',
      'production',
      'turnaround',
      'by',
      '78%',
      'while',
      'keeping',
      'WCAG',
      'AAA',
      'captions',
      'locked',
      'inside',
      'every',
      '9:16',
      'safe',
      'zone.',
    ],
    11400,
  ),
];

const fintechSegments = buildSegments(
  'L. van der Merwe (CFO)',
  [
    'Why',
    'do',
    'enterprise',
    'treasury',
    'teams',
    'require',
    'integer',
    'ZAR',
    'cent',
    'telemetry',
    'on',
    'every',
    'media',
    'render',
    'job?',
    'Because',
    'zero-drift',
    'audit',
    'trails',
    'prevent',
    'silent',
    'cloud',
    'overruns.',
  ],
  0,
);

const complianceSegments = buildSegments(
  'S. Patel (CISO)',
  [
    'Zero',
    'CDN',
    'fonts,',
    'zero',
    'third-party',
    'telemetry,',
    'and',
    'local',
    'Whisper',
    'inference',
    'mean',
    'board',
    'briefings',
    'never',
    'leave',
    'your',
    'sovereign',
    'perimeter.',
  ],
  0,
);

export const INITIAL_CLIPS: ClipProject[] = [
  {
    id: 'clip-q4-keynote-01',
    title: 'Q4 Sovereign Architecture Keynote - Highlight 01',
    sourceFile: '/media/ingest/q4_sovereign_keynote_4k.mp4',
    brandKitId: 'kit-pycentric',
    status: 'ready',
    durationMs: 22000,
    fps: 30,
    sourceWidth: 1920,
    sourceHeight: 1080,
    aspectRatio: '9:16',
    budgetCents: 781000,
    spentCents: 18500,
    createdAt: '2026-12-10T08:15:00Z',
    segments: keynoteSegments,
    cropWindows: buildCropWindows(660, 0),
    virality: {
      hook: 92,
      engagement: 88,
      value: 94,
      shareability: 86,
      rationale:
        'Strong contrarian executive hook in the first 3 seconds. High information density with POPIA compliance proof point and quantified 78% turnaround reduction.',
    },
  },
  {
    id: 'clip-fintech-treasury-02',
    title: 'Treasury ZAR Telemetry Briefing - Clip 02',
    sourceFile: '/media/ingest/fintech_summit_panel_1080p.mp4',
    brandKitId: 'kit-fintech',
    status: 'ready',
    durationMs: 14500,
    fps: 30,
    sourceWidth: 1920,
    sourceHeight: 1080,
    aspectRatio: '16:9',
    budgetCents: 1250000,
    spentCents: 12400,
    createdAt: '2026-12-10T09:42:00Z',
    segments: fintechSegments,
    cropWindows: buildCropWindows(435, 1.1),
    virality: {
      hook: 84,
      engagement: 81,
      value: 91,
      shareability: 79,
      rationale:
        'Direct question-led opener tailored to CFO and FinOps audiences. Strong educational value with clear operational takeaway.',
    },
  },
  {
    id: 'clip-ciso-perimeter-03',
    title: 'Zero-Telemetry Board Security Briefing - Clip 03',
    sourceFile: '/media/ingest/ciso_perimeter_briefing.mp4',
    brandKitId: 'kit-broadcast',
    status: 'ready',
    durationMs: 12000,
    fps: 30,
    sourceWidth: 1920,
    sourceHeight: 1080,
    aspectRatio: '9:16',
    budgetCents: 950000,
    spentCents: 9600,
    createdAt: '2026-12-10T11:05:00Z',
    segments: complianceSegments,
    cropWindows: buildCropWindows(360, 2.2),
    virality: {
      hook: 89,
      engagement: 85,
      value: 90,
      shareability: 82,
      rationale:
        'Concise 12-second executive statement with crisp security checklist structure suitable for LinkedIn and internal board distribution.',
    },
  },
];

export const INITIAL_EXPORTS: ExportJob[] = [
  {
    id: 'exp-9041',
    clipId: 'clip-q4-keynote-01',
    clipTitle: 'Q4 Sovereign Architecture Keynote - Highlight 01',
    format: 'MP4',
    aspectRatio: '9:16',
    resolution: '1080x1920 @ 30fps',
    status: 'completed',
    progress: 100,
    createdAt: '2026-12-10 11:20',
    sizeLabel: '18.4 MB',
  },
  {
    id: 'exp-9042',
    clipId: 'clip-q4-keynote-01',
    clipTitle: 'Q4 Sovereign Architecture Keynote - Highlight 01',
    format: 'SRT',
    aspectRatio: '9:16',
    resolution: 'UTF-8 Timecoded',
    status: 'completed',
    progress: 100,
    createdAt: '2026-12-10 11:21',
    sizeLabel: '2.1 KB',
  },
  {
    id: 'exp-9043',
    clipId: 'clip-fintech-treasury-02',
    clipTitle: 'Treasury ZAR Telemetry Briefing - Clip 02',
    format: 'VTT',
    aspectRatio: '16:9',
    resolution: 'WebVTT 1.0',
    status: 'rendering',
    progress: 64,
    createdAt: '2026-12-10 11:24',
    sizeLabel: '1.8 KB',
  },
  {
    id: 'exp-9044',
    clipId: 'clip-ciso-perimeter-03',
    clipTitle: 'Zero-Telemetry Board Security Briefing - Clip 03',
    format: 'JSON',
    aspectRatio: '9:16',
    resolution: 'ClipManifest v1',
    status: 'failed',
    progress: 38,
    createdAt: '2026-12-10 11:26',
    sizeLabel: '--',
    errorMessage: 'Output volume write lock detected. Retry to resume atomic export.',
  },
];

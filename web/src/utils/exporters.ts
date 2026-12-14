import type {
  AspectRatio,
  BrandKit,
  CaptionStyleConfig,
  ClipProject,
  ViralityAxes,
  WordSegment,
} from '../types/studio';

export function formatTimecode(ms: number): string {
  const safe = Math.max(0, Math.floor(ms));
  const minutes = Math.floor(safe / 60000);
  const seconds = Math.floor((safe % 60000) / 1000);
  const centis = Math.floor((safe % 1000) / 10);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

export function formatSrtTimestamp(ms: number): string {
  const safe = Math.max(0, Math.floor(ms));
  const hours = Math.floor(safe / 3600000);
  const minutes = Math.floor((safe % 3600000) / 60000);
  const seconds = Math.floor((safe % 60000) / 1000);
  const millis = safe % 1000;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')},${String(millis).padStart(3, '0')}`;
}

export function formatVttTimestamp(ms: number): string {
  return formatSrtTimestamp(ms).replace(',', '.');
}

export function formatAssTimestamp(ms: number): string {
  const safe = Math.max(0, Math.floor(ms));
  const hours = Math.floor(safe / 3600000);
  const minutes = Math.floor((safe % 3600000) / 60000);
  const seconds = Math.floor((safe % 60000) / 1000);
  const centis = Math.floor((safe % 1000) / 10);
  return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

export function formatZarCents(cents: number): string {
  const rands = cents / 100;
  return `R ${rands.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function calculateCompositeVirality(v: ViralityAxes): number {
  return Math.round((v.hook + v.engagement + v.value + v.shareability) / 4);
}

export function getActiveSegments(segments: WordSegment[]): WordSegment[] {
  return segments.filter((seg) => !seg.cut);
}

function chunkSegments(segments: WordSegment[], maxWords: number): WordSegment[][] {
  const active = getActiveSegments(segments);
  const groups: WordSegment[][] = [];
  for (let i = 0; i < active.length; i += Math.max(1, maxWords)) {
    groups.push(active.slice(i, i + Math.max(1, maxWords)));
  }
  return groups;
}

export function generateSrt(segments: WordSegment[], maxWordsPerLine = 5): string {
  const groups = chunkSegments(segments, maxWordsPerLine);
  return groups
    .map((group, idx) => {
      const start = formatSrtTimestamp(group[0].startMs);
      const end = formatSrtTimestamp(group[group.length - 1].endMs);
      const text = group.map((w) => w.word).join(' ');
      return `${idx + 1}\n${start} --> ${end}\n${text}\n`;
    })
    .join('\n');
}

export function generateVtt(segments: WordSegment[], maxWordsPerLine = 5): string {
  const groups = chunkSegments(segments, maxWordsPerLine);
  const body = groups
    .map((group) => {
      const start = formatVttTimestamp(group[0].startMs);
      const end = formatVttTimestamp(group[group.length - 1].endMs);
      const text = group.map((w) => w.word).join(' ');
      return `${start} --> ${end}\n${text}\n`;
    })
    .join('\n');
  return `WEBVTT\n\n${body}`;
}

export function generateAss(
  segments: WordSegment[],
  style: CaptionStyleConfig,
  aspect: AspectRatio,
): string {
  const width = aspect === '9:16' ? 1080 : 1920;
  const height = aspect === '9:16' ? 1920 : 1080;
  const alignment = style.position === 'top' ? 8 : style.position === 'center' ? 5 : 2;
  const active = getActiveSegments(segments);

  const header = [
    '[Script Info]',
    'Title: PyCentric Sovereign Clip Studio Captions',
    'ScriptType: v4.00+',
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    'WrapStyle: 2',
    'ScaledBorderAndShadow: yes',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: Default,${style.fontFamily},${style.fontSize},&H00FFFFFF,&H00EDE9FE,&H00000000,&H990B0F19,1,0,0,0,100,100,0,0,1,3,0,${alignment},40,40,96,1`,
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ];

  const lines = active.map((seg) => {
    const start = formatAssTimestamp(seg.startMs);
    const end = formatAssTimestamp(seg.endMs);
    const prefix = style.showSpeakerLabels ? `${seg.speaker}: ` : '';
    return `Dialogue: 0,${start},${end},Default,,0,0,0,,${prefix}${seg.word}`;
  });

  return [...header, ...lines].join('\n');
}

export function generateManifestJson(
  clip: ClipProject,
  style: CaptionStyleConfig,
  brandKit: BrandKit,
): string {
  return JSON.stringify(
    {
      schema_version: '1.0.0',
      job_id: clip.id,
      title: clip.title,
      brand_kit: brandKit.name,
      source_video: clip.sourceFile,
      aspect_ratio: clip.aspectRatio,
      budget_cents: clip.budgetCents,
      spent_cents: clip.spentCents,
      virality: clip.virality,
      caption_style: style,
      active_word_count: getActiveSegments(clip.segments).length,
      total_word_count: clip.segments.length,
      segments: clip.segments,
      crop_windows: clip.cropWindows,
    },
    null,
    2,
  );
}

export function generateFfmpegCommand(clip: ClipProject, aspect: AspectRatio): string {
  const cw = clip.cropWindows[0];
  const scale = aspect === '9:16' ? '1080:1920' : '1920:1080';
  const cropExpr =
    aspect === '9:16' && cw
      ? `crop=iw*${cw.width.toFixed(4)}:ih*${cw.height.toFixed(4)}:iw*${cw.x.toFixed(4)}:ih*${cw.y.toFixed(4)},`
      : '';
  return `ffmpeg -y -i "${clip.sourceFile}" -vf "${cropExpr}scale=${scale}:flags=lanczos,setsar=1,ass=${clip.id}.ass" -c:v libx264 -preset fast -crf 20 -c:a aac -b:a 192k -movflags +faststart "${clip.id}_${aspect.replace(':', 'x')}.mp4"`;
}

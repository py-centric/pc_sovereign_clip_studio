import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../App';
import { DEFAULT_CAPTION_STYLE, INITIAL_BRAND_KITS, INITIAL_CLIPS } from '../data/fixtures';
import {
  calculateCompositeVirality,
  formatSrtTimestamp,
  formatTimecode,
  formatVttTimestamp,
  formatZarCents,
  generateAss,
  generateFfmpegCommand,
  generateManifestJson,
  generateSrt,
  generateVtt,
} from '../utils/exporters';

describe('Exporters and deterministic formatting', () => {
  it('formats timecodes and ZAR cents accurately', () => {
    expect(formatTimecode(65430)).toBe('01:05.43');
    expect(formatSrtTimestamp(3661234)).toBe('01:01:01,234');
    expect(formatVttTimestamp(3661234)).toBe('01:01:01.234');
    expect(formatZarCents(781000)).toContain('7');
    expect(formatZarCents(781000)).toContain('810');
  });

  it('generates valid SRT, VTT, ASS, JSON manifest, and FFmpeg command', () => {
    const clip = INITIAL_CLIPS[0];
    const srt = generateSrt(clip.segments, 4);
    expect(srt).toContain('-->');
    const vtt = generateVtt(clip.segments, 4);
    expect(vtt.startsWith('WEBVTT')).toBe(true);
    const ass = generateAss(clip.segments, DEFAULT_CAPTION_STYLE, '9:16');
    expect(ass).toContain('[Script Info]');
    expect(ass).toContain('PlayResX: 1080');
    const manifest = JSON.parse(
      generateManifestJson(clip, DEFAULT_CAPTION_STYLE, INITIAL_BRAND_KITS[0]),
    );
    expect(manifest.job_id).toBe(clip.id);
    expect(manifest.budget_cents).toBe(781000);
    const ffmpeg = generateFfmpegCommand(clip, '9:16');
    expect(ffmpeg).toContain('ffmpeg -y -i');
    expect(calculateCompositeVirality(clip.virality)).toBe(90);
  });
});

describe('PyCentric Sovereign Clip Studio UI journeys', () => {
  it('renders brand header, workspace switcher, transcript editor, and preview stage', () => {
    render(<App />);
    expect(screen.getByText('PyCentric Sovereign Clip Studio')).toBeInTheDocument();
    expect(screen.getByLabelText('Workspace Brand Kit')).toBeInTheDocument();
    expect(screen.getByText('4-Axis Virality Telemetry')).toBeInTheDocument();
    expect(screen.getByTestId('aspect-9-16-btn')).toHaveAttribute('aria-pressed', 'true');
  });

  it('switches themes (Dark, Light, High-Contrast AAA) without non-enterprise toggles', () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('Daylight Ivory'));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    fireEvent.click(screen.getByTitle('High-Contrast AAA'));
    expect(document.documentElement.getAttribute('data-theme')).toBe('high-contrast');
    expect(screen.queryByText(new RegExp(['calm', 'mode'].join(' '), 'i'))).not.toBeInTheDocument();
  });

  it('strips filler words in Transcript Editor and toggles 16:9 preview', () => {
    render(<App />);
    const stripBtn = screen.getByTestId('strip-fillers-btn');
    expect(stripBtn).not.toBeDisabled();
    fireEvent.click(stripBtn);
    expect(screen.getByTestId('strip-fillers-btn')).toBeDisabled();

    fireEvent.click(screen.getByTestId('aspect-16-9-btn'));
    expect(screen.getByTestId('aspect-16-9-btn')).toHaveAttribute('aria-pressed', 'true');
  });

  it('navigates to Export Queue, retries failed job, and adds new export', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Export Queue/i }));
    expect(screen.getByTestId('export-queue-view')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('retry-export-exp-9044'));
    fireEvent.click(screen.getByTestId('add-export-job-btn'));
    expect(screen.getAllByRole('row').length).toBeGreaterThan(4);
  });

  it('opens Ingest modal, validates container extension, and opens Shortcuts modal', () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('open-ingest-btn'));
    expect(screen.getByTestId('ingest-modal')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Source Media Path'), {
      target: { value: '/tmp/invalid.txt' },
    });
    fireEvent.click(screen.getByTestId('confirm-ingest-btn'));
    expect(screen.getByRole('alert')).toHaveTextContent(/Unsupported container format/i);

    fireEvent.click(screen.getByLabelText('Close ingest dialog'));
    fireEvent.click(screen.getByTestId('open-shortcuts-btn'));
    expect(screen.getByTestId('shortcuts-modal')).toBeInTheDocument();
  });
});

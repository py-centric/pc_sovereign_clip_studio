import { X } from 'lucide-react';

interface OnboardingBannerProps {
  onDismiss: () => void;
  onStartIngest: () => void;
}

export function OnboardingBanner({ onDismiss, onStartIngest }: OnboardingBannerProps) {
  return (
    <div className="onboarding-banner" role="region" aria-label="Studio quick start">
      <div className="onboarding-steps">
        <span className="onboarding-step">
          <span className="step-num">1</span>
          <span>Ingest local 16:9 or 4K source</span>
        </span>
        <span className="onboarding-step">
          <span className="step-num">2</span>
          <span>Trim words and strip fillers in Transcript Editor</span>
        </span>
        <span className="onboarding-step">
          <span className="step-num">3</span>
          <span>Verify 9:16 safe-zone and kinetic captions</span>
        </span>
        <span className="onboarding-step">
          <span className="step-num">4</span>
          <span>Batch export MP4, SRT, VTT, and JSON manifests</span>
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button type="button" className="btn btn-sm btn-primary" onClick={onStartIngest}>
          New Ingest
        </button>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={onDismiss}
          aria-label="Dismiss quick start guide"
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { key: 'Space', desc: 'Play or pause active clip preview' },
  { key: 'J', desc: 'Step playhead back 2 seconds' },
  { key: 'L', desc: 'Step playhead forward 2 seconds' },
  { key: 'Shift + Click', desc: 'Cut or restore word in Transcript Editor' },
  { key: '1 / 2 / 3', desc: 'Switch between Clip Editor, Export Queue, and Settings' },
  { key: '?', desc: 'Open or close Keyboard Shortcuts dialog' },
  { key: 'Esc', desc: 'Close active modal dialog' },
];

export function ShortcutsModal({ isOpen, onClose }: ShortcutsModalProps) {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="shortcuts-title">
      <div className="modal-card" data-testid="shortcuts-modal">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Keyboard size={16} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
            <h2 id="shortcuts-title" style={{ fontSize: 15, fontWeight: 700 }}>
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={onClose}
            aria-label="Close shortcuts dialog"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-body">
          {SHORTCUTS.map((item) => (
            <div key={item.key} className="shortcut-row">
              <span>{item.desc}</span>
              <kbd className="kbd">{item.key}</kbd>
            </div>
          ))}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

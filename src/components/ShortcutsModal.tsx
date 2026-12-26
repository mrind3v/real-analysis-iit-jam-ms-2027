import React, { useEffect, useRef } from 'react';
import { Keyboard, X } from 'lucide-react';
import { SHORTCUT_GROUPS } from '../utils/keyboard';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, onClose }) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Light-dismiss fallback for browsers without <dialog closedby="any">
  const handlePointerDown = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const r = dialog.getBoundingClientRect();
    pressedOutsideRef.current =
      e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || !pressedOutsideRef.current) return;
    const r = dialog.getBoundingClientRect();
    const outside =
      e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    pressedOutsideRef.current = false;
    if (outside) dialog.close();
  };

  return (
    <dialog
      ref={dialogRef}
      className="shortcuts-dialog"
      aria-labelledby="shortcuts-dialog-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose();
      }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="shortcuts-dialog-head">
        <div className="title-with-icon">
          <Keyboard size={20} aria-hidden="true" />
          <h1 id="shortcuts-dialog-title">Keyboard Shortcuts</h1>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close keyboard shortcuts"
          autoFocus
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="shortcuts-grid">
        {SHORTCUT_GROUPS.map((group) => (
          <section key={group.title} className="shortcut-group">
            <h2>{group.title}</h2>
            <ul className="shortcut-list">
              {group.items.map((item) => (
                <li key={item.action} className="shortcut-row">
                  <span className="shortcut-keys">
                    {item.keys.map((k) => (
                      <kbd key={k} className="kbd-key">
                        {k}
                      </kbd>
                    ))}
                  </span>
                  <span className="shortcut-desc">{item.action}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <p className="shortcuts-foot">
        Shortcuts automatically pause while typing in search, numerical answer (NAT), or Mistake Log note fields.
        Option shortcuts <kbd className="kbd-key">1</kbd>–<kbd className="kbd-key">4</kbd> remain active when a radio/checkbox is focused.
      </p>
    </dialog>
  );
};

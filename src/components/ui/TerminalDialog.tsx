import { useEffect, type ReactNode } from 'react';
import { AsciiReveal } from '../canvas-ui/AsciiReveal';
import { TerminalWindow } from './TerminalWindow';
import { useTerminalDialog } from './useTerminalDialog';

interface TerminalDialogProps {
  title: string;
  open: boolean;
  dismiss?: boolean;
  onClose: () => void;
  onCloseStart?: () => void;
  children: ReactNode;
  className?: string;
}

export function TerminalDialog({ title, open, dismiss, onClose, onCloseStart, children, className = '' }: TerminalDialogProps) {
  const { dialog, close, entered, closing, maximized, toggleMaximized } = useTerminalDialog(open, onClose, onCloseStart);
  useEffect(() => {
    if (open && dismiss) { void close(); }
  }, [open, dismiss, close]);

  return (
    <dialog ref={dialog} className={`portfolio-dialog ${className}`} aria-label={title} data-maximized={maximized}
      data-opening={open && !entered ? '' : undefined}
      onCancel={event => { event.preventDefault(); void close(); }}
      onClick={event => { if (event.target === event.currentTarget) { void close(); } }}>
      <TerminalWindow title={title} onClose={() => { void close(); }} onZoom={toggleMaximized} maximized={maximized}>
        <AsciiReveal cue={open && entered && !closing ? title : undefined} className="dialog-reveal">{children}</AsciiReveal>
      </TerminalWindow>
    </dialog>
  );
}

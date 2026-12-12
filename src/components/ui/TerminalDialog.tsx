import { useEffect, type ReactNode } from 'react';
import { AsciiReveal } from '../canvas-ui/AsciiReveal';
import { preloadAsciiReveal } from '../canvas-ui/playAsciiReveal';
import { TerminalWindow } from './TerminalWindow';
import { useTerminalDialog } from './useTerminalDialog';

interface TerminalDialogProps {
  title: string;
  open: boolean;
  dismiss?: boolean;
  waitForReveal?: boolean;
  onClose: () => void;
  onCloseStart?: () => void;
  children: ReactNode;
  className?: string;
}

export function TerminalDialog({
  title, open, dismiss, waitForReveal, onClose, onCloseStart, children, className = '',
}: TerminalDialogProps) {
  const { dialog, close, entered, closing, maximized, toggleMaximized } = useTerminalDialog(open, onClose, onCloseStart);
  useEffect(() => {
    if (open && dismiss) { void close(); }
  }, [open, dismiss, close]);
  useEffect(() => {
    if (open && waitForReveal) preloadAsciiReveal();
  }, [open, waitForReveal]);

  return (
    <dialog ref={dialog} className={`portfolio-dialog ${className}`} aria-label={title} data-maximized={maximized}
      data-opening={open && !entered ? '' : undefined}
      onCancel={event => { event.preventDefault(); void close(); }}
      onClick={event => { if (event.target === event.currentTarget) { void close(); } }}>
      <TerminalWindow title={title} onClose={() => { void close(); }} onZoom={toggleMaximized} maximized={maximized}>
        <AsciiReveal cue={open && entered && !closing ? title : undefined}
          className="dialog-reveal" waitForPreparation={waitForReveal}>{children}</AsciiReveal>
      </TerminalWindow>
    </dialog>
  );
}

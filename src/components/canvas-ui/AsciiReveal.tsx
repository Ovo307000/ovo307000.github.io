import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { playAsciiReveal } from './playAsciiReveal';

interface AsciiRevealProps {
  cue: string | AbortSignal | undefined;
  duration?: number;
  className: string;
  whenVisible?: boolean;
  waitForPreparation?: boolean;
  children: ReactNode;
}

export function AsciiReveal({ cue, duration, className, whenVisible, waitForPreparation, children }: AsciiRevealProps) {
  const content = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const layer = content.current;
    const viewport = layer?.closest<HTMLElement>('.terminal-emulator, .terminal-content');
    if (!layer || !viewport || cue === undefined) { return; }
    const signal = typeof cue === 'string' ? undefined : cue;
    return playAsciiReveal(layer, viewport, { duration, signal, whenVisible, waitForPreparation });
  }, [cue, duration, whenVisible, waitForPreparation]);

  return (
    <div className={`ascii-reveal ${className}`}>
      <div ref={content} className="ascii-reveal-content">{children}</div>
    </div>
  );
}

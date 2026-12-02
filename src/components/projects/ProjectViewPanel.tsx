import { useLayoutEffect, useRef } from 'react';
import type { AsciiSweepInstance } from '../canvas-ui/asciiSweep';
import type { ProjectMediaView } from './ProjectMedia';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const MAX_PREPARATION_MS = 1800;

export interface ProjectViewSelection {
  index: number;
  previousIndex?: number;
}

export function selectProjectView(current: ProjectViewSelection, index: number, committedIndex: number): ProjectViewSelection {
  if (current.index === index) return current;
  if (index === committedIndex || window.matchMedia(REDUCED_MOTION).matches) return { index };
  return { index, previousIndex: committedIndex };
}

interface ProjectViewPanelProps {
  id: string;
  labelledBy?: string;
  selection: ProjectViewSelection;
  views: ProjectMediaView[];
  onSettle: (selection: ProjectViewSelection) => void;
}

interface SweepElements {
  panel: HTMLElement;
  previous: HTMLElement;
  current: HTMLElement;
  output: HTMLCanvasElement;
}

function playSweep(elements: SweepElements, angle: number, settle: () => void) {
  const { panel, previous, current, output } = elements;
  const scrollContainer = panel.closest('.terminal-content');
  const reduce = window.matchMedia(REDUCED_MOTION);
  let engine: AsciiSweepInstance | null = null;
  let pending = true;
  let frame = 0;
  const deadline = window.setTimeout(finish, MAX_PREPARATION_MS);

  function finish() {
    if (!pending) return;
    pending = false;
    settle();
  }

  function onContextLost(event: Event) {
    event.preventDefault();
    finish();
  }

  function reveal(fraction: number) {
    if (!pending) return;
    const revealed = `${fraction * 100}%`;
    const covered = `${(1 - fraction) * 100}%`;
    if (angle === 0) {
      current.style.clipPath = `inset(0 ${covered} 0 0)`;
      previous.style.clipPath = `inset(0 0 0 ${revealed})`;
    } else {
      current.style.clipPath = `inset(0 0 0 ${covered})`;
      previous.style.clipPath = `inset(0 ${revealed} 0 0)`;
    }
    if (!panel.hasAttribute('data-sweep-running')) panel.dataset.sweepRunning = '';
  }

  function prepare(createAsciiSweep: typeof import('../canvas-ui/asciiSweep').createAsciiSweep) {
    if (!pending) return;
    if (reduce.matches || document.hidden) {
      finish();
      return;
    }
    if (current.querySelector('[data-project-view-loading], [aria-busy="true"]')) {
      frame = requestAnimationFrame(() => prepare(createAsciiSweep));
      return;
    }
    const bottom = Math.min(scrollContainer?.getBoundingClientRect().bottom ?? innerHeight, innerHeight);
    const height = Math.min(panel.clientHeight, Math.floor(bottom - panel.getBoundingClientRect().top));
    if (height < 1) {
      finish();
      return;
    }
    output.style.height = `${height}px`;
    engine = createAsciiSweep({
      output,
      revealLivePanels: reveal,
      slots: [
        { source: document.createElement('canvas'), content: previous },
        { source: document.createElement('canvas'), content: current },
      ],
    }, { onSweepEnd: finish });
    if (!engine?.captureSnapshots()) {
      finish();
      return;
    }
    window.clearTimeout(deadline);
    engine.sweep(1, { angle });
  }

  void import('../canvas-ui/asciiSweep').then(module => {
    if (pending) frame = requestAnimationFrame(() => prepare(module.createAsciiSweep));
  }, finish);
  reduce.addEventListener('change', finish);
  document.addEventListener('visibilitychange', finish);
  window.addEventListener('resize', finish);
  scrollContainer?.addEventListener('scroll', finish, { passive: true });
  current.addEventListener('pointerdown', finish, true);
  current.addEventListener('focusin', finish);
  output.addEventListener('webglcontextlost', onContextLost);

  return () => {
    pending = false;
    delete panel.dataset.sweepRunning;
    previous.style.removeProperty('clip-path');
    current.style.removeProperty('clip-path');
    output.style.removeProperty('height');
    window.clearTimeout(deadline);
    cancelAnimationFrame(frame);
    engine?.destroy();
    reduce.removeEventListener('change', finish);
    document.removeEventListener('visibilitychange', finish);
    window.removeEventListener('resize', finish);
    scrollContainer?.removeEventListener('scroll', finish);
    current.removeEventListener('pointerdown', finish, true);
    current.removeEventListener('focusin', finish);
    output.removeEventListener('webglcontextlost', onContextLost);
  };
}

export function ProjectViewPanel({ id, labelledBy, selection, views, onSettle }: ProjectViewPanelProps) {
  const panel = useRef<HTMLElement>(null);
  const previous = useRef<HTMLDivElement>(null);
  const current = useRef<HTMLDivElement>(null);
  const output = useRef<HTMLCanvasElement>(null);
  const { index, previousIndex } = selection;

  useLayoutEffect(() => {
    if (previousIndex === undefined || !panel.current || !previous.current || !current.current || !output.current) return;
    return playSweep({ panel: panel.current, previous: previous.current, current: current.current, output: output.current },
      index > previousIndex ? 0 : 180, () => onSettle(selection));
  }, [selection, index, previousIndex, onSettle]);

  const renderedViews = previousIndex === undefined ? [index] : [previousIndex, index];
  return (
    <section ref={panel} id={id} aria-labelledby={labelledBy} className="project-detail-panel"
      data-sweep-pending={previousIndex !== undefined ? '' : undefined}>
      {renderedViews.map(viewIndex => {
        const outgoing = viewIndex === previousIndex;
        return (
          <div key={viewIndex} ref={outgoing ? previous : current} data-project-pane={outgoing ? 'previous' : 'current'}
            aria-hidden={outgoing || undefined} inert={outgoing}>
            {(views[viewIndex] ?? views[0]).content}
          </div>
        );
      })}
      {views.length > 1 && <canvas ref={output} className="project-detail-sweep" aria-hidden="true" />}
    </section>
  );
}

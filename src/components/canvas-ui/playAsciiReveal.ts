import type { AsciiSweepInstance, createAsciiSweep } from './asciiSweep';

const PREPARATION_LIMIT_MS = 450;
const VISIBLE_START_THRESHOLD = 0.25;
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const loadAsciiSweep = () => import('./asciiSweep');

export function preloadAsciiReveal() {
  if (!document.hidden && !window.matchMedia(REDUCED_MOTION_QUERY).matches) {
    void loadAsciiSweep().catch(() => {});
  }
}

interface RevealOptions {
  duration?: number;
  signal?: AbortSignal;
  whenVisible?: boolean;
  waitForPreparation?: boolean;
}

function visibleSlice(content: HTMLElement, viewport: HTMLElement) {
  const bounds = content.getBoundingClientRect();
  const area = viewport.getBoundingClientRect();
  const top = Math.max(bounds.top, area.top, 0);
  const bottom = Math.min(bounds.bottom, area.bottom, window.innerHeight);
  return { top, offsetTop: top - bounds.top, height: Math.floor(bottom - top) };
}

export function playAsciiReveal(content: HTMLElement, viewport: HTMLElement, options: RevealOptions) {
  const { duration, signal, whenVisible, waitForPreparation } = options;
  const reduce = window.matchMedia(REDUCED_MOTION_QUERY);
  const parent = content.parentElement;
  if (!parent || reduce.matches || document.hidden || signal?.aborted) { return; }

  const host = parent;
  const dialog = host.closest('dialog');
  const stop = new AbortController();
  const events = { signal: stop.signal };
  const output = document.createElement('canvas');
  const blank = document.createElement('div');
  output.className = 'ascii-reveal-canvas';
  output.setAttribute('aria-hidden', 'true');
  blank.className = 'ascii-reveal-source';
  blank.setAttribute('aria-hidden', 'true');

  let engine: AsciiSweepInstance | null = null;
  let frame = 0;
  let deadline = 0;
  let visibility: IntersectionObserver | undefined;
  content.style.clipPath = 'inset(0 100% 0 0)';
  host.dataset.asciiReveal = 'pending';

  function finish() {
    if (stop.signal.aborted) { return; }
    stop.abort();
    visibility?.disconnect();
    window.clearTimeout(deadline);
    cancelAnimationFrame(frame);
    content.style.removeProperty('clip-path');
    delete host.dataset.asciiReveal;
    if (engine) {
      engine.destroy();
      output.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
    }
    output.remove();
    blank.remove();
    signal?.removeEventListener('abort', finish);
  }

  function prepare(create: typeof createAsciiSweep) {
    if (stop.signal.aborted) { return; }
    if (dialog ? !dialog.open : document.querySelector('.portfolio-dialog[open]')) {
      finish();
      return;
    }
    const { height, offsetTop, top } = visibleSlice(content, viewport);
    if (height < 1 || content.clientWidth < 1) { finish(); return; }
    const pendingImage = dialog && Array.from(content.querySelectorAll('img')).find(image => {
      if (image.complete) return false;
      if (!waitForPreparation) return true;
      const bounds = image.getBoundingClientRect();
      return bounds.height > 0 && bounds.bottom > top && bounds.top < top + height;
    });
    if (pendingImage) {
      const retry = () => { frame = requestAnimationFrame(() => prepare(create)); };
      if (waitForPreparation) {
        pendingImage.addEventListener('load', retry, { ...events, once: true });
        pendingImage.addEventListener('error', retry, { ...events, once: true });
      } else {
        retry();
      }
      return;
    }

    output.style.top = `${offsetTop}px`;
    output.style.height = `${height}px`;
    host.append(blank, output);
    try {
      engine = create({
        output,
        snapshotOffsetTop: offsetTop,
        revealLivePanels: (fraction) => {
          content.style.clipPath = `inset(0 ${(1 - fraction) * 100}% 0 0)`;
          if (host.dataset.asciiReveal !== 'running') { host.dataset.asciiReveal = 'running'; }
        },
        slots: [
          { source: document.createElement('canvas'), content: blank },
          { source: document.createElement('canvas'), content },
        ],
      }, { duration, onSweepEnd: () => queueMicrotask(finish) });
      if (!engine?.captureSnapshots()) { finish(); return; }
      window.clearTimeout(deadline);
      viewport.addEventListener('scroll', finish, { ...events, capture: true, passive: true });
      engine.sweep(1);
    } catch {
      finish();
    }
  }

  signal?.addEventListener('abort', finish, { once: true });
  reduce.addEventListener('change', finish, events);
  document.addEventListener('visibilitychange', finish, events);
  dialog?.addEventListener('pointerdown', finish, { ...events, capture: true });
  dialog?.addEventListener('keydown', finish, { ...events, capture: true });
  output.addEventListener('webglcontextlost', finish, events);

  function start() {
    visibility?.disconnect();
    deadline = window.setTimeout(finish, PREPARATION_LIMIT_MS);
    window.addEventListener('resize', finish, events);
    // Wait for the terminal's post-render auto-scroll before measuring the visible output.
    void loadAsciiSweep().then(({ createAsciiSweep }) => {
      if (stop.signal.aborted) { return; }
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => prepare(createAsciiSweep));
      });
    }).catch(finish);
  }

  if (whenVisible && typeof IntersectionObserver !== 'undefined') {
    visibility = new IntersectionObserver(([entry]) => {
      if (entry && entry.intersectionRatio >= VISIBLE_START_THRESHOLD) { start(); }
    }, { threshold: VISIBLE_START_THRESHOLD });
    visibility.observe(host);
  } else {
    start();
  }
  return finish;
}

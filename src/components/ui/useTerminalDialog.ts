import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useAnimate, useReducedMotion } from 'motion/react';

type WindowAnimate = ReturnType<typeof useAnimate>[1];
type DialogReference = RefObject<HTMLDialogElement | null>;
type EntryMotion = {
  animation: ReturnType<WindowAnimate>;
  from: ReturnType<typeof launchFrame>;
};

function finishMotion(element: HTMLElement) {
  for (const animation of element.getAnimations()) { animation.finish(); }
}

function launchFrame(element: HTMLElement, source: DOMRect | null) {
  const bounds = element.getBoundingClientRect();
  if (!source || source.bottom < 0 || source.top > innerHeight) {
    return { x: 0, y: 16, scaleX: .88, scaleY: .88 };
  }
  return {
    x: source.left + source.width / 2 - bounds.left - bounds.width / 2,
    y: source.top + source.height / 2 - bounds.top - bounds.height / 2,
    scaleX: Math.max(.12, Math.min(.6, source.width / bounds.width)),
    scaleY: Math.max(.12, Math.min(.6, source.height / bounds.height)),
  };
}

function useDialogEntry(open: boolean, dialog: DialogReference, animate: WindowAnimate,
  reduced: boolean | null, source: RefObject<DOMRect | null>) {
  const [entered, setEntered] = useState(false);
  const opening = useRef<EntryMotion | null>(null);

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!open) { setEntered(false); }
    if (!open || !element || element.open) { return; }
    source.current = document.activeElement?.getBoundingClientRect() ?? null;
    element.removeAttribute('data-closing');
    element.style.removeProperty('opacity');
    element.style.removeProperty('transform');
    element.showModal();
    element.querySelector<HTMLInputElement>('input[autofocus]')?.focus({ preventScroll: true });
    if (reduced) { setEntered(true); return; }

    const from = launchFrame(element, source.current);
    // Set the launch frame before Motion's first scheduled render.
    element.style.opacity = '0';
    element.style.transform = `translate(${from.x}px, ${from.y}px) scale(${from.scaleX}, ${from.scaleY})`;
    const animation = animate(element, {
      opacity: [0, 1], x: [from.x, 0], y: [from.y, 0],
      scaleX: [from.scaleX, 1], scaleY: [from.scaleY, 1],
    }, { type: 'spring', duration: .36, bounce: .08 });
    opening.current = { animation, from };
    void animation.then(() => {
      if (opening.current?.animation !== animation || !element.open) { return; }
      opening.current = null;
      setEntered(true);
    });
    return () => {
      if (opening.current?.animation !== animation) { return; }
      opening.current = null;
      animation.stop();
    };
  }, [open, dialog, animate, reduced, source]);

  return { entered, opening };
}

function useMaximizedWindow(dialog: DialogReference, animate: WindowAnimate,
  reduced: boolean | null, entered: boolean) {
  const [maximized, setMaximized] = useState(false);
  const previousBounds = useRef<DOMRect | null>(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    const before = previousBounds.current;
    if (!element || !before) { return; }
    previousBounds.current = null;
    const after = element.getBoundingClientRect();
    void animate(element, {
      x: [before.left + before.width / 2 - after.left - after.width / 2, 0],
      y: [before.top + before.height / 2 - after.top - after.height / 2, 0],
      scaleX: [before.width / after.width, 1], scaleY: [before.height / after.height, 1],
    }, { duration: reduced ? 0 : .3, ease: [.2, .8, .2, 1] });
  }, [maximized, dialog, animate, reduced]);
  function toggleMaximized() {
    const element = dialog.current;
    if (!element?.open || !entered || element.hasAttribute('data-closing')) { return; }
    finishMotion(element);
    previousBounds.current = element.getBoundingClientRect();
    setMaximized(value => !value);
  }
  return { maximized, toggleMaximized, reset: () => setMaximized(false) };
}

function useDialogVisibility(open: boolean, dialog: DialogReference, reset: () => void) {
  useEffect(() => {
    const element = dialog.current;
    if (open || !element?.open) { return; }
    finishMotion(element);
    element.close();
    reset();
  }, [open, dialog]);
  useEffect(() => {
    const element = dialog.current;
    return () => { element?.close(); };
  }, [dialog]);
}

export function useTerminalDialog(open: boolean, onClose: () => void, onCloseStart?: () => void) {
  const [dialog, animate] = useAnimate<HTMLDialogElement>();
  const [closing, setClosing] = useState(false);
  const source = useRef<DOMRect | null>(null);
  const reduced = useReducedMotion();
  const { entered, opening } = useDialogEntry(open, dialog, animate, reduced, source);
  const size = useMaximizedWindow(dialog, animate, reduced, entered);
  useDialogVisibility(open, dialog, size.reset);

  async function close() {
    const element = dialog.current;
    if (!element?.open || element.hasAttribute('data-closing')) { return; }
    element.setAttribute('data-closing', 'true');
    setClosing(true);
    onCloseStart?.();
    const interrupted = opening.current;
    opening.current = null;
    if (interrupted) { interrupted.animation.stop(); }
    else { finishMotion(element); }
    const target = reduced ? { x: 0, y: 0, scaleX: 1, scaleY: 1 }
      : interrupted?.from ?? launchFrame(element, source.current);
    await animate(element, { ...target, opacity: 0 }, { duration: reduced ? 0 : .22, ease: [.4, 0, 1, 1] });
    if (!element.open) { return; }
    element.close();
    size.reset();
    setClosing(false);
    onClose();
  }
  return { dialog, close, entered, closing, maximized: size.maximized, toggleMaximized: size.toggleMaximized };
}

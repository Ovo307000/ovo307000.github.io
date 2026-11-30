import { useEffect, useState, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import Dock from './react-bits/Dock';
import '../styles/section-dock.css';

export interface SectionDockItem {
  id: string;
  label: string;
  icon: ReactNode;
}

const DOCK_THEME = {
  '--dock-panel': 'color-mix(in srgb, var(--surface) 92%, transparent)',
  '--dock-panel-edge': 'var(--border)',
  '--dock-panel-highlight': 'transparent',
  '--dock-tile': 'var(--elevated)',
  '--dock-tile-edge': 'var(--border)',
  '--dock-tile-highlight': 'transparent',
  '--dock-tile-shadow': '0 0 0 transparent',
  '--dock-label': 'var(--surface)',
  '--dock-label-ink': 'var(--accent)',
  '--dock-dot': 'var(--accent)',
} as CSSProperties;

export function SectionDock({ sections }: { sections: readonly SectionDockItem[] }): ReactElement {
  const [current, setCurrent] = useState<string | undefined>(() => sections[0]?.id);

  useEffect(() => {
    const targets = sections.flatMap(({ id }) => {
      const element = document.getElementById(id);
      return element ? [element] : [];
    });
    let frame = 0;
    const updateCurrent = () => {
      frame = 0;
      const readingLine = window.innerHeight * 0.25;
      const atPageEnd = window.scrollY > 0 &&
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const section = atPageEnd
        ? targets.at(-1)
        : targets.findLast(element => element.getBoundingClientRect().top <= readingLine) ?? targets[0];
      setCurrent(section?.id);
    };
    const scheduleUpdate = () => {
      if (!frame) { frame = requestAnimationFrame(updateCurrent); }
    };
    const resizeObserver = new ResizeObserver(scheduleUpdate);
    resizeObserver.observe(document.body);
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    scheduleUpdate();
    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      cancelAnimationFrame(frame);
    };
  }, [sections]);

  return (
    <nav className="section-dock" aria-label="页面区块">
      <Dock
        items={sections.map(({ id, label, icon }) => ({ href: `#${id}`, label, icon, active: id === current }))}
        baseItemSize={44}
        magnification={54}
        distance={92}
        panelHeight={58}
        gap={4}
        roundness={0.45}
        bounce={false}
        accentColor="var(--accent)"
        style={DOCK_THEME}
      />
    </nav>
  );
}

import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { CSSProperties, RefObject, UIEvent } from 'react';
import { useReducedMotion } from 'motion/react';
import FlexCarousel from '../react-bits/FlexCarousel';
import JellyRadio from '../react-bits/JellyRadio';
import type { ProjectScreenshot, ProjectScreenshotGroup } from './projectGalleryData';
import '../../styles/project-gallery.css';

const NARROW_SCREEN = '(max-width: 767px)';
const SLIDE_GAP = 9;
const MIN_NEIGHBOR_SHARE = 0.28;
const MAX_NEIGHBOR_SHARE = 0.4;

interface GalleryLayout {
  browseHeight: number;
  height: number;
  cardHeight: number;
  captionHeight: number;
}

function subscribeToNarrowScreen(notify: () => void) {
  const screen = window.matchMedia(NARROW_SCREEN);
  screen.addEventListener('change', notify);
  return () => screen.removeEventListener('change', notify);
}

function measureGalleryLayout(
  gallery: HTMLElement,
  group: ProjectScreenshotGroup,
  trackWidth: number,
  categories: HTMLElement | null,
  captionHeight: number,
): GalleryLayout {
  const gap = Number.parseFloat(getComputedStyle(gallery).rowGap) || 0;
  const browseHeight = Math.max(1, gallery.clientHeight - (categories ? categories.offsetHeight + gap : 0));
  const available = Math.max(1, Math.floor(browseHeight - captionHeight - gap));
  const tallestAspect = Math.max(...group.screenshots.map(({ width, height }) => height / width));
  const slideMax = trackWidth * tallestAspect;
  const gapAround = group.screenshots.length > 1 ? SLIDE_GAP * 2 : 0;
  const activeShare = group.screenshots.length > 1 ? 1 + MIN_NEIGHBOR_SHARE * 2 : 1;
  const cardHeight = Math.max(1, Math.min(slideMax, (available - gapAround) / activeShare));
  const tracksPerCard = group.screenshots.length > 1 ? 1 + MAX_NEIGHBOR_SHARE * 2 : 1;
  return { browseHeight, height: Math.min(available, cardHeight * tracksPerCard + gapAround), cardHeight, captionHeight };
}

function useGalleryLayout(
  galleryRef: RefObject<HTMLDivElement | null>, group: ProjectScreenshotGroup,
  fallback: boolean,
) {
  const [layout, setLayout] = useState<GalleryLayout | null>(null);
  useLayoutEffect(() => {
    const gallery = galleryRef.current;
    const browse = gallery?.querySelector<HTMLElement>('.project-gallery-browse');
    if (!gallery || !browse) return;
    const categories = gallery.querySelector<HTMLElement>('.project-gallery-groups');
    const caption = browse.querySelector<HTMLElement>('.flex-carousel__caption, .project-gallery-caption');
    const measure = () => {
      if (!browse.clientWidth || !gallery.clientHeight || !gallery.closest('[data-project-pane="current"]')) return;
      const next = measureGalleryLayout(gallery, group, browse.clientWidth, categories, caption?.offsetHeight ?? 0);
      setLayout(previous => previous?.height === next.height && previous.browseHeight === next.browseHeight
        && previous.cardHeight === next.cardHeight
        && previous.captionHeight === next.captionHeight ? previous : next);
    };
    const observer = new ResizeObserver(measure);
    [gallery, browse, categories, caption].forEach(node => { if (node) observer.observe(node); });
    measure();
    return () => observer.disconnect();
  }, [galleryRef, group, fallback]);
  return layout;
}

function nearestScreenshot(event: UIEvent<HTMLDivElement>, vertical: boolean): number {
  const track = event.currentTarget;
  const bounds = track.getBoundingClientRect();
  return Array.from(track.children).findIndex(slide => {
    const rect = slide.getBoundingClientRect();
    return vertical ? rect.bottom > bounds.top + bounds.height / 2 : rect.right > bounds.left + 2;
  });
}

function GalleryCaption({ screenshot, index, total }: {
  screenshot: ProjectScreenshot; index: number; total: number;
}) {
  return (
    <p className="project-gallery-caption" aria-live="polite">
      <span>{screenshot.title}</span>
      <span>{String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span>
    </p>
  );
}

function GalleryFallback({ group, vertical }: { group: ProjectScreenshotGroup; vertical: boolean }) {
  const [active, setActive] = useState(0);
  const { screenshots } = group;
  return (
    <>
      <div className="project-gallery-track" role="region" aria-label={`${group.label}截图轮播`} tabIndex={0}
        onScroll={event => setActive(Math.max(0, nearestScreenshot(event, vertical)))}>
        {screenshots.map((screenshot, index) => (
          <div className="project-gallery-slide" key={screenshot.src} aria-current={index === active ? 'true' : undefined}>
            <img src={screenshot.src} alt={screenshot.alt} width={screenshot.width} height={screenshot.height}
              loading="lazy" decoding="async" draggable={false} />
          </div>
        ))}
      </div>
      <GalleryCaption screenshot={screenshots[active]} index={active} total={screenshots.length} />
    </>
  );
}

export default function ProjectGallery({ groups }: { groups: ProjectScreenshotGroup[] }) {
  const [selection, setSelection] = useState({ index: 0, hasChanged: false });
  const [noWebGL, setNoWebGL] = useState(false);
  const reducedMotion = useReducedMotion();
  const vertical = useSyncExternalStore(subscribeToNarrowScreen, () => window.matchMedia(NARROW_SCREEN).matches, () => false);
  const galleryRef = useRef<HTMLDivElement>(null);
  const group = groups[selection.index];
  const landscapeTrack = vertical && group.screenshots.some(({ width, height }) => width > height);
  const fallback = noWebGL || Boolean(reducedMotion);
  const value = group.label;
  const layout = useGalleryLayout(galleryRef, group, fallback);
  const compactTrack = !vertical && layout && layout.browseHeight < 4 * (layout.captionHeight + 6);
  const trackStyle = layout ? {
    '--gallery-browse-height': `${layout.browseHeight}px`,
    '--gallery-track-height': `${layout.height}px`,
    '--gallery-card-height': `${layout.cardHeight}px`,
    '--gallery-caption-height': `${layout.captionHeight}px`,
    '--gallery-slide-gap': `${SLIDE_GAP}px`,
  } as CSSProperties : undefined;
  return (
    <div ref={galleryRef} className="project-gallery" data-axis={vertical ? 'y' : 'x'}
      data-landscape-track={landscapeTrack ? '' : undefined}
      data-compact-track={compactTrack ? '' : undefined} style={trackStyle}>
      <div className="project-gallery-browse">
        {fallback
          ? <GalleryFallback key={value} group={group} vertical={vertical} />
          : <FlexCarousel items={group.screenshots} ariaLabel={`${value}截图轮播`}
              axis={vertical ? 'y' : 'x'} gap={vertical ? SLIDE_GAP : undefined} squeeze={0}
              cardHeight={vertical && layout ? layout.cardHeight / layout.height : compactTrack ? 0.8 : undefined}
              intro={selection.hasChanged ? 'rise' : 'none'}
              onUnavailable={() => setNoWebGL(true)} captureWheel={false} />}
      </div>
      {groups.length > 1 && (
        <JellyRadio items={groups.map(({ label, displayLabel }) => ({ value: label, label: displayLabel ?? label }))}
          value={value} ariaLabel="界面预览分类"
          onChange={(_value, index) => {
            if (index === selection.index) return;
            setSelection({ index, hasChanged: true });
          }}
          className="project-gallery-groups" size="sm" chipColor="var(--elevated)"
          activeColor="var(--text)" textColor="var(--text)" activeTextColor="var(--background)" />
      )}
    </div>
  );
}

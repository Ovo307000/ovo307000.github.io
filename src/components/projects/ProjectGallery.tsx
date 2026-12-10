import { useMemo, useState } from 'react';
import type { UIEvent } from 'react';
import { useReducedMotion } from 'motion/react';
import CircularGallery from '../react-bits/CircularGallery';
import { GalleryCaptionMotion } from '../react-bits/GalleryCaptionMotion';
import JellyRadio from '../react-bits/JellyRadio';
import type { ProjectScreenshotGroup } from './projectGalleryData';
import '../../styles/project-gallery.css';

function nearestScreenshot(event: UIEvent<HTMLDivElement>): number {
  const track = event.currentTarget;
  const bounds = track.getBoundingClientRect();
  const vertical = getComputedStyle(track).flexDirection === 'column';
  return Math.max(0, Array.from(track.children).findIndex(slide => {
    const rect = slide.getBoundingClientRect();
    return vertical ? rect.bottom > bounds.top + bounds.height / 2 : rect.right > bounds.left + bounds.width / 2;
  }));
}

function GalleryFallback({ group, active, onChange }: {
  group: ProjectScreenshotGroup; active: number; onChange: (index: number) => void;
}) {
  return (
    <div className="project-gallery-track" role="region" aria-label={`${group.label}截图轮播`} tabIndex={0}
      onScroll={event => onChange(nearestScreenshot(event))}>
      {group.screenshots.map((screenshot, index) => (
        <div className="project-gallery-slide" key={screenshot.src} aria-current={index === active ? 'true' : undefined}>
          <img src={screenshot.src} alt={screenshot.alt} width={screenshot.width} height={screenshot.height}
            loading="lazy" decoding="async" draggable={false} />
        </div>
      ))}
    </div>
  );
}

function GalleryPreview({ group, fallback, intro, onUnavailable }: {
  group: ProjectScreenshotGroup; fallback: boolean; intro: boolean; onUnavailable: () => void;
}) {
  const [active, setActive] = useState(0);
  const [dragPreview, setDragPreview] = useState<number | null>(null);
  const captionIndex = dragPreview ?? active;
  const { screenshots } = group;
  const items = useMemo(() => screenshots.map(({ src, title, alt }) => ({ image: src, text: title, alt })), [screenshots]);
  const { width, height } = screenshots[0];
  return (
    <div className="project-gallery-browse">
      <div className="project-gallery-stage">
        {fallback
          ? <GalleryFallback group={group} active={active} onChange={setActive} />
          : <CircularGallery items={items} aria-label={`${group.label}截图轮播`} closeLabel="收起截图"
              itemAspect={width / height} itemSize={1.15} gap={0.15} bend={2.5} wave={0}
              showTitles={false} captureWheel={false} intro={intro}
              onActiveChange={setActive} onDragPreviewChange={setDragPreview} onUnavailable={onUnavailable} />}
      </div>
      <p className="project-gallery-caption" aria-live="polite" aria-atomic="true">
        <GalleryCaptionMotion title={screenshots[captionIndex].title} index={captionIndex} total={screenshots.length} />
      </p>
    </div>
  );
}

export default function ProjectGallery({ groups }: { groups: ProjectScreenshotGroup[] }) {
  const [selection, setSelection] = useState({ index: 0, hasChanged: false });
  const [noWebGL, setNoWebGL] = useState(false);
  const reducedMotion = useReducedMotion();
  const fallback = noWebGL || Boolean(reducedMotion);
  const group = groups[selection.index];
  const value = group.label;
  return (
    <div className="project-gallery">
      <GalleryPreview key={`${value}:${fallback}`} group={group} fallback={fallback} intro={selection.hasChanged}
        onUnavailable={() => setNoWebGL(true)} />
      {groups.length > 1 && (
        <JellyRadio items={groups.map(({ label, displayLabel }) => ({ value: label, label: displayLabel ?? label }))}
          value={value} ariaLabel="界面预览分类"
          onChange={(_value, index) => setSelection(current => current.index === index ? current : { index, hasChanged: true })}
          className="project-gallery-groups" size="sm" chipColor="var(--elevated)"
          activeColor="var(--text)" textColor="var(--text)" activeTextColor="var(--background)" />
      )}
    </div>
  );
}

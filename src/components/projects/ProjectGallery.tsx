import { useState, type UIEvent } from 'react';
import { useReducedMotion } from 'motion/react';
import FlexCarousel from '../react-bits/FlexCarousel';
import JellyRadio from '../react-bits/JellyRadio';
import type { ProjectScreenshotGroup } from './projectGalleryData';
import '../../styles/project-gallery.css';

function leadingScreenshot(event: UIEvent<HTMLDivElement>): number {
  const track = event.currentTarget;
  const edge = track.getBoundingClientRect().left;
  return Array.from(track.children).findIndex(slide => slide.getBoundingClientRect().right > edge + 2);
}

function GalleryFallback({ group }: { group: ProjectScreenshotGroup }) {
  const [active, setActive] = useState(0);
  const { screenshots } = group;
  return (
    <>
      <div className="project-gallery-track" role="region" aria-label={`${group.label}截图轮播`} tabIndex={0}
        onScroll={event => setActive(Math.max(0, leadingScreenshot(event)))}>
        {screenshots.map(screenshot => (
          <a key={screenshot.src} href={screenshot.src} target="_blank" rel="noopener noreferrer"
            aria-label={`查看${screenshot.title}原图（新标签页）`}>
            <img src={screenshot.src} alt={screenshot.alt} width={screenshot.width} height={screenshot.height}
              loading="lazy" decoding="async" />
          </a>
        ))}
      </div>
      <p className="project-gallery-caption" aria-live="polite">
        <span>{screenshots[active].title}</span>
        <span>{String(active + 1).padStart(2, '0')} / {String(screenshots.length).padStart(2, '0')}</span>
      </p>
    </>
  );
}

export default function ProjectGallery({ groups }: { groups: ProjectScreenshotGroup[] }) {
  const [selection, setSelection] = useState({ index: 0, hasChanged: false });
  const [noWebGL, setNoWebGL] = useState(false);
  const reducedMotion = useReducedMotion();
  const group = groups[selection.index];
  const value = group.label;

  return (
    <div className="project-gallery">
      <div className="project-gallery-viewport">
        {noWebGL || reducedMotion
          ? <GalleryFallback key={value} group={group} />
          : <FlexCarousel items={group.screenshots} ariaLabel={`${value}截图轮播`} intro={selection.hasChanged ? 'rise' : 'none'}
              onUnavailable={() => setNoWebGL(true)} captureWheel={false} />}
      </div>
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

import { useEffect, useId, useState, type CSSProperties, type JSX } from 'react';
import type { Project } from '../../lib/content';
import GooeyNav from '../react-bits/GooeyNav';
import { ProjectContent } from './ProjectContent';
import { ProjectCover } from './ProjectCover';
import { getProjectMediaViews, preloadProjectMedia, type ProjectMediaView } from './ProjectMedia';

const navigationTheme = {
  '--gn-frame': 'var(--surface)',
  '--gn-ink': 'var(--text)',
  '--gn-muted': 'var(--secondary)',
} as CSSProperties;

export function ProjectDetail({ project }: { project: Project }): JSX.Element {
  const panelId = useId();
  const [activeIndex, setActiveIndex] = useState(0);
  useEffect(() => preloadProjectMedia(project.id), [project.id]);
  const overview = { label: '概览', content: <ProjectContent project={project} /> };
  const views: ProjectMediaView[] = [overview, ...getProjectMediaViews(project.id)];
  const items = views.map(({ label }, index) => ({ label, id: `${panelId}-view-${index}`, controls: panelId }));
  const showNavigation = views.length > 1;

  return (
    <article className="project-card project-card--detail">
      <ProjectCover project={project} />
      {showNavigation && (
        <GooeyNav items={items} activeIndex={activeIndex} onChange={setActiveIndex}
          ariaLabel="项目详情视图" className="project-detail-views" style={navigationTheme}
          color="var(--accent)" activeTextColor="var(--background)" hoverEffect={false} />
      )}
      <section id={panelId} aria-labelledby={showNavigation ? items[activeIndex]?.id : undefined}>
        {(views[activeIndex] ?? overview).content}
      </section>
    </article>
  );
}

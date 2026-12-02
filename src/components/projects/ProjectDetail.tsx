import { useCallback, useEffect, useId, useState, type CSSProperties, type JSX } from 'react';
import type { Project } from '../../lib/content';
import GooeyNav from '../react-bits/GooeyNav';
import { ProjectContent } from './ProjectContent';
import { ProjectCover } from './ProjectCover';
import { getProjectMediaViews, preloadProjectMedia, type ProjectMediaView } from './ProjectMedia';
import { ProjectViewPanel, selectProjectView, type ProjectViewSelection } from './ProjectViewPanel';

const navigationTheme = {
  '--gn-frame': 'var(--surface)',
  '--gn-ink': 'var(--text)',
  '--gn-muted': 'var(--secondary)',
} as CSSProperties;

export function ProjectDetail({ project }: { project: Project }): JSX.Element {
  const panelId = useId();
  const [selection, setSelection] = useState<ProjectViewSelection>({ index: 0 });
  const settle = useCallback((finished: ProjectViewSelection) => {
    setSelection(current => current === finished ? { index: current.index } : current);
  }, []);
  useEffect(() => preloadProjectMedia(project.id), [project.id]);
  const views: ProjectMediaView[] = [
    { kind: 'overview', label: '概览', content: <ProjectContent project={project} /> },
    ...getProjectMediaViews(project.id),
  ];
  const items = views.map(({ label }, index) => ({ label, id: `${panelId}-view-${index}`, controls: panelId }));
  const showNavigation = views.length > 1;

  return (
    <article className="project-card project-card--detail" data-gallery-view={views[selection.index]?.kind === 'gallery' ? '' : undefined}>
      <ProjectCover project={project} />
      {showNavigation && (
        <GooeyNav items={items} activeIndex={selection.index}
          onChange={index => setSelection(current => selectProjectView(current, index, selection.index))}
          ariaLabel="项目详情视图" className="project-detail-views" style={navigationTheme}
          color="var(--accent)" activeTextColor="var(--background)" hoverEffect={false} />
      )}
      <ProjectViewPanel id={panelId} labelledBy={showNavigation ? items[selection.index]?.id : undefined}
        selection={selection} views={views} onSettle={settle} />
    </article>
  );
}

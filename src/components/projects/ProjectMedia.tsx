import { lazy, Suspense, type ReactNode } from 'react';
import { preload } from 'react-dom';
import { getProjectGallery } from './projectGalleryData';
import { getProjectArchitecture } from './projectArchitectures';

const loadArchitecture = () => import('./ProjectArchitecture');
const loadGallery = () => import('./ProjectGallery');

const ProjectArchitecture = lazy(async () => {
  const diagram = await loadArchitecture();
  return { default: diagram.ProjectArchitecture };
});

const ProjectGallery = lazy(loadGallery);

export function preloadProjectMedia(projectId: string) {
  if (getProjectArchitecture(projectId)) void loadArchitecture().catch(() => undefined);
  const firstScreenshot = getProjectGallery(projectId)[0]?.screenshots[0];
  if (firstScreenshot) {
    void loadGallery().catch(() => undefined);
    preload(firstScreenshot.src, { as: 'image', crossOrigin: 'anonymous', fetchPriority: 'low' });
  }
}

export interface ProjectMediaView {
  kind: 'overview' | 'architecture' | 'gallery';
  label: string;
  content: ReactNode;
}

export function getProjectMediaViews(projectId: string): ProjectMediaView[] {
  const views: ProjectMediaView[] = [];
  const architecture = getProjectArchitecture(projectId);
  if (architecture) {
    views.push({
      kind: 'architecture',
      label: '系统架构',
      content: <Suspense fallback={<p role="status" data-project-view-loading>正在加载系统架构…</p>}>
        <ProjectArchitecture architecture={architecture} />
      </Suspense>,
    });
  }
  const groups = getProjectGallery(projectId);
  if (groups.length) {
    views.push({
      kind: 'gallery',
      label: '界面预览',
      content: <Suspense fallback={<p role="status" data-project-view-loading>正在加载界面预览…</p>}>
        <ProjectGallery groups={groups} />
      </Suspense>,
    });
  }
  return views;
}

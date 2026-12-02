import { useEffect, useState } from 'react';
import { content, type Project } from '../../lib/content';
import { ChromaCard } from '../react-bits/ChromaGrid';
import { Button } from '../ui/button';
import { TagList } from '../ui/TagList';
import { ProjectAction } from './ProjectAction';
import { ProjectCover } from './ProjectCover';
import { ProjectContent } from './ProjectContent';

const PREVIEW_TIMEOUT_MS = 5000;

function ProjectPreview({ url, connectionOnly, label }: {
  url: string;
  connectionOnly?: boolean;
  label: string;
}) {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    const request = new AbortController();
    const timeout = window.setTimeout(() => request.abort(), PREVIEW_TIMEOUT_MS);
    void fetch(url, {
      method: 'HEAD', mode: connectionOnly ? 'no-cors' : 'cors',
      credentials: 'omit', cache: 'no-store', signal: request.signal,
    })
      .then(response => {
        const reachable = response.ok || (connectionOnly && response.type === 'opaque');
        if (reachable && !request.signal.aborted) setAvailable(true);
      }, () => {
        // Unreachable previews stay hidden.
      })
      .finally(() => window.clearTimeout(timeout));
    return () => request.abort();
  }, [url, connectionOnly]);

  if (!available) return null;

  return <ProjectAction href={url} icon="arrow-up-right" label={label} />;
}

function ProjectPreviews({ project }: { project: Project }) {
  const { previewUrl, previewLabel, previewAdminUrl, previewConnectionOnly } = project;
  const { previewAction, adminPreviewAction } = content.projectsSection;

  return (
    <div className="project-action-row">
      {previewUrl && <ProjectPreview key={previewUrl} url={previewUrl} connectionOnly={previewConnectionOnly}
        label={previewLabel ?? previewAction} />}
      {previewAdminUrl && <ProjectPreview key={previewAdminUrl} url={previewAdminUrl} label={adminPreviewAction} />}
    </div>
  );
}

export function ProjectCard({ project, onOpen }: { project: Project; onOpen: () => void }) {
  return (
    <ChromaCard className="project-card project-card--home">
      <Button variant="unstyled" className="project-card-trigger" onClick={onOpen}
        aria-label={`${content.mobile.detailAction} · ${project.name}`} aria-haspopup="dialog" />
      <ProjectCover project={project} chroma />
      <div className="project-card-body">
        <p className="project-teaser">{project.teaser}</p>
        <TagList tags={project.technologies} />
        <div className="project-actions">
          {project.repositoryUrl && <ProjectAction href={project.repositoryUrl} icon="github" label="GitHub 仓库" />}
          <ProjectPreviews project={project} />
        </div>
      </div>
    </ChromaCard>
  );
}

export function ProjectDetail({ project }: { project: Project }) {
  return (
    <article className="project-card project-card--detail">
      <ProjectCover project={project} />
      <ProjectContent project={project} />
    </article>
  );
}

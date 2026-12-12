import type { Project } from '../../lib/content';
import { covers } from '../../lib/assets';

export function ProjectCover({ project, chroma = false }: { project: Project; chroma?: boolean }) {
  const cover = covers[project.id];
  return (
    <figure className="project-cover" aria-label={`${project.name} 项目主题封面`}>
      <div className="project-cover-caption"><span>{project.englishName}</span><span>{project.number}</span></div>
      <div className="project-cover-scene" data-chroma-area={chroma ? '' : undefined}>
        <img src={cover} className={chroma ? 'chroma-mono' : undefined} alt="" loading={chroma ? 'lazy' : 'eager'} />
        {chroma && <img src={cover} className="chroma-color" alt="" aria-hidden="true" loading="lazy" />}
        <div className="project-cover-gradient" />
        <h3 className="project-cover-brand">{!chroma && project.repositoryUrl
          ? <a href={project.repositoryUrl} target="_blank" rel="noreferrer">{project.coverBrand}</a>
          : project.coverBrand}</h3>
        <p className="project-cover-headline">{project.coverHeadline}</p>
        <p className="project-cover-status">{project.status}</p>
      </div>
    </figure>
  );
}

import { content, projects } from '../../lib/content';
import { ChromaGrid } from '../react-bits/ChromaGrid';
import { SectionHeading } from '../ui/SectionHeading';
import { ProjectCard } from './ProjectCard';

export function ProjectsSection({ onProject }: { onProject: (id: string) => void }) {
  return (
    <section className="section projects-section">
      <SectionHeading {...content.projectsSection} />
      <p className="projects-mobile-intro muted">{content.mobile.projectsIntro}</p>
      <ChromaGrid className="projects-grid">
        {projects.map(project => <ProjectCard key={project.id} project={project} onOpen={() => onProject(project.id)} />)}
      </ChromaGrid>
    </section>
  );
}

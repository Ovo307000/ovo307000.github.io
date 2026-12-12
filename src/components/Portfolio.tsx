import { useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { SiteBackground } from './SiteBackground';
import { SectionReveal } from './SectionReveal';
import { SectionDock } from './SectionDock';
import { content, projects } from '../lib/content';
import { HeroSection } from './HeroSection';
import { AboutSection } from './AboutSection';
import { ProjectsSection } from './projects/ProjectsSection';
import { ProjectDetail } from './projects/ProjectDetail';
import { SkillsSection } from './SkillsSection';
import { EducationTimeline } from './EducationTimeline';
import { InterestsSection } from './InterestsSection';
import { ContactSection } from './ContactSection';
import { Footer } from './Footer';
import { TerminalDialog } from './ui/TerminalDialog';
import { Icon } from './ui/Icon';
import { ResumeViewer } from './ResumeViewer';
import { ShareCodeTerminal } from './ShareCodeTerminal';
import { usePortfolioPrivacy } from './usePortfolioPrivacy';
import { PrivacyAccessProvider } from './PrivacyAccess';
import type { PortfolioDialog } from '../lib/portfolioDialog';

const sections = [
  { id: 'top', label: '首页', icon: <Icon name="terminal" />, Component: HeroSection },
  { id: 'about', label: content.about.title, icon: <Icon name="file" />, Component: AboutSection },
  { id: 'projects', label: content.projectsSection.title, icon: <Icon name="code" />, Component: ProjectsSection },
  { id: 'skills', label: content.skillsSection.title, icon: <Icon name="container" />, Component: SkillsSection },
  { id: 'education', label: content.educationSection.title, icon: <GraduationCap aria-hidden="true" />, Component: EducationTimeline },
  { id: 'interests', label: content.interestsSection.title, icon: <Icon name="gamepad-2" />, Component: InterestsSection },
  { id: 'contact', label: content.contact.title, icon: <Icon name="mail" />, Component: ContactSection },
];

function PortfolioSections({ onProject }: { onProject: (id: string) => void }) {
  return <>
    <main id="main">
      {sections.map(({ id, Component }) => (
        <SectionReveal key={id} id={id} distance={id === 'top' ? 0 : undefined}>
          <Component onProject={onProject} />
        </SectionReveal>
      ))}
    </main>
    <SectionReveal><Footer /></SectionReveal>
  </>;
}

export function Portfolio() {
  const [target, setTarget] = useState<PortfolioDialog>(null);
  const project = target?.kind === 'project' ? projects.find(item => item.id === target.id) : undefined;
  const privacy = usePortfolioPrivacy(setTarget);
  let title = content.resumePreview.title;
  if (target?.kind === 'unlock') { title = 'share-code.sh'; }
  if (project) { title = `${project.id}.md`; }
  return (
    <PrivacyAccessProvider value={privacy.value}><div className="portfolio">
      <a className="skip-link" href="#main">跳到主要内容</a>
      <SiteBackground />
      <PortfolioSections onProject={id => setTarget({ kind: 'project', id })} />
      <SectionDock sections={sections} />
      <TerminalDialog title={title} open={target !== null} dismiss={privacy.dismiss} waitForReveal={Boolean(project)}
        onClose={privacy.closeDialog} onCloseStart={privacy.cancelUnlock}
        className={project ? 'project-dialog' : target?.kind === 'unlock' ? 'access-dialog' : undefined}>
        {target?.kind === 'unlock' && <ShareCodeTerminal />}
        {project && <ProjectDetail key={project.id} project={project} />}
        {target?.kind === 'resume' && privacy.urls && <ResumeViewer urls={privacy.urls} />}
      </TerminalDialog>
    </div></PrivacyAccessProvider>
  );
}

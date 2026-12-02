import { Icon } from '../ui/Icon';
import { Button } from '../ui/button';

interface ProjectActionProps {
  href: string;
  icon: 'arrow-up-right' | 'github';
  label: string;
}

export function ProjectAction({ href, icon, label }: ProjectActionProps) {
  return (
    <Button asChild variant="outline" size="project" className="project-action">
      <a href={href} target="_blank" rel="noreferrer"><Icon name={icon} /><span>{label}</span></a>
    </Button>
  );
}

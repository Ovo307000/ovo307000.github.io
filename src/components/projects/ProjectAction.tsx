import StarBorder from '../react-bits/StarBorder';
import { Icon } from '../ui/Icon';

const appearance = {
  className: 'project-action',
  color: '#dcf5bd',
  trailColor: '#a5cf76',
  duration: 7,
  glow: 0.5,
  trailLength: 0.35,
  sparkle: true,
  radius: 0,
  backgroundColor: 'var(--surface)',
  textColor: 'var(--accent)',
  borderColor: 'var(--border)'
};

type ProjectActionProps = { icon: 'file' | 'arrow-up-right' | 'github'; label: string } & (
  | { href: string; onClick?: never; accessibleLabel?: never }
  | { href?: never; onClick: () => void; accessibleLabel: string }
);

export function ProjectAction({ icon, label, href, onClick, accessibleLabel }: ProjectActionProps) {
  const children = <><Icon name={icon} /><span>{label}</span></>;

  if (href !== undefined) {
    return <StarBorder as="a" {...appearance} href={href} target="_blank" rel="noreferrer">{children}</StarBorder>;
  }

  return <StarBorder {...appearance} onClick={onClick} aria-label={accessibleLabel}>{children}</StarBorder>;
}

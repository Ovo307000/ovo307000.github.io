import type { ReactNode } from 'react';
import AnimatedContent from './react-bits/AnimatedContent';

export function SectionReveal({
  children,
  id,
  distance = 100,
}: { children: ReactNode; id?: string; distance?: number }) {
  return (
    <AnimatedContent id={id} className="section-reveal" distance={distance} duration={0.8}
      ease="power3.out" threshold={0.1} stagger={0.08} once style={{ visibility: 'visible' }}>
      {children}
    </AnimatedContent>
  );
}

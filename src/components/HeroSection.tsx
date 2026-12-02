import { content } from '../lib/content';
import { Button, BUTTON_CORNER_RADIUS } from './ui/button';
import { Icon } from './ui/Icon';
import { ProfileTerminal } from './ProfileTerminal';
import { HeroTitle } from './HeroTitle';
import { usePrivacyAccess } from './PrivacyAccess';
import StarBorder from './react-bits/StarBorder';

export function HeroSection() {
  const { openResume } = usePrivacyAccess();
  return (
    <section className="hero" aria-labelledby="hero-title">
      <p className="command hero-command">{content.retro.heroCommand}</p>
      <div className="hero-composition">
        <div className="hero-copy">
          <HeroTitle />
          <p className="hero-summary">{content.hero.summary}</p>
          <div className="hero-actions">
            <Button asChild variant="star-border">
              <StarBorder as="a" href="#projects" color="#dcf5bd" trailColor="#a5cf76" duration={7}
                glow={0.5} trailLength={0.35} sparkle radius={BUTTON_CORNER_RADIUS}
                backgroundColor="var(--surface)" textColor="var(--accent)" borderColor="var(--border)">
                <Icon name="code" />{content.hero.primaryAction}
              </StarBorder>
            </Button>
            <Button variant="outline" onClick={openResume}><Icon name="file" />{content.hero.secondaryAction}</Button>
          </div>
        </div>
        <ProfileTerminal />
      </div>
    </section>
  );
}

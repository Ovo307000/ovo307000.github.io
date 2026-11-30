import { content } from '../lib/content';
import { SectionHeading } from './ui/SectionHeading';
import { Button } from './ui/button';
import { Icon } from './ui/Icon';
import { usePrivacyAccess } from './PrivacyAccess';
import { ProtectedPlaceholder } from './ProtectedPlaceholder';

export function ContactSection() {
  const { profile, openResume } = usePrivacyAccess();
  return (
    <section className="section contact-section">
      <SectionHeading {...content.contact} />
      <div className="contact-actions">
        {!profile && <div className="contact-protected-actions">
          <ProtectedPlaceholder title="联系方式" target="contact" />
          <ProtectedPlaceholder title="完整简历" target="resume" />
        </div>}
        {profile && <Button asChild variant="outline"><a href={`mailto:${profile.email}`}><Icon name="mail" />{profile.email}</a></Button>}
        <Button asChild variant="outline"><a href={content.identity.githubUrl} target="_blank" rel="noreferrer"><Icon name="github" />{content.contact.githubLabel}</a></Button>
        {profile && <Button variant="outline" className="contact-resume" onClick={openResume}><Icon name="file" /><span className="contact-resume-desktop">{content.contact.resumeLabel}</span><span className="contact-resume-mobile">{content.mobile.resumeAction}</span></Button>}
      </div>
    </section>
  );
}

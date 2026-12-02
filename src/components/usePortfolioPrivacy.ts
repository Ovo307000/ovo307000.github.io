import { useRef, useState } from 'react';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import { usePrivateResume } from './usePrivateResume';
import type { PortfolioDialog, ProtectedSection } from '../lib/portfolioDialog';
import type { PrivacyAccessValue } from './PrivacyAccess';

type SetTarget = Dispatch<SetStateAction<PortfolioDialog>>;
type Access = ReturnType<typeof usePrivateResume>;

function requestUnlock(section: ProtectedSection, returnTarget: RefObject<ProtectedSection>, setTarget: SetTarget, access: Access): void {
  if (access.state.urls) {
    if (section === 'resume') { setTarget({ kind: 'resume' }); }
    else { document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    return;
  }
  returnTarget.current = section;
  setTarget({ kind: 'unlock' });
  access.showUnlock();
}

export function usePortfolioPrivacy(setTarget: SetTarget) {
  const access = usePrivateResume();
  const returnTarget = useRef<ProtectedSection>('contact');
  const [scrollAfterClose, setScrollAfterClose] = useState<ProtectedSection | null>(null);
  const { phase, busy, error, urls } = access.state;
  const request = (section: ProtectedSection = 'contact') => requestUnlock(section, returnTarget, setTarget, access);
  async function finishUnlock(code: string): Promise<boolean> {
    if (!await access.unlock(code)) { return false; }
    const section = returnTarget.current;
    if (section === 'resume') { setTarget({ kind: 'resume' }); }
    else { setScrollAfterClose(section); }
    return true;
  }
  function closeDialog() {
    if (phase === 'unlock') { access.lock(); }
    setTarget(null);
    if (!scrollAfterClose) { return; }
    setScrollAfterClose(null);
    requestAnimationFrame(() => document.getElementById(scrollAfterClose)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }
  const value: PrivacyAccessValue = {
    profile: urls?.profile ?? null, phase, busy, error,
    requestUnlock: request,
    finishUnlock,
    openResume: () => request('resume'),
    lock: access.lock,
  };
  return { value, urls, dismiss: scrollAfterClose !== null, closeDialog,
    cancelUnlock: () => { if (phase === 'unlock') { access.lock(); } },
  };
}

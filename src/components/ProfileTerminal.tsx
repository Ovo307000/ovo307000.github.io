import { content } from '../lib/content';
import { profileOutput } from '../lib/terminalFiles';
import { TerminalWindow } from './ui/TerminalWindow';
import { TerminalConsole } from './TerminalConsole';
import { TerminalCode } from './TerminalCode';

function ProfileOutput() {
  return (
    <div className="profile-output" lang="en">
      <p className="command">{content.terminal.command}</p>
      <TerminalCode output={profileOutput()} />
    </div>
  );
}

export function ProfileTerminal() {
  return (
    <TerminalWindow title={content.terminal.title} className="profile-terminal">
      <TerminalConsole intro={<ProfileOutput />} />
    </TerminalWindow>
  );
}

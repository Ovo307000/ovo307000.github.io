import { useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode, RefObject } from 'react';
import { TerminalEmulator } from './TerminalEmulator';
import type { ConsoleHandle } from './TerminalEmulator';
import { createTerminalShell } from '../lib/terminalShell';
import { colorTerminalEntry, terminalColors } from '../lib/terminalColors';
import { TerminalCode } from './TerminalCode';
import { TerminalAnsi } from './TerminalAnsi';
import { useTerminalFeedback } from './useTerminalFeedback';
import { usePrivacyAccess } from './PrivacyAccess';
import { AsciiReveal } from './canvas-ui/AsciiReveal';
import type { TerminalResult } from '../lib/terminalCommand';

interface TerminalConsoleProps { intro: ReactNode }

function submitCommand(terminal: ConsoleHandle | null, shell: ReturnType<typeof createTerminalShell>, directory: string,
  input: HTMLInputElement, publish: (result: TerminalResult) => void) {
  if (!terminal || !input.value.trim()) { return; }
  const command = input.value;
  const prompt = directory === '~' ? '$' : `${directory} $`;
  const sensitive = /^\s*unlock\s+\S/.test(command) && !/^\s*unlock\s+(?:-h|--help)\s*$/.test(command);
  if (sensitive) { terminal.pushToStdout(<TerminalAnsi text={`${terminalColors.green(prompt)} unlock ••••••`} />); }
  else { terminal.pushToStdout(<TerminalAnsi text={`${terminalColors.green(prompt)} ${command}`} />, { rawInput: command }); }
  publish(shell.execute(command));
  terminal.clearInput();
}

function completeInput(terminal: ConsoleHandle | null, shell: ReturnType<typeof createTerminalShell>, input: HTMLInputElement) {
  const result = shell.complete(input.value);
  input.value = result.value;
  input.setSelectionRange(result.value.length, result.value.length);
  if (result.candidates.length < 2) { return result.candidates.length === 0; }
  const message = result.candidates.map(colorTerminalEntry).join('  ');
  terminal?.pushToStdout(<TerminalAnsi text={message} />);
  terminal?.scrollToBottom();
  return false;
}

function handleConsoleKey(event: KeyboardEvent<HTMLDivElement>, terminal: ConsoleHandle | null,
  shell: ReturnType<typeof createTerminalShell>, submit: (input: HTMLInputElement) => void) {
  if (!(event.target instanceof HTMLInputElement)) { return; }
  if (event.key === 'Enter') {
    event.preventDefault();
    event.stopPropagation();
    submit(event.target);
    return false;
  }
  if (event.key !== 'Tab' || event.shiftKey) { return; }
  event.preventDefault();
  return completeInput(terminal, shell, event.target);
}

function useCommandOutput(terminal: RefObject<ConsoleHandle | null>, introSweep: AbortController) {
  const latestSweep = useRef<AbortController>(null);
  return (result: TerminalResult) => {
    introSweep.abort();
    latestSweep.current?.abort();
    const console = terminal.current;
    if (!console) { return; }
    if (result) {
      const activity = new AbortController();
      latestSweep.current = activity;
      console.pushToStdout(
        <AsciiReveal cue={activity.signal} duration={0.3} className="terminal-result">
          {typeof result === 'object' ? <TerminalCode output={result} /> : <TerminalAnsi text={result} />}
        </AsciiReveal>,
      );
    }
    console.scrollToBottom();
  };
}

function useConsoleInput() {
  const root = useRef<HTMLDivElement>(null);
  const consoleRef = useRef<ConsoleHandle>(null);
  const [introSweep] = useState(() => new AbortController());
  const publishResult = useCommandOutput(consoleRef, introSweep);
  const privacy = usePrivacyAccess();
  const privacyRef = useRef(privacy);
  const attempt = useRef(0);
  privacyRef.current = privacy;
  const [directory, setDirectory] = useState('~');
  const [shell] = useState(() => createTerminalShell(() => privacyRef.current.openResume(), setDirectory,
    () => consoleRef.current?.clearStdout(), {
      unlock: (code) => {
        if (code === undefined) { privacyRef.current.requestUnlock(); return; }
        const currentAttempt = ++attempt.current;
        void privacyRef.current.finishUnlock(code).then((success) => {
          if (currentAttempt !== attempt.current) { return; }
          const message = success ? 'Access granted.' : 'Access denied. Check the share code and try again.';
          publishResult(message);
        });
      }, lock: () => privacyRef.current.lock(),
    }));
  const feedback = useTerminalFeedback(root, shell, false, privacy.busy);
  useLayoutEffect(() => {
    const input = root.current?.querySelector('input');
    if (input) { input.readOnly = privacy.busy; }
  }, [privacy.busy]);
  function complete(event: KeyboardEvent<HTMLDivElement>) {
    if (privacy.busy) {
      if (event.key === 'Escape') {
        attempt.current++;
        privacy.lock();
        publishResult('Unlock cancelled.');
      }
      event.preventDefault(); event.stopPropagation(); return;
    }
    if (event.nativeEvent.isComposing) { event.stopPropagation(); return; }
    const noMatch = handleConsoleKey(event, consoleRef.current, shell,
      input => submitCommand(consoleRef.current, shell, directory, input, publishResult));
    if (noMatch !== undefined) { feedback.setNoMatch(noMatch); }
    if (noMatch) { consoleRef.current?.scrollToBottom(); }
  }
  return { root, consoleRef, directory, complete, introSweep: introSweep.signal, feedback: feedback.display };
}

export function TerminalConsole({ intro }: TerminalConsoleProps) {
  const { root, consoleRef, directory, complete, introSweep, feedback } = useConsoleInput();
  useLayoutEffect(() => { root.current?.querySelector('input')?.setAttribute('aria-label', 'Terminal command'); }, [root]);
  return (
    <div ref={root} className="terminal-console" lang="en" onKeyDownCapture={complete}>
      <TerminalEmulator terminalRef={consoleRef} prompt={directory === '~' ? '$' : `${directory} $`}
        intro={<AsciiReveal cue={introSweep} duration={0.7} className="terminal-intro" whenVisible>{intro}</AsciiReveal>} />
      {feedback}
    </div>
  );
}

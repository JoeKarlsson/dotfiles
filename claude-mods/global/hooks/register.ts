import type { EngineInterface, Register } from 'claude-code'

import { registerAgentDocs } from './agent-docs'
import { registerAgentWaitLimit } from './agent-wait-limit'
import { registerAgentWaiting } from './agent-waiting'
import { registerBareGuard, toastBareCheckouts } from './bare-guard'
import { BLOG_COMMAND, registerBlogCheck } from './blog-check'
import { registerCdataMarkdown } from './cdata-markdown'
import { registerChromeErrors } from './chrome-errors'
import { registerClaudeMdGuard } from './claude-md-guard'
import { registerCommitFormat } from './commit-format'
import { resendDecisions } from './decisions'
import { registerDesignCheck } from './design-check'
import { noteDuetStatusAtTurnEnd, registerDuetStatus } from './duet-status'
import { registerExcuseComments } from './excuse-comments'
import { registerExitWorktree } from './exit-worktree'
import { notifyFailure, toastFailure } from './failure'
import { registerFinishCheck, resetFinishCheck } from './finish-check'
import { resetHandoffNote, withHandoffInstructions, withHandoffNote } from './handoff-compact'
import { registerHomeClutter } from './home-clutter'
import { registerHooksPath, relativizeHooksPathAtStart } from './hooks-path'
import { registerLeftovers, stopAbandonedServersAtStart, stopLeftoversAtEnd } from './leftover-processes'
import { registerLintConfig } from './lint-config'
import { registerMainSync } from './main-sync'
import { registerKeystrokeGuard } from './keystroke-guard'
import { registerSessionNotes } from './session-notes'
import { registerNoScheduledJobs } from './no-scheduled-jobs'
import { registerDeleteGuard } from './delete-guard'
import { clearPendingOnOpen, followUpAtTurnEnd, registerOpenOutputs, resetOpenOutputs } from './open-outputs'
import { registerOutboundText, resetOutboundText } from './outbound-text'
import { forgetTouches, registerParallelSessions, sharedLabel } from './parallel-sessions'
import { registerPlumbingCommit } from './plumbing-commit'
import { registerPonytail, resetPonytail } from './ponytail'
import { registerPytestWorkers } from './pytest-workers'
import { startPrivateSync, toastLastSyncFailure } from './private-sync'
import { registerRepeatFailure } from './repeat-failure'
import { registerSensitiveShell } from './sensitive-shell'
import { notifyUnpushedAtEnd, unpushedLabel, unpushedUnderAnswer } from './unpushed'
import { registerPrintGuard } from './print-guard'
import { registerStashGuard } from './stash-guard'
import { registerVerification } from './verification'
import { registerWordGuard } from './word-guard'
import { registerWorktreeRefusal } from './worktree-refusal'
import { registerGhWatch } from './gh-watch'
import { registerZshPath } from './zsh-path'
import { registerShellTraps } from './shell-traps'
import { registerSecretBackup } from './secret-backup'
import { registerPushThenRemove } from './push-then-remove'
import { registerUpstreamTemplates } from './upstream-templates'
import { registerPrScreenshots } from './pr-screenshots'

// Guards fail open on purpose: a hook that throws is skipped, so a bug here lets
// a call through instead of blocking every call.

async function updateStatus($: EngineInterface) {
  const cwd = await $.session.cwd()
  const parts = (await Promise.all([sharedLabel($, cwd), unpushedLabel($, cwd)])).filter(Boolean)
  $.ui.status(parts.length ? parts.join(' · ') : undefined)
}

export const register: Register = on => {
  registerBareGuard(on)
  registerHooksPath(on)
  registerParallelSessions(on)
  registerCommitFormat(on)
  registerGhWatch(on)
  registerZshPath(on)
  registerShellTraps(on)
  registerSecretBackup(on)
  registerPushThenRemove(on)
  registerUpstreamTemplates(on)
  registerPrScreenshots(on)
  registerPytestWorkers(on)
  registerKeystrokeGuard(on)
  registerWordGuard(on)
  registerSensitiveShell(on)
  registerBlogCheck(on)
  registerDesignCheck(on)
  registerPonytail(on)
  registerExcuseComments(on)
  registerSessionNotes(on)
  registerLintConfig(on)
  registerHomeClutter(on)
  registerNoScheduledJobs(on)
  registerDeleteGuard(on)
  registerClaudeMdGuard(on)
  registerAgentDocs(on)
  registerAgentWaitLimit(on)
  registerRepeatFailure(on)
  registerCdataMarkdown(on)
  registerChromeErrors(on)
  registerWorktreeRefusal(on)
  registerExitWorktree(on)
  registerPrintGuard(on)
  registerStashGuard(on)
  registerPlumbingCommit(on)
  registerOpenOutputs(on)
  registerOutboundText(on)
  registerVerification(on)
  registerFinishCheck(on)
  registerLeftovers(on)
  registerAgentWaiting(on)
  registerMainSync(on)
  registerDuetStatus(on)

  on('session.start', async ($, e, next) => {
    const started = await next(e)
    await $.command.register(BLOG_COMMAND)
    void updateStatus($)
    void relativizeHooksPathAtStart($)
    void toastBareCheckouts($).catch(toastFailure($, 'Checking the shared checkouts for core.bare'))
    void toastLastSyncFailure($).catch(toastFailure($, 'Reading the last claude-private sync status'))
    void stopAbandonedServersAtStart($)
    $.clock.every(30_000, () => void updateStatus($))
    return started
  })

  // The one turn.start hook: per-turn state of the main loop starts over.
  on('turn.start', async ($, e, next) => {
    if (!e.agentId) {
      resetOpenOutputs()
      resetOutboundText()
      resetFinishCheck()
    }
    return next(e)
  })

  // The one turn.complete hook: features export what they do when a main-loop turn ends.
  on('turn.complete', async ($, e, next) => {
    const answer = await next(e)
    if (e.agentId !== undefined) return answer
    if (e.reason === 'answer') await noteDuetStatusAtTurnEnd($, e.answer)
    await followUpAtTurnEnd($, e.reason, e.answer)
    return e.reason === 'answer' ? unpushedUnderAnswer($, answer) : answer
  })

  // The one session.end hook: features export what they do at the end.
  on('session.end', async ($, e, next) => {
    if (e.reason === 'clear') { resendDecisions(); resetPonytail() }
    await Promise.all([stopLeftoversAtEnd($), notifyUnpushedAtEnd($), startPrivateSync($), e.reason === 'clear' ? null : forgetTouches($).catch(notifyFailure($, 'removing the parallel-session record'))])
    return next(e)
  })

  // The one session.compact hook: what the main loop's compaction keeps. What is re-sent after
  // it is detected by the prompt hook (session-notes.ts), since this hook can be skipped.
  on('session.compact', async ($, e, next) => (e.agentId !== undefined ? next(e) : next(withHandoffInstructions(e))))

  // The one unmatched tool.call hook: features that react to every main-loop call that ran.
  resetHandoffNote()
  on('tool.call', async ($, e, next) => {
    const ran = await next(e)
    if (e.agentId || ran.isError) return ran
    clearPendingOnOpen(e as { tool: string; command?: string })
    return withHandoffNote($, ran)
  })

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const ran = await next(e)
    if (/\bgit\b/.test(e.command)) void updateStatus($)
    return ran
  })
}

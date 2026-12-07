import type { On } from 'claude-code'

// 2026-11-30: a background subagent ended its turn with "Waiting for the apply to finish."
// Nothing of its own was running to wake it, so it never reported again. The apply landed
// within the hour, and the main loop kept telling Joe the work was still running for two hours.
// Every background agent's brief now says how to wait.
// 2026-12-07: a fix agent obeyed it for an hour, looping until old Wazuh events left a 6 h
// window, on a fix that had shipped that morning. Long waits now hand back with the check.
export const waitingRule =
  '\n\nWaiting (global mod): never end your turn to wait for something you did not start as your own ' +
  'background job (an auto-apply, a deploy, CI, a timer). Nothing wakes you, and your last message ' +
  'reads as "still running" long after it finished. Instead, poll it in a blocking loop ' +
  '(Monitor with an until-condition, or a Bash loop with a timeout) until it finishes, check the result, ' +
  'then report done or failed. Your final message is a result, never "waiting for X". ' +
  'A wait that ends more than 10 minutes out (old events aging out of a window, a nightly run, a timer) ' +
  'is not yours to sit through: report what you finished and the exact check to run after that time.'

export const withWaitingRule = (prompt: string) => prompt.includes('Waiting (global mod)') ? prompt : prompt + waitingRule

export function registerAgentWaiting(on: On) {
  on('agent.spawn', async ($, e, next) => {
    if (!e.background) return next(e)
    return next({ ...e, prompt: withWaitingRule(e.prompt) })
  })
}

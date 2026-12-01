import type { EngineInterface } from 'claude-code'

// A hook's own failure must not block or crash Claude Code, and must not pass
// silently either: these show it to Joe, then the hook carries on.

export const errorText = (err: unknown) => (err instanceof Error ? err.message : String(err))

// A catch handler that toasts `<what> failed: <error>` and resolves null.
export function toastFailure($: EngineInterface, what: string) {
  return (err: unknown) => {
    $.ui.toast(`${what} failed: ${errorText(err)}`)
    return null
  }
}

// The same at session end, where a toast is never drawn: a native notification instead.
export function notifyFailure($: EngineInterface, what: string) {
  return (err: unknown) => {
    void $.ui.notify(`${what} failed: ${errorText(err)}`, { title: 'Claude session ended' })
    return null
  }
}

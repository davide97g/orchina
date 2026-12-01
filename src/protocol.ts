// The worker <-> view contract, declared once: the worker, the panel and the editor read it.
import type { Snapshot } from './model'
export {}

declare module 'orca' {
  interface PluginRequests {
    /** The latest snapshot: windows, API-equivalent cost, fleet. */
    'orchina.snapshot': { output: Snapshot }
    /** Re-reads limits, transcripts and the fleet now. */
    'orchina.refresh': { output: Snapshot }
    /** Ends a stale agent session: focuses its terminal, types /exit (or /quit), closes it, goes back. */
    'orchina.close': { input: { key: string }; output: { closed: boolean; reason?: string } }
    /** Ends every stale session it can, one after another, then goes back. */
    'orchina.closeStale': { output: { closed: number; failed: number } }
    /** Shows the session's terminal in Orca. */
    'orchina.focus': { input: { key: string }; output: { focused: boolean } }
    /** Git projects the Riserva can launch into. */
    'orchina.projects': { output: { id: string; name: string }[] }
    'orchina.reserve.add': { input: { title: string; prompt: string; projectId: string; agent: 'claude' | 'codex' }; output: { ok: boolean } }
    'orchina.reserve.remove': { input: { id: string }; output: { ok: boolean } }
    /** Creates a worktree in the task's project and starts its agent with the prompt. */
    'orchina.reserve.launch': { input: { id: string }; output: { ok: boolean; reason?: string } }
  }
  interface PluginPanelEvents {
    /** Posted to every open view after each refresh. */
    'orchina.snapshot': Snapshot
  }
}

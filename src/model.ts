// Shared between the worker (status bar) and the views: the snapshot shape and the verdict.
import type { Limits, Window } from './limits'

export type AgentState = 'working' | 'blocked' | 'waiting' | 'done'

export interface FleetAgent {
  key: string
  provider: 'claude' | 'codex' | 'cursor' | 'other'
  name: string
  state: AgentState
  since: number
  avatar: number // 0..5, one of the crew critters
  stale: boolean // idle (or stuck) for longer than the stale threshold
  closable: boolean
  focusable: boolean // has a terminal Orca can show
  workspaceId: string
  orphaned: boolean // its tab was closed but the process still runs: reachable only by opening its workspace
  sessionId: string | null
  usd: number | null // API-equivalent cost of this session so far
  ctxPct: number | null // 0..1 of the context window at the last turn
  title: string | null // the session's own title (Claude Code ai-title), else the terminal title
  project: string
  subagents: { id: string; description: string; type: string }[] // at work right now // Orchina can end it: Claude or Codex, not waiting on a permission prompt
}

export interface Money {
  claude: number
  codex: number
}

export interface CostView {
  scanning: boolean
  ready: boolean
  cycleStart: number
  cycleEnd: number
  cycle: Money // this billing cycle
  last30: Money
  last7: Money // the pace behind the 30-day estimate
  last30Tokens: number
  window5h: Money
  window7d: Money
  today: Money
  daily: { day: string; claude: number; codex: number }[]
  unknownModels: string[]
}

export interface ReserveTask {
  id: string
  title: string
  prompt: string
  projectId: string
  projectName: string
  agent: 'claude' | 'codex'
  createdAt: number
}

export interface Insights {
  projects7: { name: string; usd: number }[]
  projects30: { name: string; usd: number }[]
  heat: number[][] // [weekday 0=Mon][hour] usd over 30 days
}

export interface Plans {
  claudeUsd: number
  codexUsd: number
  billingDay: number
  staleHours: number
  alerts: boolean
}

export interface Snapshot {
  now: number
  limits: Limits | null
  limitsError: string | null
  cost: CostView
  plans: Plans
  fleet: FleetAgent[]
  insights: Insights | null
  reserve: ReserveTask[]
}

export type VerdictWord = 'PUSH' | 'ON PACE' | 'SLOW DOWN' | 'MAXED' | '—'

export interface Verdict {
  word: VerdictWord
  mood: 'hungry' | 'content' | 'panic' | 'sleep'
  sub: string
  elapsed: number // 0..1 of the window
  forecast: number // % at reset at the current pace
  wallAt: number | null // ms
}

export function duration(ms: number): string {
  const min = Math.max(0, Math.round(ms / 60_000))
  if (min < 60) return `${min} min`
  if (min < 1440) {
    const h = Math.floor(min / 60)
    const m = min % 60
    return m ? `${h} h ${m}` : `${h} h`
  }
  const d = Math.floor(min / 1440)
  const h = Math.floor((min % 1440) / 60)
  return h ? `${d} d ${h} h` : `${d} d`
}

export function clock(ms: number): string {
  const d = new Date(ms)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function verdict(w: Window | null, now: number): Verdict {
  if (!w || !w.windowMinutes || !w.resetsAt) {
    return { word: '—', mood: 'content', sub: 'no data', elapsed: 0, forecast: 0, wallAt: null }
  }
  const len = w.windowMinutes * 60_000
  const start = w.resetsAt - len
  const elapsedMs = Math.min(len, Math.max(0, now - start))
  const elapsed = elapsedMs / len
  const left = w.resetsAt - now
  const e = Math.max(elapsedMs, len * 0.02)
  const forecast = (w.usedPercent * len) / e
  if (w.usedPercent >= 100) {
    return { word: 'MAXED', mood: 'sleep', sub: `back in ${duration(left)}`, elapsed, forecast: 100, wallAt: null }
  }
  if (forecast >= 100) {
    const wallAt = start + (e * 100) / Math.max(w.usedPercent, 0.01)
    const sub = len <= 6 * 3_600_000 ? `runs out at ${clock(wallAt)}, resets at ${clock(w.resetsAt)}` : `runs out in ${duration(wallAt - now)}`
    return { word: 'SLOW DOWN', mood: 'panic', sub, elapsed, forecast, wallAt }
  }
  if (forecast >= 85) {
    return { word: 'ON PACE', mood: 'content', sub: `you'll end at ${Math.round(forecast)}%`, elapsed, forecast, wallAt: null }
  }
  return {
    word: 'PUSH',
    mood: 'hungry',
    sub: `${Math.round(100 - w.usedPercent)}% left to use in ${duration(left)}`,
    elapsed,
    forecast,
    wallAt: null
  }
}

export function usd(v: number): string {
  if (v >= 1000) return `$${String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`
  if (v >= 100) return `$${v.toFixed(0)}`
  return `$${v.toFixed(2)}`
}

export function ratio(cost: number, plan: number): string | null {
  if (!plan || plan <= 0) return null
  const r = cost / plan
  return `×${r >= 10 ? r.toFixed(0) : r.toFixed(1)}`
}

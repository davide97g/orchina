// The landing page's live example: Orchina's real view, fed by a stand-in for Orca with made-up
// sample data (no real projects or sessions) that moves on its own.
import type { FleetAgent, ReserveTask, Snapshot } from '../src/model'

const MIN = 60_000
const H = 60 * MIN
const DAY = 24 * H
const now = () => Date.now()
const t0 = now()

function heat(): number[][] {
  // a plausible week: quiet nights, a morning ramp, an afternoon peak, lighter weekends
  return Array.from({ length: 7 }, (_, d) =>
    Array.from({ length: 24 }, (_, h) => {
      const day = h >= 9 && h <= 19 ? 1 : h >= 7 && h <= 22 ? 0.35 : 0.03
      const peak = Math.exp(-((h - 15) ** 2) / 10) * 1.4
      const weekend = d >= 5 ? 0.45 : 1
      return Math.round((day + peak) * weekend * (18 + ((d * 7 + h * 3) % 11)) * 100) / 100
    })
  )
}

function daily() {
  const out = []
  for (let i = 13; i >= 0; i--) {
    const d = new Date(t0 - i * DAY)
    const wk = d.getDay() === 0 || d.getDay() === 6
    const claude = (wk ? 40 : 160) + ((i * 37) % 90)
    out.push({ day: d.toISOString().slice(0, 10), claude, codex: (i * 13) % 25 })
  }
  return out
}

const fleet: FleetAgent[] = [
  { key: 'a', provider: 'claude', name: 'webshop · main', project: 'webshop', title: 'Checkout redesign', state: 'working', since: t0 - 23 * MIN, avatar: 1, stale: false, closable: false, focusable: true, workspaceId: 'w1', orphaned: false, sessionId: 's1', usd: 41.2, ctxPct: 0.58, subagents: [
    { id: 'x1', description: 'Review the payment form changes', type: 'code-reviewer' },
    { id: 'x2', description: 'Find every caller of applyCoupon', type: 'Explore' },
    { id: 'x3', description: 'Write tests for the cart totals', type: 'general-purpose' }
  ] },
  { key: 'b', provider: 'claude', name: 'mobile-app · feat/onboarding', project: 'mobile-app', title: 'Onboarding screens', state: 'working', since: t0 - 9 * MIN, avatar: 4, stale: false, closable: false, focusable: true, workspaceId: 'w2', orphaned: false, sessionId: 's2', usd: 12.8, ctxPct: 0.31, subagents: [] },
  { key: 'c', provider: 'claude', name: 'api · fix/rate-limits', project: 'api', title: 'Sliding-window rate limiter', state: 'blocked', since: t0 - 3 * MIN, avatar: 2, stale: false, closable: false, focusable: true, workspaceId: 'w3', orphaned: false, sessionId: 's3', usd: 18.5, ctxPct: 0.87, subagents: [] },
  { key: 'd', provider: 'codex', name: 'api · feat/search', project: 'api', title: 'Full-text search endpoint', state: 'working', since: t0 - 31 * MIN, avatar: 5, stale: false, closable: false, focusable: true, workspaceId: 'w4', orphaned: false, sessionId: 's4', usd: 3.9, ctxPct: 0.22, subagents: [] },
  { key: 'e', provider: 'cursor', name: 'landing · main', project: 'landing', title: 'Hero animation', state: 'working', since: t0 - 14 * MIN, avatar: 3, stale: false, closable: false, focusable: true, workspaceId: 'w5', orphaned: false, sessionId: null, usd: null, ctxPct: null, subagents: [] },
  { key: 'f', provider: 'claude', name: 'docs-site · main', project: 'docs-site', title: 'Migrate to the new theme', state: 'done', since: t0 - 18 * MIN, avatar: 0, stale: false, closable: false, focusable: true, workspaceId: 'w6', orphaned: false, sessionId: 's6', usd: 6.1, ctxPct: 0.19, subagents: [] },
  { key: 'g', provider: 'claude', name: 'game-jam · main', project: 'game-jam', title: 'Boss fight balancing', state: 'done', since: t0 - 3 * DAY - 4 * H, avatar: 2, stale: true, closable: true, focusable: true, workspaceId: 'w7', orphaned: false, sessionId: 's7', usd: 22.4, ctxPct: 0.44, subagents: [] }
]

let reserve: ReserveTask[] = [
  { id: 'r1', title: 'Add the missing tests to the cart module', prompt: 'Add the missing tests to the cart module', projectId: 'p1', projectName: 'webshop', agent: 'codex', createdAt: t0 },
  { id: 'r2', title: 'Write the API changelog for v2', prompt: 'Write the API changelog for v2', projectId: 'p3', projectName: 'api', agent: 'claude', createdAt: t0 }
]

const used = { claude5: 58, claude7: 41, codex5: 17, codex7: 23, cursor: 34 }

function snapshot(): Snapshot {
  const n = now()
  const w = (usedPercent: number, minutes: number, leftMin: number) => ({ usedPercent, windowMinutes: minutes, resetsAt: n + leftMin * MIN })
  return {
    now: n,
    limitsError: null,
    limits: {
      readAt: n,
      claude: { session: w(used.claude5, 300, 118), weekly: w(used.claude7, 10080, 2 * 1440 + 300), plan: 'max', status: 'ok', error: null },
      codex: { session: w(used.codex5, 300, 205), weekly: w(used.codex7, 10080, 4 * 1440), plan: 'plus', status: 'ok', error: null, resetCredits: { available: 2, nextExpiresAt: n + 9 * H } },
      cursor: { session: null, weekly: null, monthly: w(used.cursor, 43200, 17 * 1440), buckets: [{ name: 'Cursor Models', usedPercent: 12 }, { name: 'Other Models', usedPercent: 61 }], plan: 'pro', status: 'ok', error: null }
    },
    plans: { claudeUsd: 200, codexUsd: 20, billingDay: 1, staleHours: 2, alerts: true },
    fleet: fleet.map((a) => ({ ...a })),
    reserve,
    insights: {
      projects7: [
        { name: 'webshop', usd: 412 },
        { name: 'api', usd: 268 },
        { name: 'mobile-app', usd: 151 },
        { name: 'game-jam', usd: 97 },
        { name: 'docs-site', usd: 44 }
      ],
      projects30: [
        { name: 'webshop', usd: 1610 },
        { name: 'api', usd: 1022 },
        { name: 'mobile-app', usd: 540 },
        { name: 'game-jam', usd: 388 },
        { name: 'docs-site', usd: 151 }
      ],
      heat: heat()
    },
    cost: {
      scanning: false,
      ready: true,
      cycleStart: n - 12 * DAY,
      cycleEnd: n + 18 * DAY,
      cycle: { claude: 1480, codex: 190 },
      last30: { claude: 3326, codex: 385 },
      last7: { claude: 905, codex: 81 },
      last30Tokens: 8.7e9,
      window5h: { claude: 61.3, codex: 4.2 },
      window7d: { claude: 905, codex: 81 },
      today: { claude: 94.6, codex: 6.1 },
      daily: daily(),
      unknownModels: []
    }
  }
}

const listeners: ((s: Snapshot) => void)[] = []
const post = () => {
  const s = snapshot()
  for (const l of listeners) l(s)
}

;(globalThis as any).orca = {
  plugin: {
    on: (_e: string, fn: (s: Snapshot) => void) => {
      listeners.push(fn)
      return { dispose() {} }
    },
    request: async (name: string, input?: any) => {
      switch (name) {
        case 'orchina.projects':
          return [
            { id: 'p1', name: 'webshop' },
            { id: 'p2', name: 'mobile-app' },
            { id: 'p3', name: 'api' }
          ]
        case 'orchina.close': {
          const i = fleet.findIndex((a) => a.key === input.key)
          if (i >= 0) fleet.splice(i, 1)
          setTimeout(post, 300)
          return { closed: true }
        }
        case 'orchina.closeStale': {
          const n = fleet.filter((a) => a.closable).length
          for (let i = fleet.length - 1; i >= 0; i--) if (fleet[i].closable) fleet.splice(i, 1)
          setTimeout(post, 300)
          return { closed: n, failed: 0 }
        }
        case 'orchina.focus':
          return { focused: true }
        case 'orchina.reserve.add':
          reserve = [...reserve, { id: String(now()), title: input.prompt.slice(0, 60), prompt: input.prompt, projectId: input.projectId, projectName: input.projectId === 'p2' ? 'mobile-app' : input.projectId === 'p3' ? 'api' : 'webshop', agent: input.agent, createdAt: now() }]
          setTimeout(post, 100)
          return { ok: true }
        case 'orchina.reserve.remove':
          reserve = reserve.filter((t) => t.id !== input.id)
          setTimeout(post, 100)
          return { ok: true }
        case 'orchina.reserve.launch': {
          const t = reserve.find((x) => x.id === input.id)
          reserve = reserve.filter((x) => x.id !== input.id)
          if (t) fleet.unshift({ key: 'n' + now(), provider: t.agent, name: `${t.projectName} · reserve`, project: t.projectName, title: t.title, state: 'working', since: now(), avatar: Math.floor(Math.random() * 6), stale: false, closable: false, focusable: true, workspaceId: 'wn', orphaned: false, sessionId: null, usd: 0, ctxPct: 0.02, subagents: [] })
          setTimeout(post, 400)
          return { ok: true }
        }
        default:
          return snapshot()
      }
    }
  },
  // "Save the PNG card" downloads the card in a browser
  files: {
    saveAs: async ({ suggestedName, data }: { suggestedName: string; data: ArrayBuffer }) => {
      const url = URL.createObjectURL(new Blob([data], { type: 'image/png' }))
      const a = document.createElement('a')
      a.href = url
      a.download = suggestedName
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 5000)
      return { status: 'saved' }
    }
  }
}

// Life: the windows fill, sessions change state, subagents come and go.
let tick = 0
setInterval(() => {
  tick++
  used.claude5 = Math.min(99, used.claude5 + 0.4)
  used.codex5 = Math.min(99, used.codex5 + 0.15)
  const blocked = fleet.find((a) => a.key === 'c')
  if (blocked && tick % 4 === 0) {
    blocked.state = blocked.state === 'blocked' ? 'working' : 'blocked'
    blocked.since = now()
  }
  const main = fleet.find((a) => a.key === 'a')
  if (main && tick % 5 === 0) {
    main.subagents = main.subagents.length >= 3 ? main.subagents.slice(1) : [...main.subagents, { id: 'x' + tick, description: 'Check the mobile layout', type: 'Explore' }]
  }
  for (const a of fleet) if (a.usd != null && a.state === 'working') a.usd = Math.round((a.usd + 0.35) * 100) / 100
  post()
}, 3000)

const mode = new URLSearchParams(location.search).get('mode') === 'compact' ? 'compact' : 'big'
const { mount } = await import('../view/dashboard')
mount(document.body, mode)

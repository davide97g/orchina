// Writes a real snapshot (limits + cost from this machine) for the offline preview.
import { writeFileSync } from 'node:fs'
import { daily, newState, scan, sumBetween } from '../src/cost'
import { readLimits } from '../src/limits'
const DAY = 86_400_000
const now = Date.now()
const st = newState()
await scan(st, { sinceMs: now - 35 * DAY })
const limits = await readLimits()
const plans = { claudeUsd: Number(process.env.CLAUDE_USD ?? 0), codexUsd: Number(process.env.CODEX_USD ?? 0), billingDay: 1, staleHours: 2 }
const d = new Date(now)
const cycleStart = new Date(d.getFullYear(), d.getMonth(), 1).getTime()
const cycleEnd = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime()
const m = (b: any) => ({ claude: b.claude, codex: b.codex })
const w5 = limits.claude?.session
const today = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
// The fleet is an example (the real one comes from Orca's agents.list inside the plugin).
const fleet = process.env.FLEET ? [
  { key: 'a', provider: 'claude', name: 'contexto · main', state: 'working', since: now - 22 * 60000, avatar: 0, stale: false, closable: false, focusable: true },
  { key: 'b', provider: 'claude', name: 'orchina · main', state: 'working', since: now - 8 * 60000, avatar: 4, stale: false, closable: false, focusable: true },
  { key: 'c', provider: 'claude', name: 'pixelish · level-7', state: 'blocked', since: now - 3 * 60000, avatar: 1, stale: false, closable: false, focusable: true },
  { key: 'w', provider: 'codex', name: 'ula · osm-import', state: 'waiting', since: now - 25 * 60000, avatar: 3, stale: false, closable: false, focusable: true },
  { key: 'd', provider: 'codex', name: 'fronte-berico · bots-nav', state: 'done', since: now - 12 * 60000, avatar: 5, stale: false, closable: false, focusable: true },
  { key: 'e', provider: 'claude', name: 'cassette · main', state: 'done', since: now - 5.5 * 86400000, avatar: 2, stale: true, closable: true, focusable: true },
  { key: 'f', provider: 'claude', name: 'game-jam · develop', state: 'working', since: now - 94 * 3600000, avatar: 2, stale: true, closable: true, focusable: true }
] : []
const snap = {
  now, limits, limitsError: null, plans, fleet,
  cost: {
    scanning: false, ready: true, cycleStart, cycleEnd,
    cycle: m(sumBetween(st, cycleStart, now)),
    last30: m(sumBetween(st, now - 30 * DAY, now)),
    last7: m(sumBetween(st, now - 7 * DAY, now)),
    window5h: m(sumBetween(st, w5 ? w5.resetsAt - w5.windowMinutes * 60000 : now - 5 * 3600000, now)),
    window7d: m(sumBetween(st, now - 7 * DAY, now)),
    today: m(sumBetween(st, today, now)),
    daily: daily(st, 14), unknownModels: [...st.unknownModels]
  }
}
writeFileSync('scripts/preview/snapshot.json', JSON.stringify(snap, null, 1))
console.log(JSON.stringify(snap.cost.cycle), JSON.stringify(snap.cost.last30))

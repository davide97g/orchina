// Orchina's worker. It stays up while the plugin is enabled (it owns a status bar item):
// every minute it reads the 5 h / 7 day windows from Orca, the new transcript bytes for the
// API-equivalent cost, and the agents at work, then posts one snapshot to every open view.
import type { OrcaWorkerApi } from 'orca/worker'
import './protocol'
import { daily, heatmap, liveSubagents, newState, projectRanking, restore, scan, serialize, sumBetween, type CostState } from './cost'
import { loadCache, saveCache } from './cache'
import { readLimits, type Limits } from './limits'
import { clock, duration, ratio, usd, verdict, type AgentState, type FleetAgent, type Plans, type ReserveTask, type Snapshot } from './model'

const DAY = 86_400_000
const TICK = 20_000 // sessions, subagents and cost; the limits are read once a minute

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

function cycleBounds(billingDay: number, now = new Date()): [number, number] {
  const day = Math.min(28, Math.max(1, Math.round(billingDay || 1)))
  let start = new Date(now.getFullYear(), now.getMonth(), day)
  if (start.getTime() > now.getTime()) start = new Date(now.getFullYear(), now.getMonth() - 1, day)
  const end = new Date(start.getFullYear(), start.getMonth() + 1, day)
  return [start.getTime(), end.getTime()]
}

function startOfToday(): number {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d)

export default function activate(orca: OrcaWorkerApi): void {
  let cost: CostState = newState()
  let costReady = false
  let cacheLoaded = false
  let lastSave = 0
  let scanning = false
  let limits: Limits | null = null
  let limitsError: string | null = null
  let fleet: FleetAgent[] = []
  let plans: Plans = { claudeUsd: 0, codexUsd: 0, billingDay: 1, staleHours: 2, alerts: true }
  let reserve: ReserveTask[] = []
  const fired = new Set<string>()
  let last: Snapshot | null = null
  let busy: Promise<Snapshot> | null = null

  async function readPlans() {
    try {
      const s = await orca.settings.get()
      plans = {
        claudeUsd: num(s.claudePlanUsd, 0),
        codexUsd: num(s.codexPlanUsd, 0),
        billingDay: num(s.billingDay, 1),
        staleHours: num(s.staleHours, 2),
        alerts: s.alerts !== false
      }
    } catch (e) {
      orca.log(`settings: ${String(e)}`)
    }
  }

  async function readFleet() {
    try {
      const { workspaces } = await orca.host.call('workspace.list', { includeStatus: true })
      const live = workspaces.filter((w) => w.status && (w.status.state === 'working' || w.status.state === 'permission' || w.status.terminalCount > 0))
      const out: FleetAgent[] = []
      for (const w of live.slice(0, 24)) {
        let agents
        try {
          agents = (await orca.host.call('agents.list', { workspaceId: w.id })).agents
        } catch {
          continue
        }
        for (const a of agents) {
          const kind = (a.agent ?? '').toLowerCase()
          const provider = kind.includes('claude') ? 'claude' : kind.includes('codex') ? 'codex' : kind.includes('cursor') ? 'cursor' : 'other'
          // An agent whose tab was closed while its process kept running has no pane, so
          // agents.list gives no terminal: find it among the workspace's terminals by title.
          let terminalId = a.terminalId
          let orphaned = false
          if (!terminalId) {
            try {
              const { terminals } = await orca.host.call('terminal.list', { workspaceId: w.id })
              const clean = (t: string | null | undefined) => (t ?? '').replace(/^[^\p{L}\p{N}]+/u, '').trim()
              // Match by the agent's title, else by the session's own title from its transcript,
              // else take the workspace's only terminal no other agent holds.
              const want = clean(a.title) || clean(a.sessionId ? cost.sessions.get(a.sessionId)?.title : null)
              const taken = new Set(agents.map((x) => x.terminalId).filter(Boolean))
              const free = terminals.filter((t) => !taken.has(t.id))
              const hits = want ? free.filter((t) => clean(t.title) === want) : []
              const pick = hits.length === 1 ? hits[0] : free.length === 1 ? free[0] : null
              if (pick) {
                terminalId = pick.id
                orphaned = true
              }
            } catch {}
          }
          const key = terminalId ?? `${w.id}:${a.title ?? ''}`
          const idle = Date.now() - a.stateStartedAt
          const hour = 3_600_000
          // Done or idle past the threshold, or "working" for so long that it is surely stuck.
          const stale = (a.state !== 'working' && a.state !== 'blocked' && idle > plans.staleHours * hour) || (a.state === 'working' && idle > 12 * hour)
          out.push({
            key,
            provider,
            name: `${w.project ?? w.name} · ${w.branch ?? w.name}`,
            project: w.project ?? w.name,
            title: a.title ? a.title.replace(/^[^\p{L}\p{N}]+/u, '').trim() || null : null,
            subagents: [],
            state: a.state as AgentState,
            since: a.stateStartedAt,
            avatar: hash(key) % 6,
            stale,
            closable: stale && !!terminalId && provider !== 'other',
            focusable: !!terminalId,
            workspaceId: w.id,
            orphaned,
            sessionId: a.sessionId ?? null,
            usd: null,
            ctxPct: null
          })
        }
      }
      fleet = out.slice(0, 16)
    } catch (e) {
      orca.log(`fleet: ${String(e)}`)
    }
  }

  async function readCost() {
    if (scanning) return
    scanning = true
    try {
      if (!cacheLoaded) {
        cacheLoaded = true
        const raw = await loadCache()
        const restored = raw ? restore(raw) : null
        if (restored) {
          cost = restored
          costReady = true // the cached totals are good to show while the new bytes are read
          orca.log(`cache: ${cost.files.size} files, ${cost.hours.size} hours`)
        }
      }
      const t0 = Date.now()
      const r = await scan(cost, { sinceMs: Date.now() - 35 * DAY })
      if (r.bytes > 50e6) orca.log(`scan: ${r.files} files, ${(r.bytes / 1e9).toFixed(2)} GB, ${Date.now() - t0} ms`)
      costReady = true
      if (r.files && Date.now() - lastSave > 120_000) {
        lastSave = Date.now()
        await saveCache(serialize(cost, Date.now() - 40 * DAY)).catch((e) => orca.log(`cache save: ${String(e)}`))
      }
    } catch (e) {
      orca.log(`cost: ${String(e)}`)
    } finally {
      scanning = false
    }
  }

  async function readWindows() {
    try {
      limits = await readLimits()
      limitsError = null
    } catch (e) {
      limitsError = 'Could not read the limits from Orca'
      orca.log(`limits: ${String(e)}`)
    }
  }

  function withCost(list: FleetAgent[]): FleetAgent[] {
    return list.map((a) => {
      const st = a.sessionId ? cost.sessions.get(a.sessionId) : undefined
      const subs = a.sessionId ? liveSubagents(cost, a.sessionId).map((x) => ({ id: x.id, description: x.description, type: x.type })) : []
      if (!st) return { ...a, subagents: subs }
      return { ...a, usd: st.usd, ctxPct: st.ctxWindow ? Math.min(1, st.ctx / st.ctxWindow) : null, title: st.title ?? a.title, subagents: subs }
    })
  }

  function snapshot(): Snapshot {
    const now = Date.now()
    const [cycleStart, cycleEnd] = cycleBounds(plans.billingDay)
    const money = (b: { claude: number; codex: number }) => ({ claude: b.claude, codex: b.codex })
    const w5 = limits?.claude?.session
    const w7 = limits?.claude?.weekly
    return {
      now,
      limits,
      limitsError,
      plans,
      fleet: withCost(fleet),
      reserve,
      insights: costReady
        ? { projects7: projectRanking(cost, 7, now).slice(0, 8), projects30: projectRanking(cost, 30, now).slice(0, 8), heat: heatmap(cost, 30, now) }
        : null,
      cost: {
        scanning,
        ready: costReady,
        cycleStart,
        cycleEnd,
        cycle: money(sumBetween(cost, cycleStart, now)),
        last30: money(sumBetween(cost, now - 30 * DAY, now)),
        last7: money(sumBetween(cost, now - 7 * DAY, now)),
        last30Tokens: (() => {
          const b = sumBetween(cost, now - 30 * DAY, now)
          return b.claudeTokens + b.codexTokens
        })(),
        window5h: money(sumBetween(cost, w5 ? w5.resetsAt - w5.windowMinutes * 60_000 : now - 5 * 3_600_000, now)),
        window7d: money(sumBetween(cost, w7 ? w7.resetsAt - w7.windowMinutes * 60_000 : now - 7 * DAY, now)),
        today: money(sumBetween(cost, startOfToday(), now)),
        daily: daily(cost, 14),
        unknownModels: [...cost.unknownModels]
      }
    }
  }

  async function updateStatusBar(s: Snapshot) {
    const v = verdict(s.limits?.claude?.session ?? null, s.now)
    const used = s.limits?.claude?.session?.usedPercent
    const month = s.cost.last30.claude + s.cost.last30.codex
    const r = ratio(month, s.plans.claudeUsd + s.plans.codexUsd)
    const parts = [used == null ? 'Orchina' : `Claude 5h ${Math.round(used)}% · ${v.word}`]
    if (s.cost.ready) parts.push(r ? `${r} subscription` : `${usd(month)} API in 30 d`)
    const tone = v.word === 'SLOW DOWN' || v.word === 'MAXED' ? 'danger' : v.word === 'PUSH' ? 'warning' : v.word === 'ON PACE' ? 'success' : 'neutral'
    try {
      await orca.host.call('statusBar.update', {
        id: 'orchina',
        text: parts.join(' · '),
        tone,
        tooltip: `${v.sub}. Last 30 days at API prices: ${usd(s.cost.last30.claude)} Claude + ${usd(s.cost.last30.codex)} Codex.`
      })
    } catch (e) {
      orca.log(`status bar: ${String(e)}`)
    }
  }

  async function refresh(): Promise<Snapshot> {
    if (busy) return busy
    busy = (async () => {
      const stale = !limits || Date.now() - limits.readAt > 55_000
      await Promise.all([readPlans(), stale ? readWindows() : Promise.resolve(), readFleet()])
      // The first transcript scan takes ~30 s: post the windows first, the cost when it lands.
      const first = !costReady
      if (first) {
        last = snapshot()
        orca.panels.post('orchina.snapshot', last)
        void updateStatusBar(last)
      }
      await readCost()
      last = snapshot()
      orca.panels.post('orchina.snapshot', last)
      void updateStatusBar(last)
      checkAlerts(last)
      return last
    })().finally(() => {
      busy = null
    })
    return busy
  }

  let fleetTimer: ReturnType<typeof setTimeout> | null = null
  orca.events.on('agent.status.changed', () => {
    if (fleetTimer) return
    fleetTimer = setTimeout(async () => {
      fleetTimer = null
      await readFleet()
      if (last) {
        last = { ...last, fleet: withCost(fleet), now: Date.now() }
        orca.panels.post('orchina.snapshot', last)
      }
    }, 800)
  })

  orca.settings.onDidChange(() => void refresh())
  orca.panels.handle('orchina.snapshot', async () => last ?? (await refresh()))
  orca.panels.handle('orchina.refresh', () => refresh())
  const exitCommand = (a: FleetAgent) => (a.provider === 'codex' ? '/quit' : '/exit')

  // Orca lets a plugin type into or close only terminals of the focused workspace: go there,
  // end the agent gracefully (its conversation stays in history, resumable), close the terminal.
  async function closeOne(a: FleetAgent): Promise<string | null> {
    const key = a.key
    try {
      if (a.orphaned) {
        // No pane to focus: open its workspace, which makes its terminals closable.
        await orca.host.call('workspace.open', { workspaceId: a.workspaceId })
      } else {
        const { focused } = await orca.host.call('terminal.focus', { terminalId: key })
        if (!focused) return 'Orca did not bring that terminal forward.'
      }
      // terminal.focus answers before the workspace switch lands: wait until the focused
      // workspace lists this terminal, or sendText is refused as "outside the active worktree".
      let ready = false
      for (let i = 0; i < 15 && !ready; i++) {
        const ctx = await orca.host.call('workspace.readContext', {})
        ready = a.orphaned ? ctx?.workspaceId === a.workspaceId || !!ctx?.terminals.some((t) => t.id === key) : !!ctx?.terminals.some((t) => t.id === key)
        if (!ready) await new Promise((r) => setTimeout(r, 200))
      }
      try {
        await orca.host.call('terminal.sendText', { terminalId: key, text: exitCommand(a), enter: true })
        await new Promise((r) => setTimeout(r, 1500))
      } catch (e) {
        // An orphaned terminal may refuse input; closing it still ends the agent.
        if (!a.orphaned) throw e
        orca.log(`close ${key}: no exit typed (${String(e)})`)
      }
      try {
        await orca.host.call('terminal.close', { terminalId: key })
      } catch (e) {
        orca.log(`close ${key}: terminal stayed open: ${String(e)}`)
        if (a.orphaned) return 'Orca kept that terminal open'
      }
      orca.log(`close ${key}: done (workspace ready=${ready})`)
      return null
    } catch (e) {
      orca.log(`close ${key}: ${String(e)}`)
      const msg = String((e as Error)?.message ?? e)
      return msg.includes('outside the active') ? 'Orca did not switch to its workspace' : 'Orca refused the command'
    }
  }

  async function withFocusRestored<T>(fn: () => Promise<T>): Promise<T> {
    let back: string | undefined
    try {
      back = (await orca.host.call('workspace.readContext', {}))?.workspaceId
    } catch {}
    try {
      return await fn()
    } finally {
      if (back) {
        try {
          await orca.host.call('workspace.open', { workspaceId: back })
        } catch {
          try {
            await orca.host.call('commands.run', { action: 'worktree.history.back' })
          } catch {}
        }
      }
    }
  }

  function afterClose(keys: string[]) {
    fleet = fleet.filter((x) => !keys.includes(x.key))
    if (last) orca.panels.post('orchina.snapshot', (last = { ...last, fleet: withCost(fleet), now: Date.now() }))
    setTimeout(() => void readFleet().then(() => last && orca.panels.post('orchina.snapshot', (last = { ...last, fleet: withCost(fleet), now: Date.now() }))), 2000)
  }

  orca.panels.handle('orchina.close', async ({ key }) => {
    const a = fleet.find((x) => x.key === key)
    if (!a) return { closed: false, reason: 'Session not found: refresh and try again.' }
    if (!a.closable) return { closed: false, reason: 'This session cannot be closed from here.' }
    const err = await withFocusRestored(() => closeOne(a))
    if (err) return { closed: false, reason: err }
    afterClose([key])
    return { closed: true }
  })

  orca.panels.handle('orchina.closeStale', async () => {
    const targets = fleet.filter((a) => a.closable)
    const done: string[] = []
    await withFocusRestored(async () => {
      for (const a of targets) if (!(await closeOne(a))) done.push(a.key)
    })
    afterClose(done)
    return { closed: done.length, failed: targets.length - done.length }
  })

  orca.panels.handle('orchina.focus', async ({ key }) => {
    const a = fleet.find((x) => x.key === key)
    if (a?.orphaned) {
      try {
        await orca.host.call('workspace.open', { workspaceId: a.workspaceId })
        return { focused: true }
      } catch (e) {
        orca.log(`focus ${key}: ${String(e)}`)
        return { focused: false }
      }
    }
    try {
      const { focused } = await orca.host.call('terminal.focus', { terminalId: key })
      return { focused }
    } catch (e) {
      orca.log(`focus ${key}: ${String(e)}`)
      return { focused: false }
    }
  })

  // ---- "use it or lose it" alerts, each at most once per window / credit
  async function loadFired() {
    try {
      const v = await orca.storage.get('alerts.fired')
      if (Array.isArray(v)) for (const k of v) if (typeof k === 'string') fired.add(k)
    } catch {}
  }
  async function notify(key: string, title: string, body: string) {
    if (fired.has(key)) return
    fired.add(key)
    try {
      await orca.storage.set('alerts.fired', [...fired].slice(-60))
      await orca.host.call('notifications.show', { title, body })
    } catch (e) {
      orca.log(`notify: ${String(e)}`)
    }
  }
  function checkAlerts(s: Snapshot) {
    if (!s.plans.alerts || !s.limits) return
    for (const prov of ['claude', 'codex'] as const) {
      const w = s.limits[prov]?.session
      if (!w) continue
      const v = verdict(w, s.now)
      const left = w.resetsAt - s.now
      const name = prov === 'claude' ? 'Claude' : 'Codex'
      const inReserve = reserve.filter((t) => t.agent === prov).length
      if (v.word === 'PUSH' && left > 0 && left <= 45 * 60_000 && w.usedPercent <= 60) {
        void notify(`waste:${prov}:${w.resetsAt}`, `${name}: use it or lose it`, `${Math.round(100 - w.usedPercent)}% of the 5-hour window is still free and it resets at ${clock(w.resetsAt)}.${inReserve ? ` You have ${inReserve} tasks in the Reserve.` : ''}`)
      }
      if (v.word === 'SLOW DOWN' && v.wallAt && v.wallAt - s.now <= 60 * 60_000 && w.resetsAt - v.wallAt > 10 * 60_000) {
        void notify(`wall:${prov}:${w.resetsAt}`, `${name}: about to run out`, `At this pace the 5-hour window runs out at ${clock(v.wallAt)}; it resets at ${clock(w.resetsAt)}.`)
      }
    }
    const rc = s.limits.codex?.resetCredits
    if (rc?.available && rc.nextExpiresAt && rc.nextExpiresAt - s.now <= 3 * 3_600_000 && rc.nextExpiresAt > s.now) {
      void notify(`credit:${rc.nextExpiresAt}`, 'Codex: a reset credit is expiring', `It expires in ${duration(rc.nextExpiresAt - s.now)}: if the window fills up, use it first.`)
    }
  }

  // ---- Riserva: work to start when a window would otherwise go to waste
  async function loadReserve() {
    try {
      const v = await orca.storage.get('reserve')
      if (Array.isArray(v)) reserve = v as unknown as ReserveTask[]
    } catch {}
  }
  async function saveReserve() {
    await orca.storage.set('reserve', reserve as unknown as import('orca/worker').JsonValue)
    if (last) orca.panels.post('orchina.snapshot', (last = { ...last, reserve, now: Date.now() }))
  }
  orca.panels.handle('orchina.projects', async () => {
    const { projects } = await orca.host.call('project.list', {})
    return projects.filter((p) => p.kind === 'git' && !p.hidden).map((p) => ({ id: p.id, name: p.name }))
  })
  orca.panels.handle('orchina.reserve.add', async ({ title, prompt, projectId, agent }) => {
    const { projects } = await orca.host.call('project.list', {})
    const p = projects.find((x) => x.id === projectId)
    if (!p || !prompt.trim()) return { ok: false }
    reserve = [...reserve, { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, title: title.trim() || prompt.trim().slice(0, 60), prompt: prompt.trim(), projectId, projectName: p.name, agent, createdAt: Date.now() }]
    await saveReserve()
    return { ok: true }
  })
  orca.panels.handle('orchina.reserve.remove', async ({ id }) => {
    reserve = reserve.filter((t) => t.id !== id)
    await saveReserve()
    return { ok: true }
  })
  orca.panels.handle('orchina.reserve.launch', async ({ id }) => {
    const t = reserve.find((x) => x.id === id)
    if (!t) return { ok: false, reason: 'Task not found' }
    const slug = t.title.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'reserve'
    try {
      await orca.host.call('workspace.create', { projectId: t.projectId, name: `reserve-${slug}`, agent: t.agent, prompt: t.prompt })
    } catch (e) {
      orca.log(`reserve launch: ${String(e)}`)
      return { ok: false, reason: 'Orca did not create the worktree' }
    }
    reserve = reserve.filter((x) => x.id !== id)
    await saveReserve()
    setTimeout(() => void refresh(), 3000)
    return { ok: true }
  })

  orca.commands.register('orchina.refresh', async () => {
    const s = await refresh()
    const total = s.cost.cycle.claude + s.cost.cycle.codex
    return `Orchina: ${usd(total)} at API prices this cycle`
  })

  void Promise.all([loadReserve(), loadFired()]).then(() => refresh())
  setInterval(() => void refresh(), TICK)
}

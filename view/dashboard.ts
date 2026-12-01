// Orchina's view, shared by the big editor tab and the compact sidebar panel.
// Talks to the worker only: `orchina.snapshot` on load, then every post it makes.
import '../src/protocol'
import { clock, duration, ratio, usd, verdict, type FleetAgent, type Snapshot, type Verdict } from '../src/model'
import type { Window } from '../src/limits'
import { accordion, EXTRA_CSS, NATIVE_CSS, renderInsights, renderReserve, shareCard } from './extras'

type Mode = 'big' | 'compact'
type Prov = 'claude' | 'codex' | 'cursor'

const asset = (name: string) => new URL(`../assets/${name}.png`, import.meta.url).href
const brandLogo = (prov: Prov) => new URL(`../assets/brand/${prov}.svg`, import.meta.url).href
// Brand colours: Anthropic terracotta; OpenAI is monochrome, so Codex is white on the dark theme.
const COLORS: Record<Prov, string> = { claude: '#D97757', codex: '#e9ecf1', cursor: '#aeb6c4' }
const SKIN: Record<Prov, string> = { claude: 'claude', codex: 'codex', cursor: 'cursor' }
const LABEL: Record<Prov, string> = { claude: 'Claude', codex: 'Codex', cursor: 'Cursor' }
const VCOLOR: Record<string, string> = { PUSH: '#f5b941', 'ON PACE': '#4fd1a0', 'SLOW DOWN': '#ff6b6b', MAXED: '#ff6b6b', '—': 'var(--orca-muted-foreground)' }
const TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>'
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

const CSS = `
:root { color-scheme: light dark; }
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; }
body { background: var(--orca-background); color: var(--orca-foreground); font-family: ui-rounded, "SF Pro Rounded", var(--orca-font-sans), system-ui, sans-serif; font-size: 13px; overflow: auto; }
.ob { padding: 18px 22px 28px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; max-width: 1180px; margin: 0 auto; }
.ob.compact { padding: 12px; gap: 12px; }
.head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.brand { display: flex; align-items: center; gap: 10px; }
.brand b { font-size: 22px; font-weight: 800; letter-spacing: -0.02em; }
.compact .brand b { font-size: 16px; }
.brand span, .muted { color: var(--orca-muted-foreground); }
.btn { font: inherit; border: 1px solid var(--orca-border); background: var(--orca-secondary); color: var(--orca-secondary-foreground); border-radius: 999px; padding: 5px 12px; cursor: pointer; }
.btn:focus-visible { outline: 2px solid var(--orca-ring); outline-offset: 2px; }
.dials { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 18px; }
.dial[hidden] { display: none; }
.compact .dials { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.card { background: var(--orca-card); color: var(--orca-card-foreground); border: 1px solid var(--orca-border); border-radius: 22px; padding: 16px; min-width: 0; }
.compact .card { border-radius: 16px; padding: 12px; }
.dial { display: grid; justify-items: center; gap: 6px; position: relative; }
.stagewrap { position: relative; width: 100%; max-width: 420px; aspect-ratio: 1; }
.compact .stagewrap { max-width: 170px; }
.compact .dial { gap: 3px; padding: 10px 8px; }
.compact .crew { width: 21%; }
.compact .mascot { width: 48%; }
.compact .brandbadge { width: 16%; left: 66%; top: 62%; }
.compact .sub { display: none; }
.compact .prov { font-size: 12px; }
.compact .sub { font-size: 11px; line-height: 1.3; }
.compact .week { font-size: 10.5px; gap: 2px 6px; }
.compact .week .pill { font-size: 10px; padding: 0 6px; }
.stagewrap canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.mascot { position: absolute; left: 50%; top: 47%; width: 40%; transform: translate(-50%, -50%); filter: drop-shadow(0 0 10px rgba(255,255,255,.14)) drop-shadow(0 8px 14px rgba(0,0,0,.3)); animation: bob 2.8s ease-in-out infinite; pointer-events: none; }
.brandbadge { position: absolute; left: 63%; top: 60%; width: 11%; aspect-ratio: 1; border-radius: 50%; padding: 2.2%; box-shadow: 0 0 0 2px var(--orca-card), 0 4px 10px rgba(0,0,0,.3); pointer-events: none; }
.brandbadge.claude { background: #f4ede4; }
.brandbadge.codex, .brandbadge.cursor { background: #ffffff; }
.prov img { width: 18px; height: 18px; border-radius: 50%; padding: 2px; }
.brandmini.claude { background: #f4ede4; }
.brandmini.codex, .brandmini.cursor { background: #ffffff; }
.est { font-size: 12px; color: var(--orca-muted-foreground); justify-self: stretch; text-align: left; }
.est b { color: var(--orca-foreground); font-weight: 700; }
.compact .est { font-size: 10.5px; line-height: 1.3; }
.fhead { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.fhead h3 { margin: 0; }
.bin { display: inline-flex; align-items: center; gap: 6px; font: inherit; font-size: 11px; font-weight: 700; border-radius: 999px; padding: 3px 9px; border: 1px solid var(--orca-border); background: transparent; color: var(--orca-muted-foreground); cursor: pointer; }
.bin svg { width: 14px; height: 14px; }
.bin:hover, .bin:focus-visible { color: #ff6b6b; border-color: #ff6b6b; }
.bin.danger { background: #ff6b6b; border-color: #ff6b6b; color: #fff; }
.agent.go { cursor: pointer; border-radius: 8px; margin: 0 -6px; padding: 0 6px; }
.agent.go:hover, .agent.go:focus-visible { background: var(--orca-accent); outline: none; }
.mascot.panic { animation: shake .35s linear infinite; }
.mascot.sleep { animation: breathe 4s ease-in-out infinite; }
@keyframes bob { 50% { transform: translate(-50%, -54%); } }
@keyframes shake { 25% { transform: translate(-52%, -50%) rotate(-3deg); } 75% { transform: translate(-48%, -50%) rotate(3deg); } }
@keyframes breathe { 50% { transform: translate(-50%, -50%) scale(1.04, .97); } }
.crew { position: absolute; width: 14%; pointer-events: auto; cursor: default; transform: translate(-50%, -50%); filter: drop-shadow(0 0 6px rgba(255,255,255,.16)) drop-shadow(0 4px 8px rgba(0,0,0,.3)); }
.crew.blocked { filter: drop-shadow(0 0 10px #ff6b6b); }
.crew.sess { width: 17%; cursor: pointer; z-index: 2; transition: transform .15s; }
.crew.sess:hover, .crew.sess:focus-visible { transform: translate(-50%, -50%) scale(1.12); outline: none; }
.crew.sub { width: 7.5%; z-index: 3; pointer-events: auto; }
.crew.stale { opacity: .45; filter: grayscale(.6); }
.compact .crew.sess { width: 22%; }
.compact .crew.sub { width: 11%; }
.tip { position: absolute; z-index: 5; transform: translateX(-50%); min-width: 160px; max-width: 240px; display: grid; gap: 2px; padding: 8px 10px; border-radius: calc(var(--orca-radius, 10px) - 2px); background: var(--orca-popover); color: var(--orca-popover-foreground); border: 1px solid var(--orca-border); box-shadow: 0 8px 24px rgba(0,0,0,.35); font-size: 12px; pointer-events: none; }
.tip b { font-weight: 600; }
.tip .hint { font-size: 11px; color: var(--orca-muted-foreground); font-style: italic; }
.prov { justify-self: stretch; justify-content: center; position: relative; }
.exp { position: absolute; right: 0; top: 50%; transform: translateY(-50%); display: inline-flex; padding: 4px; color: var(--orca-muted-foreground); background: transparent; border-color: transparent; }
.exp:hover, .exp:focus-visible { color: var(--orca-foreground); background: var(--orca-accent); }
.exp svg { width: 13px; height: 13px; }
.tip[hidden] { display: none; }
.dial.expanded { grid-column: 1 / -1; }
.dial.expanded .stagewrap { max-width: 520px; }
.compact .dial.expanded .stagewrap { max-width: 300px; }
.detail { justify-self: stretch; display: grid; gap: 6px; }
.detail:empty { display: none; }
.drow { display: grid; gap: 4px; padding: 6px 8px; border-radius: calc(var(--orca-radius, 10px) - 4px); border: 1px solid var(--orca-border); }
.drow.go { cursor: pointer; }
.drow.go:hover, .drow.go:focus-visible { background: var(--orca-accent); outline: none; }
.dh { display: grid; grid-template-columns: 10px minmax(0, 1fr); gap: 8px; align-items: center; }
.dt { display: grid; min-width: 0; }
.dt b { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dt span { font-size: 11.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dsub { display: grid; grid-template-columns: 8px minmax(0, 1fr); gap: 8px; align-items: center; margin-left: 18px; font-size: 11.5px; color: var(--orca-muted-foreground); }
.dsub .sdot { width: 7px; height: 7px; border-radius: 50%; background: #4fd1a0; }
.dsub span:last-child { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sdot { width: 10px; height: 10px; border-radius: 50%; }
.crew.done, .crew.waiting { opacity: .55; }
.badge { position: absolute; transform: translate(-50%, -50%); font-size: 11px; font-weight: 800; background: #ff6b6b; color: #fff; border-radius: 999px; padding: 0 5px; }
.pct { font-size: 40px; font-weight: 800; letter-spacing: -0.03em; line-height: 1; font-variant-numeric: tabular-nums; }
.compact .pct { font-size: 22px; }
.word { font-size: 18px; font-weight: 800; letter-spacing: .02em; }
.compact .word { font-size: 12px; }
.sub { color: var(--orca-muted-foreground); justify-self: stretch; text-align: left; }
.week { font-size: 12px; color: var(--orca-muted-foreground); justify-self: stretch; display: flex; flex-wrap: wrap; justify-content: flex-start; gap: 4px 8px; align-items: center; }
.pill { border-radius: 999px; padding: 1px 8px; font-weight: 700; font-size: 11px; }
.prov { display: flex; align-items: center; gap: 8px; font-weight: 700; }
.dot { width: 9px; height: 9px; border-radius: 50%; }
.money { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 18px; align-items: center; }
.compact .money { grid-template-columns: minmax(0, 1fr); gap: 10px; }
.hero { display: grid; gap: 8px; }
.acc { padding: 0; }
.acchead { all: unset; box-sizing: border-box; width: 100%; display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; gap: 12px; padding: 14px 16px; cursor: pointer; border-radius: inherit; }
.acchead:focus-visible { outline: 2px solid var(--orca-ring); outline-offset: -2px; }
.acctitle { font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: .06em; color: var(--orca-muted-foreground); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.accval { display: inline-flex; align-items: baseline; gap: 8px; font-variant-numeric: tabular-nums; }
.accval b { font-size: 22px; font-weight: 900; letter-spacing: -0.02em; color: #ec8a6a; }
.accx { font-size: 16px; font-weight: 800; color: #f5b941; }
.chev { display: inline-flex; width: 18px; height: 18px; color: var(--orca-muted-foreground); transition: transform .2s; }
.acc.open .chev { transform: rotate(180deg); }
.acc .money { padding: 0 16px 16px; }
.money[hidden] { display: none; }
.compact .acchead { padding: 10px 12px; gap: 8px; }
.compact .acctitle { font-size: 11px; }
.compact .accval b { font-size: 18px; }
.compact .accx { font-size: 14px; }
.compact .acc .money { padding: 0 12px 12px; }
.tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.tile { display: grid; gap: 2px; align-content: start; padding: 12px 14px; border-radius: 16px; background: color-mix(in srgb, var(--orca-foreground) 5%, transparent); border: 1px solid var(--orca-border); min-width: 0; }
.tile.hot { background: color-mix(in srgb, #D97757 16%, transparent); border-color: color-mix(in srgb, #D97757 45%, transparent); }
.tl { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: .06em; color: var(--orca-muted-foreground); }
.tv { font-size: 40px; font-weight: 900; letter-spacing: -0.03em; line-height: 1.05; font-variant-numeric: tabular-nums; }
.tile.hot .tv { color: #ec8a6a; }
.tx { font-size: 18px; font-weight: 800; color: #f5b941; }
.tn { font-size: 11.5px; color: var(--orca-muted-foreground); }
.compact .tv { font-size: 26px; }
.compact .tx { font-size: 14px; }
.compact .tile { padding: 10px; border-radius: 12px; }
.trash { display: inline-flex; align-items: center; gap: 4px; font: inherit; font-size: 11px; font-weight: 700; border-radius: 999px; padding: 3px 6px; border: 1px solid var(--orca-border); background: transparent; color: var(--orca-muted-foreground); cursor: pointer; }
.trash svg { width: 13px; height: 13px; }
.trash:hover, .trash:focus-visible { color: #ff6b6b; border-color: #ff6b6b; }
.trash.danger { background: #ff6b6b; border-color: #ff6b6b; color: #fff; padding: 3px 8px; }
.trash:disabled { opacity: .6; cursor: default; }
.hero .big { font-size: 64px; font-weight: 900; letter-spacing: -0.04em; line-height: .95; background: linear-gradient(90deg, #D97757, #f5b941 55%, #e9ecf1); -webkit-background-clip: text; background-clip: text; color: transparent; font-variant-numeric: tabular-nums; }
.compact .hero .big { font-size: 40px; }
.hero .line { font-size: 15px; }
.hero .line b { font-weight: 800; }
.rows { display: grid; gap: 6px; }
.row { display: flex; justify-content: space-between; gap: 10px; font-variant-numeric: tabular-nums; }
.row span:first-child { color: var(--orca-muted-foreground); }
.bars { display: flex; align-items: flex-end; gap: 4px; height: 70px; }
.bar { flex: 1; display: flex; flex-direction: column; border-radius: 6px; overflow: hidden; min-height: 3px; }
.bar i { display: block; flex: none; }
.fleet { display: grid; gap: 6px; }
.agent { display: grid; grid-template-columns: 10px minmax(0, 1fr) auto; gap: 10px; align-items: center; min-height: 26px; }
.agent .sdot { width: 10px; height: 10px; border-radius: 50%; }
.agent .sdot.working { animation: pulse 1.6s ease-in-out infinite; }
@keyframes pulse { 50% { opacity: .45; } }
.agent .acts { display: flex; gap: 6px; align-items: center; }
.agent.stale .nm { color: var(--orca-muted-foreground); }
.mini { font: inherit; font-size: 11px; font-weight: 700; border-radius: 999px; padding: 1px 9px; border: 1px solid var(--orca-border); background: transparent; color: var(--orca-foreground); cursor: pointer; white-space: nowrap; }
.mini.danger { border-color: #ff6b6b; background: #ff6b6b; color: #fff; }
.mini:disabled { opacity: .5; cursor: default; }
.agent .nm { display: grid; min-width: 0; }
.agent .nm > span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.agent .meta { font-size: 11px; color: var(--orca-muted-foreground); font-variant-numeric: tabular-nums; }
.agent .meta.ctx-amber { color: #f5b941; }
.agent .meta.ctx-red { color: #ff6b6b; }
.accsub { font-size: 15px; font-weight: 800; }
.st { font-size: 11px; font-weight: 700; border-radius: 999px; padding: 1px 8px; white-space: nowrap; }
.warn { border: 1px dashed var(--orca-border); border-radius: 14px; padding: 10px 12px; color: var(--orca-muted-foreground); }
h3 { margin: 0 0 8px; font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: .06em; color: var(--orca-muted-foreground); }
@media (max-width: 760px) { .big .dials, .big .money { grid-template-columns: minmax(0, 1fr); } }
@media (prefers-reduced-motion: reduce) { .mascot { animation: none !important; } }
`

interface DialState {
  prov: Prov
  canvas: HTMLCanvasElement
  wrap: HTMLElement
  mascot: HTMLImageElement
  crew: Map<string, { img: HTMLImageElement; badge: HTMLElement; ang: number; agent: FleetAgent; subs: Map<string, { img: HTMLImageElement; ang: number }> }>
  expanded: boolean
  tip: HTMLDivElement
  detail: HTMLDivElement
  cur: { su: number; se: number; wu: number; we: number }
  to: { su: number; se: number; wu: number; we: number }
  t0: number
  v5: Verdict
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (text != null) e.textContent = text
  return e
}

function arc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, a0: number, a1: number, w: number, color: string, alpha = 1, dash?: number[], glow = 0) {
  if (a1 <= a0) return
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color
  ctx.lineWidth = w
  ctx.lineCap = dash ? 'butt' : 'round'
  if (dash) ctx.setLineDash(dash)
  if (glow) {
    ctx.shadowColor = color
    ctx.shadowBlur = glow
  }
  ctx.beginPath()
  ctx.arc(cx, cy, r, -Math.PI / 2 + a0 * Math.PI * 2, -Math.PI / 2 + a1 * Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

function target(w5: Window | null, w7: Window | null, now: number) {
  const el5 = verdict(w5, now).elapsed
  const el7 = verdict(w7, now).elapsed
  return { su: (w5?.usedPercent ?? 0) / 100, se: el5, wu: (w7?.usedPercent ?? 0) / 100, we: el7 }
}

export function mount(root: HTMLElement, mode: Mode) {
  const style = document.createElement('style')
  style.textContent = CSS + EXTRA_CSS + NATIVE_CSS
  document.head.append(style)
  const app = el('div', `ob ${mode}`)
  root.append(app)

  const head = el('div', 'head')
  const brand = el('div', 'brand')
  const logo = el('img')
  logo.src = asset('pod-4')
  logo.width = mode === 'big' ? 34 : 24
  logo.alt = ''
  brand.append(logo, el('b', '', 'Orchina'))
  const stamp = el('span', 'muted')
  brand.append(stamp)
  const refresh = el('button', 'btn', 'Refresh')
  refresh.type = 'button'
  head.append(brand, refresh)

  const dials = el('div', 'dials')
  const states: DialState[] = (['claude', 'codex', 'cursor'] as Prov[]).map((prov) => {
    const card = el('div', 'card dial')
    const top = el('div', 'prov')
    const dot = el('span', 'dot')
    dot.style.background = COLORS[prov]
    const blogo = el('img', `brandmini ${prov}`)
    blogo.src = brandLogo(prov)
    blogo.alt = ''
    top.append(blogo, el('span', '', LABEL[prov]))
    const exp = el('button', 'btn exp')
    exp.type = 'button'
    exp.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>'
    exp.title = 'Expand: every session and subagent'
    exp.setAttribute('aria-label', `Expand ${LABEL[prov]}`)
    top.append(exp)
    void dot
    const wrap = el('div', 'stagewrap')
    const canvas = el('canvas')
    const mascot = el('img', 'mascot')
    mascot.alt = ''
    const badge = el('img', `brandbadge ${prov}`)
    badge.src = brandLogo(prov)
    badge.alt = LABEL[prov]
    const tip = el('div', 'tip')
    tip.hidden = true
    wrap.append(canvas, mascot, badge, tip)
    const pct = el('div', 'pct', '—')
    const word = el('div', 'word', '')
    const sub = el('div', 'sub', '')
    const week = el('div', 'week', '')
    const est = el('div', 'est', '')
    const detail = el('div', 'detail')
    card.append(top, wrap, pct, word, sub, week, est, detail)
    card.dataset.prov = prov
    dials.append(card)
    const zero = { su: 0, se: 0, wu: 0, we: 0 }
    const st: DialState = { prov, canvas, wrap, mascot, crew: new Map(), cur: zero, to: zero, t0: 0, v5: verdict(null, Date.now()), expanded: false, tip, detail }
    exp.addEventListener('click', () => {
      st.expanded = !st.expanded
      card.classList.toggle('expanded', st.expanded)
      exp.innerHTML = st.expanded ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14h6v6"/><path d="M20 10h-6V4"/><path d="M14 10l7-7"/><path d="M3 21l7-7"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>'
      exp.title = st.expanded ? 'Collapse' : 'Expand: every session and subagent'
      if (snap) apply(snap)
    })
    return st
  })

  // Tokenmaxxing folds: closed it shows only the 30-day value and the multiplier.
  const moneyAcc = accordion('money', mode, 'money', mode === 'big')
  const moneyCard = moneyAcc.card
  const money = moneyAcc.body
  const insAcc = accordion('insights', mode, 'ins', mode === 'big')
  const range: { v: 7 | 30 } = { v: 7 }
  const reserveCard = el('div', 'card res-card')
  const rerenderInsights = (): void => {
    if (snap) renderInsights(insAcc, snap, range, rerenderInsights)
  }
  let projects: { id: string; name: string }[] | null = null
  let projectsLoading = false
  const loadProjects = () => {
    if (projectsLoading) return
    projectsLoading = true
    orca.plugin
      .request('orchina.projects', undefined, { timeoutMs: 20_000 })
      .then((p) => {
        projects = p
        if (snap) renderReserve(reserveCard, snap, mode, projects, loadProjects)
      })
      .catch(() => (projectsLoading = false))
  }
  const fleetCard = el('div', 'card')
  app.append(head, dials, moneyCard, fleetCard, insAcc.card, reserveCard)

  let snap: Snapshot | null = null

  function renderMoney(s: Snapshot) {
    money.replaceChildren()
    const hero = el('div', 'hero')
    const c = s.cost
    // The comparison people quote: a month of API-priced usage against a month of subscription.
    const month = c.last30.claude + c.last30.codex
    const plan = s.plans.claudeUsd + s.plans.codexUsd
    const r = ratio(month, plan)
    const hv: Node[] = []
    if (c.ready) {
      hv.push(el('b', '', usd(month)))
      if (r) hv.push(el('span', 'accx', r))
    } else hv.push(el('span', 'muted', '…'))
    moneyAcc.setHead('Tokenmaxxing', hv)
    if (!c.ready) {
      hero.append(el('div', 'big', '…'), el('div', 'line muted', 'Reading the Claude Code and Codex transcripts (about a minute the first time).'))
    } else {
      const pace = ((c.last7.claude + c.last7.codex) / 7) * 30
      const tiles = el('div', 'tiles')
      const tile = (label: string, value: number, x: string | null, note: string, hot = false) => {
        const t = el('div', `tile${hot ? ' hot' : ''}`)
        t.append(el('span', 'tl', label), el('span', 'tv', usd(value)))
        if (x) t.append(el('span', 'tx', `${x} the subscription`))
        t.append(el('span', 'tn', note))
        tiles.append(t)
      }
      tile('Last 30 days', month, r, plan ? `at API prices, with ${usd(plan)} a month` : 'at API prices', true)
      tile('At this pace', pace, ratio(pace, plan), 'in 30 days, at the last 7 days\' pace')
      hero.append(tiles)
      const split = el('div', 'muted')
      split.textContent = `Claude ${usd(c.last30.claude)}${s.plans.claudeUsd ? ` (${ratio(c.last30.claude, s.plans.claudeUsd)})` : ''} · Codex ${usd(c.last30.codex)}${s.plans.codexUsd ? ` (${ratio(c.last30.codex, s.plans.codexUsd)})` : ''}`
      hero.append(split)
      const cm = s.limits?.cursor?.monthly
      if (cm) hero.append(el('div', 'muted', `Cursor: ${Math.round(cm.usedPercent)}% of the monthly plan used. Cursor keeps no token counts on disk, so it has no API price here.`))
      const share = el('button', 'btn share', 'Save the PNG card')
      share.type = 'button'
      share.title = 'A 1080×1350 trading card with your multiplier and the orcas, for social media'
      share.addEventListener('click', async () => {
        share.disabled = true
        share.textContent = 'Drawing…'
        try {
          share.textContent = await shareCard(s)
        } catch (e) {
          share.textContent = 'Error'
          share.title = String((e as Error)?.message ?? e)
        }
        setTimeout(() => {
          share.disabled = false
          share.textContent = 'Save the PNG card'
        }, 2500)
      })
      hero.append(share)
      if (!plan) hero.append(el('div', 'warn', 'Set your monthly Claude and Codex price in Settings › Plugins › Orchina to see the multiplier.'))
    }
    const side = el('div', 'rows')
    const row = (k: string, v: string) => {
      const r = el('div', 'row')
      r.append(el('span', '', k), el('span', '', v))
      side.append(r)
    }
    if (c.ready) {
      row('Today', usd(c.today.claude + c.today.codex))
      row('This 5-hour window (Claude)', usd(c.window5h.claude))
      row('Last 7 days', usd(c.window7d.claude + c.window7d.codex))
      row(`Cycle since ${new Date(c.cycleStart).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}`, usd(c.cycle.claude + c.cycle.codex))
      const max = Math.max(1, ...c.daily.map((d) => d.claude + d.codex))
      const bars = el('div', 'bars')
      for (const d of c.daily) {
        const tot = d.claude + d.codex
        const b = el('div', 'bar')
        b.style.height = `${Math.max(4, (tot / max) * 100)}%`
        const cx = el('i')
        cx.style.background = COLORS.codex
        cx.style.height = `${tot ? (d.codex / tot) * 100 : 0}%`
        const cl = el('i')
        cl.style.background = COLORS.claude
        cl.style.height = `${tot ? (d.claude / tot) * 100 : 100}%`
        if (!tot) cl.style.opacity = '.25'
        b.append(cx, cl)
        b.title = `${d.day}: ${usd(d.claude)} Claude, ${usd(d.codex)} Codex`
        bars.append(b)
      }
      side.append(el('span', 'muted', 'Last 14 days'), bars)
    }
    money.append(hero, side)
  }

  const STATE_LABEL: Record<string, [string, string]> = {
    working: ['working', '#4fd1a0'],
    blocked: ['needs you', '#ff6b6b'],
    waiting: ['idle', '#f5b941'],
    done: ['done', '#7cc4ff']
  }

  function renderFleet(s: Snapshot) {
    const stale = s.fleet.filter((a) => a.stale)
    const head = `Pod · ${s.fleet.filter((a) => a.state === 'working' && !a.stale).length} working${stale.length ? ` · ${stale.length} forgotten` : ''}`
    const fhead = el('div', 'fhead')
    fhead.append(el('h3', '', head))
    const closable = s.fleet.filter((a) => a.closable)
    if (closable.length) {
      const bin = el('button', 'bin')
      bin.type = 'button'
      bin.title = 'Closes every forgotten session: the conversations stay in history'
      const icon = TRASH
      const idle = () => (bin.innerHTML = `${icon}<span>${closable.length}</span>`)
      idle()
      bin.setAttribute('aria-label', `Close ${closable.length} forgotten sessions`)
      let armed = false
      let disarm: ReturnType<typeof setTimeout> | undefined
      bin.addEventListener('click', async () => {
        if (!armed) {
          armed = true
          bin.classList.add('danger')
          bin.innerHTML = `${icon}<span>Close ${closable.length}?</span>`
          disarm = setTimeout(() => {
            armed = false
            bin.classList.remove('danger')
            idle()
          }, 4000)
          return
        }
        clearTimeout(disarm)
        bin.disabled = true
        bin.innerHTML = `${icon}<span>Closing…</span>`
        try {
          const r = await orca.plugin.request('orchina.closeStale', undefined, { timeoutMs: 120_000 })
          bin.innerHTML = `${icon}<span>${r.closed} closed${r.failed ? `, ${r.failed} not` : ''}</span>`
        } catch (e) {
          bin.innerHTML = `${icon}<span>Error</span>`
          bin.title = String((e as Error)?.message ?? e)
        }
      })
      fhead.append(bin)
    }
    fleetCard.replaceChildren(fhead)
    const list = el('div', 'fleet')
    if (!s.fleet.length) list.append(el('div', 'muted', 'No agents open.'))
    // Live sessions first, forgotten ones at the bottom.
    const rows = [...s.fleet].sort((a, b) => Number(a.stale) - Number(b.stale))
    for (const a of rows) {
      const row = el('div', `agent${a.stale ? ' stale' : ''}${a.focusable ? ' go' : ''}`)
      if (a.focusable) {
        row.tabIndex = 0
        row.title = 'Open in Orca'
        const go = (ev: Event) => {
          if ((ev.target as HTMLElement).closest('button')) return
          void orca.plugin.request('orchina.focus', { key: a.key }, { timeoutMs: 10_000 })
        }
        row.addEventListener('click', go)
        row.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault()
            go(ev)
          }
        })
      }
      const [label, color] = a.stale
        ? [a.state === 'working' ? 'stuck?' : 'forgotten', '#9aa0ae']
        : (STATE_LABEL[a.state] ?? ['', '#9aa0ae'])
      const dot = el('span', `sdot ${a.stale ? '' : a.state}`)
      dot.style.background = a.stale ? 'transparent' : color
      if (a.stale) dot.style.boxShadow = `inset 0 0 0 2px ${STATE_LABEL[a.state]?.[1] ?? '#9aa0ae'}`
      const st = el('span', 'st', `${label} · ${duration(s.now - a.since)}`)
      st.style.background = `color-mix(in srgb, ${color} 22%, transparent)`
      st.style.color = color
      const acts = el('span', 'acts')
      acts.append(st)
      if (a.closable) {
        const btn = el('button', 'trash')
        btn.type = 'button'
        btn.innerHTML = TRASH
        btn.title = 'Close the session: the conversation stays in history and can be resumed'
        btn.setAttribute('aria-label', `Close ${a.name}`)
        let armed = false
        let disarm: ReturnType<typeof setTimeout> | undefined
        btn.addEventListener('click', async () => {
          if (!armed) {
            armed = true
            btn.innerHTML = `${TRASH}<span>Sure?</span>`
            btn.classList.add('danger')
            disarm = setTimeout(() => {
              armed = false
              btn.innerHTML = TRASH
              btn.classList.remove('danger')
            }, 4000)
            return
          }
          clearTimeout(disarm)
          btn.disabled = true
          btn.innerHTML = `${TRASH}<span>Closing…</span>`
          try {
            const r = await orca.plugin.request('orchina.close', { key: a.key }, { timeoutMs: 20_000 })
            if (r.closed) row.remove()
            else {
              btn.innerHTML = `${TRASH}<span>${r.reason ?? 'Not closed'}</span>`
              btn.title = r.reason ?? ''
              btn.disabled = false
            }
          } catch (e) {
            btn.innerHTML = `${TRASH}<span>Error</span>`
            btn.title = String((e as Error)?.message ?? e)
          }
        })
        acts.append(btn)
      }
      const nm = el('span', 'nm')
      nm.append(el('span', '', `${a.name}${a.provider !== 'other' ? ` · ${LABEL[a.provider]}` : ''}`))
      const meta: string[] = []
      if (a.usd != null) meta.push(usd(a.usd))
      if (a.ctxPct != null) meta.push(`context ${Math.round(a.ctxPct * 100)}%`)
      if (meta.length) {
        const m = el('span', 'meta', meta.join(' · '))
        if (a.ctxPct != null && a.ctxPct >= 0.8) m.classList.add(a.ctxPct >= 0.92 ? 'ctx-red' : 'ctx-amber')
        nm.append(m)
      }
      row.append(dot, nm, acts)
      list.append(row)
    }
    fleetCard.append(list)
  }

  function apply(s: Snapshot) {
    snap = s
    stamp.textContent = `at ${clock(s.now)}${s.cost.scanning ? ' · reading logs…' : ''}`
    for (const d of states) {
      const lim = s.limits?.[d.prov] ?? null
      // Cursor has a single monthly window: it takes the main ring, with no second one.
      const w5 = (d.prov === 'cursor' ? lim?.monthly : lim?.session) ?? null
      const w7 = d.prov === 'cursor' ? null : (lim?.weekly ?? null)
      const wl = d.prov === 'cursor' ? 'month' : '5 h'
      d.wrap.parentElement!.hidden = d.prov === 'cursor' && !lim
      d.to = target(w5, w7, s.now)
      d.t0 = performance.now()
      d.v5 = verdict(w5, s.now)
      const v7 = verdict(w7, s.now)
      const card = d.wrap.parentElement!
      const [pct, word, sub, week, est] = [card.children[2], card.children[3], card.children[4], card.children[5], card.children[6]] as HTMLElement[]
      // The mascot follows the sessions: asleep with none open, calm when they all idle,
      // and the window's verdict while something is at work.
      const open = s.fleet.filter((a) => a.provider === d.prov && !a.stale)
      const busy = open.some((a) => a.state === 'working' || a.state === 'blocked')
      const mood = d.v5.word === 'MAXED' || !open.length ? 'sleep' : busy ? d.v5.mood : 'content'
      d.mascot.src = asset(`${SKIN[d.prov]}-${mood}`)
      d.mascot.className = `mascot ${mood}`
      d.mascot.title = !open.length ? 'No sessions open' : busy ? `${open.length} sessions open` : 'Sessions open, none working'
      const guess = (v: typeof d.v5, w: typeof w5, label: string) =>
        !w ? '' : v.word === 'SLOW DOWN' && v.wallAt ? `${label}: <b>runs out ${w.windowMinutes <= 360 ? `at ${clock(v.wallAt)}` : `in ${duration(v.wallAt - s.now)}`}</b>` : `${label} <b>${Math.round(Math.min(100, v.forecast))}%</b> at reset`
      const g5 = guess(d.v5, w5, wl)
      const g7 = guess(v7, w7, '7 d')
      est.innerHTML = g5 || g7 ? `At this pace: ${[g5, g7].filter(Boolean).join(' · ')}` : ''
      pct.textContent = w5 ? `${Math.round(w5.usedPercent)}%` : '—'
      word.textContent = w5 ? d.v5.word : lim?.error ? 'no data' : '—'
      word.style.color = VCOLOR[d.v5.word]
      sub.textContent = w5 ? `${wl} · ${d.v5.sub}` : (lim?.error ?? s.limitsError ?? '')
      week.replaceChildren()
      if (w7) {
        const p = el('span', 'pill', v7.word)
        p.style.background = `color-mix(in srgb, ${VCOLOR[v7.word]} 22%, transparent)`
        p.style.color = VCOLOR[v7.word]
        week.append(el('span', '', `7 d ${Math.round(w7.usedPercent)}%`), p, el('span', '', `resets in ${duration(w7.resetsAt - s.now)}`))
      }
      if (lim?.buckets?.length) week.append(...lim.buckets.map((b) => el('span', '', `${b.name} ${Math.round(b.usedPercent)}%`)))
      if (d.prov === 'codex' && lim?.resetCredits) week.append(el('span', '', `· ${lim.resetCredits.available} reset credits`))
      // The orbit: sessions as big orcas, their subagents as a small pod around them.
      // Default view: only sessions at work; expanded: every session of this provider.
      const atWork = (a: FleetAgent) => !a.stale && (a.state === 'working' || a.state === 'blocked')
      const mine = s.fleet.filter((a) => a.provider === d.prov && (d.expanded || atWork(a)))
      const keep = new Set(mine.map((a) => a.key))
      for (const [k, c] of d.crew) {
        if (keep.has(k)) continue
        c.img.remove()
        c.badge.remove()
        for (const x of c.subs.values()) x.img.remove()
        d.crew.delete(k)
      }
      mine.forEach((a, i) => {
        let c = d.crew.get(a.key)
        if (!c) {
          const img = el('img', 'crew sess')
          img.src = asset(`pod-${a.avatar}`)
          img.alt = ''
          img.tabIndex = 0
          const badge = el('span', 'badge', '!')
          d.wrap.append(img, badge)
          const cc = { img, badge, ang: (i / Math.max(1, mine.length)) * Math.PI * 2, agent: a, subs: new Map() }
          c = cc
          const show = () => showTip(d, cc)
          img.addEventListener('mouseenter', show)
          img.addEventListener('focus', show)
          img.addEventListener('mouseleave', () => (d.tip.hidden = true))
          img.addEventListener('blur', () => (d.tip.hidden = true))
          img.addEventListener('click', () => {
            if (cc.agent.focusable) void orca.plugin.request('orchina.focus', { key: cc.agent.key }, { timeoutMs: 10_000 })
          })
          img.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter' && cc.agent.focusable) void orca.plugin.request('orchina.focus', { key: cc.agent.key }, { timeoutMs: 10_000 })
          })
          d.crew.set(a.key, c)
        }
        c.agent = a
        c.img.className = `crew sess ${a.state}${a.stale ? ' stale' : ''}`
        c.img.setAttribute('aria-label', `${a.title ?? a.name}: open in Orca`)
        c.badge.hidden = a.state !== 'blocked'
        const subKeep = new Set(a.subagents.map((x) => x.id))
        for (const [k, x] of c.subs) if (!subKeep.has(k)) (x.img.remove(), c.subs.delete(k))
        a.subagents.forEach((sa, j) => {
          if (c!.subs.has(sa.id)) return
          const img = el('img', 'crew sub')
          let h = 0
          for (const ch of sa.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
          img.src = asset(`pod-${h % 6}`)
          img.alt = ''
          img.title = sa.description
          d.wrap.append(img)
          c!.subs.set(sa.id, { img, ang: (j / Math.max(1, a.subagents.length)) * Math.PI * 2 })
        })
      })
      renderDetail(d, s)
    }
    renderMoney(s)
    renderFleet(s)
    renderReserve(reserveCard, s, mode, projects, loadProjects)
    rerenderInsights()
  }

  function showTip(d: DialState, c: { img: HTMLImageElement; agent: FleetAgent }) {
    const a = c.agent
    const now = snap?.now ?? Date.now()
    d.tip.replaceChildren()
    d.tip.append(el('b', '', a.title ?? a.name))
    if (a.title) d.tip.append(el('span', '', a.name))
    const bits = [`${STATE_LABEL[a.state]?.[0] ?? a.state} · ${duration(now - a.since)}`]
    if (a.usd != null) bits.push(usd(a.usd))
    if (a.ctxPct != null) bits.push(`context ${Math.round(a.ctxPct * 100)}%`)
    d.tip.append(el('span', 'muted', bits.join(' · ')))
    if (a.subagents.length) d.tip.append(el('span', 'muted', `${a.subagents.length} subagents: ${a.subagents.slice(0, 3).map((x) => x.description).join(', ')}`))
    if (a.focusable) d.tip.append(el('span', 'hint', 'Click to open it in Orca'))
    const left = parseFloat(c.img.style.left) || 0
    const top = parseFloat(c.img.style.top) || 0
    const w = d.wrap.getBoundingClientRect().width
    d.tip.style.left = `${Math.min(Math.max(left, 90), w - 90)}px`
    d.tip.style.top = `${top + w * 0.1}px`
    d.tip.hidden = false
  }

  function renderDetail(d: DialState, s: Snapshot) {
    d.detail.replaceChildren()
    if (!d.expanded) return
    const list = s.fleet.filter((a) => a.provider === d.prov)
    if (!list.length) {
      d.detail.append(el('div', 'muted', 'No sessions open.'))
      return
    }
    for (const a of list) {
      const row = el('div', `drow${a.focusable ? ' go' : ''}`)
      const head = el('div', 'dh')
      const dot = el('span', 'sdot')
      dot.style.background = a.stale ? 'transparent' : (STATE_LABEL[a.state]?.[1] ?? '#9aa0ae')
      if (a.stale) dot.style.boxShadow = 'inset 0 0 0 2px #9aa0ae'
      const t = el('div', 'dt')
      t.append(el('b', '', a.title ?? a.name))
      const meta = [a.title ? a.name : null, `${a.stale ? 'forgotten' : (STATE_LABEL[a.state]?.[0] ?? a.state)} · ${duration(s.now - a.since)}`, a.usd != null ? usd(a.usd) : null, a.ctxPct != null ? `context ${Math.round(a.ctxPct * 100)}%` : null].filter(Boolean)
      t.append(el('span', 'muted', meta.join(' · ')))
      head.append(dot, t)
      row.append(head)
      for (const sa of a.subagents) {
        const sr = el('div', 'dsub')
        sr.append(el('span', 'sdot working'), el('span', '', sa.description || sa.type || 'subagent'))
        row.append(sr)
      }
      if (a.focusable) {
        row.tabIndex = 0
        const go = () => void orca.plugin.request('orchina.focus', { key: a.key }, { timeoutMs: 10_000 })
        row.addEventListener('click', go)
        row.addEventListener('keydown', (ev) => ev.key === 'Enter' && go())
      }
      d.detail.append(row)
    }
  }

  function draw(d: DialState, now: number, dt: number) {
    const rect = d.wrap.getBoundingClientRect()
    const dpr = Math.min(2, devicePixelRatio || 1)
    const W = Math.round(rect.width * dpr)
    if (!W) return
    if (d.canvas.width !== W) {
      d.canvas.width = W
      d.canvas.height = W
    }
    const ctx = d.canvas.getContext('2d')!
    const k = W / 420
    const cx = W / 2
    const cy = W / 2
    let p = reduce ? 1 : Math.min(1, (now - d.t0) / 900)
    p = 1 - Math.pow(1 - p, 3)
    const f = d.cur
    const t = d.to
    const v = { su: f.su + (t.su - f.su) * p, se: f.se + (t.se - f.se) * p, wu: f.wu + (t.wu - f.wu) * p, we: f.we + (t.we - f.we) * p }
    if (p >= 1) d.cur = t
    else d.cur = d.cur // keep the start until the tween ends
    ctx.clearRect(0, 0, W, W)
    const color = COLORS[d.prov]
    const track = getComputedStyle(document.body).getPropertyValue('--orca-border').trim() || '#2a2d38'
    const Ro = 192 * k
    const Rw = 160 * k
    const Rs = 132 * k
    ctx.save()
    ctx.setLineDash([2 * k, 8 * k])
    ctx.strokeStyle = track
    ctx.lineWidth = 1.5 * k
    ctx.beginPath()
    ctx.arc(cx, cy, Ro, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
    // 7 days
    arc(ctx, cx, cy, Rw, 0, 1, 7 * k, track)
    arc(ctx, cx, cy, Rw, 0, v.we, 7 * k, color, 0.25)
    arc(ctx, cx, cy, Rw, 0, v.wu, 7 * k, color, 0.95, undefined, 8 * k)
    // 5 hours
    arc(ctx, cx, cy, Rs, 0, 1, 20 * k, track)
    arc(ctx, cx, cy, Rs, 0, v.se, 20 * k, color, 0.16)
    const fc = Math.min(100, d.v5.forecast) / 100
    if (p >= 1 && fc > v.su + 0.01) arc(ctx, cx, cy, Rs, v.su, fc, 20 * k, d.v5.word === 'SLOW DOWN' ? '#ff6b6b' : color, 0.5, [3 * k, 5 * k])
    arc(ctx, cx, cy, Rs, 0, v.su, 20 * k, color, 1, undefined, 20 * k)
    // hour ticks
    for (let h = 0; h < 5; h++) {
      const a = -Math.PI / 2 + (h / 5) * Math.PI * 2
      ctx.save()
      ctx.strokeStyle = track
      ctx.lineWidth = 2 * k
      ctx.beginPath()
      ctx.moveTo(cx + Math.cos(a) * (Rs - 22 * k), cy + Math.sin(a) * (Rs - 22 * k))
      ctx.lineTo(cx + Math.cos(a) * (Rs - 15 * k), cy + Math.sin(a) * (Rs - 15 * k))
      ctx.stroke()
      ctx.restore()
    }
    // now hand
    const an = -Math.PI / 2 + v.se * Math.PI * 2
    ctx.save()
    ctx.fillStyle = getComputedStyle(document.body).color
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(an) * (Rs + 14 * k), cy + Math.sin(an) * (Rs + 14 * k))
    ctx.lineTo(cx + Math.cos(an - 0.05) * (Rs + 26 * k), cy + Math.sin(an - 0.05) * (Rs + 26 * k))
    ctx.lineTo(cx + Math.cos(an + 0.05) * (Rs + 26 * k), cy + Math.sin(an + 0.05) * (Rs + 26 * k))
    ctx.closePath()
    ctx.fill()
    ctx.restore()
    // wall marker
    if (p >= 1 && d.v5.wallAt && snap) {
      const w5 = snap.limits?.[d.prov]?.session
      if (w5) {
        const len = w5.windowMinutes * 60_000
        const at = (d.v5.wallAt - (w5.resetsAt - len)) / len
        if (at < 1) {
          const aw = -Math.PI / 2 + at * Math.PI * 2
          ctx.save()
          ctx.strokeStyle = '#ff6b6b'
          ctx.lineWidth = 3 * k
          ctx.beginPath()
          ctx.moveTo(cx + Math.cos(aw) * (Rs - 14 * k), cy + Math.sin(aw) * (Rs - 14 * k))
          ctx.lineTo(cx + Math.cos(aw) * (Rs + 14 * k), cy + Math.sin(aw) * (Rs + 14 * k))
          ctx.stroke()
          ctx.restore()
        }
      }
    }
    // crew in orbit (DOM images placed on the orbit ring)
    const css = rect.width
    for (const c of d.crew.values()) {
      const speed = c.agent.state === 'working' ? 0.00028 : c.agent.state === 'blocked' ? 0 : 0.00006
      if (!reduce) c.ang += dt * speed
      const r = (Ro / W) * css
      const x = css / 2 + Math.cos(c.ang) * r
      const y = css / 2 + Math.sin(c.ang) * r
      c.img.style.left = `${x}px`
      c.img.style.top = `${y}px`
      c.badge.style.left = `${x + css * 0.06}px`
      c.badge.style.top = `${y - css * 0.06}px`
      const rs = css * 0.16
      for (const sb of c.subs.values()) {
        if (!reduce) sb.ang += dt * 0.0016
        sb.img.style.left = `${x + Math.cos(sb.ang) * rs}px`
        sb.img.style.top = `${y + Math.sin(sb.ang) * rs * 0.8}px`
      }
    }
  }

  let last = performance.now()
  function frame(now: number) {
    const dt = Math.min(64, now - last)
    last = now
    for (const d of states) draw(d, now, dt)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)

  refresh.addEventListener('click', async () => {
    refresh.disabled = true
    try {
      apply(await orca.plugin.request('orchina.refresh', undefined, { timeoutMs: 120_000 }))
    } finally {
      refresh.disabled = false
    }
  })
  orca.plugin.on('orchina.snapshot', (s) => apply(s))
  orca.plugin
    .request('orchina.snapshot', undefined, { timeoutMs: 120_000 })
    .then(apply)
    .catch((e) => {
      money.replaceChildren(el('div', 'warn', `Orchina's worker is not answering: ${String(e?.message ?? e)}`))
    })
}

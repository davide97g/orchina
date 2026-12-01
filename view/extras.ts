// Orchina's secondary sections: foldable cards, where and when the money goes, the Riserva
// and the shareable PNG card. Shared by the big tab and the compact panel.
import '../src/protocol'
import { ratio, usd, type ReserveTask, type Snapshot } from '../src/model'

type Mode = 'big' | 'compact'

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (text != null) e.textContent = text
  return e
}

export const asset = (name: string, ext = 'png') => new URL(`../assets/${name}.${ext}`, import.meta.url).href

export const TRASH =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>'
const CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'

export const EXTRA_CSS = `
.tabs { display: inline-flex; gap: 2px; padding: 2px; border-radius: 999px; border: 1px solid var(--orca-border); }
.tabs button { all: unset; cursor: pointer; font-size: 11px; font-weight: 700; padding: 2px 10px; border-radius: 999px; color: var(--orca-muted-foreground); }
.tabs button[aria-pressed="true"] { background: var(--orca-secondary); color: var(--orca-foreground); }
.tabs button:focus-visible { outline: 2px solid var(--orca-ring); }
.ins { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr); gap: 20px; padding: 0 16px 16px; }
.compact .ins { grid-template-columns: minmax(0, 1fr); padding: 0 12px 12px; gap: 14px; }
.ins[hidden] { display: none; }
.sect { display: grid; gap: 8px; align-content: start; min-width: 0; }
.sect .sh { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.sect .sh b { font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: .06em; color: var(--orca-muted-foreground); }
.prj { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 10px; align-items: center; font-size: 12.5px; }
.prj .pn { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.prj .pv { font-variant-numeric: tabular-nums; font-weight: 700; }
.prj .pb { grid-column: 1 / -1; height: 5px; border-radius: 3px; background: color-mix(in srgb, var(--orca-foreground) 8%, transparent); overflow: hidden; }
.prj .pb i { display: block; height: 100%; border-radius: 3px; background: linear-gradient(90deg, #D97757, #f5b941); }
.heat { display: grid; grid-template-columns: 22px repeat(24, minmax(0, 1fr)); gap: 2px; font-size: 9.5px; color: var(--orca-muted-foreground); }
.heat span { aspect-ratio: 1; border-radius: 3px; }
.heat .hl { aspect-ratio: auto; display: flex; align-items: center; }
.heat .hh { aspect-ratio: auto; text-align: center; }
.heatnote { font-size: 11.5px; color: var(--orca-muted-foreground); }
.res-card { display: grid; gap: 10px; }
.rtop { display: grid; gap: 10px; }
.res-card.hot { border-color: #f5b941; box-shadow: 0 0 0 1px #f5b941 inset, 0 0 22px -8px #f5b941; }
.res-hint { font-size: 12px; font-weight: 700; color: #f5b941; }
.rlist { display: grid; gap: 6px; }
.ritem { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; align-items: center; }
.ritem .rt { display: grid; min-width: 0; }
.ritem .rt b { font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ritem .rt span { font-size: 11.5px; color: var(--orca-muted-foreground); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ritem .ra { display: flex; gap: 6px; align-items: center; }
.go-btn { font: inherit; font-size: 11.5px; font-weight: 800; border-radius: 999px; padding: 3px 11px; border: 0; background: #f5b941; color: #241a05; cursor: pointer; }
.go-btn:disabled { opacity: .6; cursor: default; }
.rform { display: grid; gap: 6px; }
.rform textarea, .rform select, .rform input { font: inherit; font-size: 12.5px; color: var(--orca-foreground); background: var(--orca-background); border: 1px solid var(--orca-input, var(--orca-border)); border-radius: 10px; padding: 7px 9px; min-width: 0; }
.rform textarea { resize: vertical; min-height: 52px; }
.rform .row2 { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 6px; }
.rform :focus-visible { outline: 2px solid var(--orca-ring); outline-offset: 1px; }
.share { justify-self: start; }
`

// Last in the cascade: makes the panel read like Orca's own sidebar (its font, sentence-case
// section titles with the chevron on the left, the theme's radius, lighter weights).
export const NATIVE_CSS = `
body { font-family: var(--orca-font-sans), system-ui, -apple-system, sans-serif; font-size: 13px; }
.ob { gap: 12px; }
.ob.big { gap: 14px; }
.card, .compact .card { border-radius: var(--orca-radius, 10px); padding: 12px; }
.ob.big .card { padding: 14px 16px; }
.acc, .compact .acc { padding: 0; }
.tile, .compact .tile { border-radius: calc(var(--orca-radius, 10px) - 2px); }
.btn { border-radius: calc(var(--orca-radius, 10px) - 4px); padding: 4px 10px; font-size: 12px; font-weight: 500; }
.brand b, .compact .brand b { font-size: 14px; font-weight: 600; letter-spacing: 0; }
.ob.big .brand b { font-size: 16px; }
.brand span { font-size: 12px; }
h3, .acctitle, .compact .acctitle, .tl, .sect .sh b { text-transform: none; letter-spacing: 0; font-size: 12.5px; font-weight: 600; color: var(--orca-muted-foreground); }
.acchead, .compact .acchead { grid-template-columns: auto minmax(0, 1fr) auto; gap: 6px; padding: 10px 12px; }
.ob.big .acchead { padding: 12px 16px; }
.chev { width: 14px; height: 14px; transform: rotate(-90deg); }
.acc.open .chev { transform: rotate(0deg); }
.accval b, .compact .accval b { font-size: 15px; font-weight: 700; letter-spacing: 0; }
.accx, .compact .accx { font-size: 12.5px; font-weight: 600; }
.accsub { font-size: 13px; font-weight: 600; color: var(--orca-foreground) !important; }
.acc .money, .compact .acc .money, .ins, .compact .ins { padding: 0 12px 12px; }
.prov { font-weight: 600; font-size: 13px; }
.pct, .compact .pct { font-weight: 600; letter-spacing: -0.02em; }
.word, .compact .word { font-size: 11px; font-weight: 600; letter-spacing: .04em; padding: 1px 8px; border-radius: 999px; background: color-mix(in srgb, currentColor 14%, transparent); }
.tv { font-weight: 700; }
.compact .tv { font-size: 24px; }
.tx { font-weight: 600; font-size: 15px; }
.compact .tx { font-size: 13px; }
.st, .pill, .bin, .trash, .mini, .go-btn { font-weight: 600; }
.fhead h3 { font-size: 12.5px; }
.warn { border-radius: calc(var(--orca-radius, 10px) - 2px); }
`

export interface Accordion {
  card: HTMLDivElement
  head: HTMLButtonElement
  body: HTMLDivElement
  setHead(title: string, value: Node[]): void
}

export function accordion(id: string, mode: Mode, bodyClass: string, defaultOpen: boolean): Accordion {
  const card = el('div', 'card acc')
  const head = el('button', 'acchead')
  head.type = 'button'
  const body = el('div', bodyClass)
  card.append(head, body)
  const key = `orchina.${id}.open.${mode}`
  let open = defaultOpen
  try {
    const v = localStorage.getItem(key)
    if (v != null) open = v === '1'
  } catch {}
  const set = (o: boolean) => {
    open = o
    body.hidden = !o
    card.classList.toggle('open', o)
    head.setAttribute('aria-expanded', String(o))
    try {
      localStorage.setItem(key, o ? '1' : '0')
    } catch {}
  }
  head.addEventListener('click', () => set(!open))
  set(open)
  return {
    card,
    head,
    body,
    setHead(title, value) {
      const chev = el('span', 'chev')
      chev.innerHTML = CHEV
      const v = el('span', 'accval')
      v.append(...value)
      head.replaceChildren(chev, el('span', 'acctitle', title), v)
    }
  }
}

// ---- where and when -------------------------------------------------------------------

const DAYS = ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom']

export function renderInsights(acc: Accordion, s: Snapshot, range: { v: 7 | 30 }, rerender: () => void) {
  const ins = s.insights
  const list = ins ? (range.v === 7 ? ins.projects7 : ins.projects30) : []
  const top = list[0]
  acc.setHead('Dove e quando', top ? [el('b', 'accsub', top.name), el('span', 'accx', usd(top.usd))] : [el('span', 'muted', '…')])
  acc.body.replaceChildren()
  if (!ins) {
    acc.body.append(el('div', 'muted', 'Leggo le trascrizioni…'))
    return
  }
  // projects
  const p = el('div', 'sect')
  const sh = el('div', 'sh')
  const tabs = el('div', 'tabs')
  for (const v of [7, 30] as const) {
    const b = el('button', '', `${v} giorni`)
    b.type = 'button'
    b.setAttribute('aria-pressed', String(range.v === v))
    b.addEventListener('click', () => {
      range.v = v
      rerender()
    })
    tabs.append(b)
  }
  sh.append(el('b', '', 'Progetti'), tabs)
  p.append(sh)
  const max = Math.max(0.01, ...list.map((x) => x.usd))
  const prj = el('div', 'prj')
  for (const x of list.slice(0, 7)) {
    const bar = el('span', 'pb')
    const i = el('i')
    i.style.width = `${(x.usd / max) * 100}%`
    bar.append(i)
    prj.append(el('span', 'pn', x.name), el('span', 'pv', usd(x.usd)), bar)
  }
  if (!list.length) prj.append(el('span', 'muted', 'Niente in questo periodo.'))
  p.append(prj)
  // heatmap
  const h = el('div', 'sect')
  const hh = el('div', 'sh')
  hh.append(el('b', '', 'Quando consumi · 30 giorni'))
  h.append(hh)
  const grid = el('div', 'heat')
  const hmax = Math.max(0.01, ...ins.heat.flat())
  grid.append(el('span', 'hl', ''))
  for (let hr = 0; hr < 24; hr++) grid.append(el('span', 'hh', hr % 6 === 0 ? String(hr) : ''))
  let best = { d: 0, h: 0, v: -1 }
  ins.heat.forEach((row, d) => {
    grid.append(el('span', 'hl', DAYS[d]))
    row.forEach((v, hr) => {
      const c = el('span')
      const t = v / hmax
      c.style.background = v > 0 ? `color-mix(in srgb, #D97757 ${Math.round(12 + t * 88)}%, transparent)` : 'color-mix(in srgb, var(--orca-foreground) 5%, transparent)'
      c.title = `${DAYS[d]} ${hr}:00 · ${usd(v)}`
      if (v > best.v) best = { d, h: hr, v }
      grid.append(c)
    })
  })
  h.append(grid)
  // the quiet hours before the first busy hour are where an early window start pays off
  const byHour = new Array(24).fill(0)
  ins.heat.forEach((row) => row.forEach((v, hr) => (byHour[hr] += v)))
  const total = byHour.reduce((a, b) => a + b, 0)
  const startHr = byHour.findIndex((v, i) => i >= 5 && v > total * 0.02)
  h.append(el('div', 'heatnote', `Picco: ${DAYS[best.d]} alle ${best.h}:00.${startHr > 0 ? ` Di solito inizi verso le ${startHr}:00: una finestra aperta alle ${Math.max(0, startHr - 2)}:00 si resetta a metà giornata.` : ''}`))
  acc.body.append(p, h)
}

// ---- Riserva ---------------------------------------------------------------------------

export function renderReserve(card: HTMLElement, s: Snapshot, mode: Mode, projects: { id: string; name: string }[] | null, loadProjects: () => void) {
  // The form is built once and kept, so a refresh never wipes what is being typed.
  let top = card.querySelector<HTMLElement>(':scope > .rtop')
  if (!top) {
    top = el('div', 'rtop')
    card.prepend(top)
  }
  const existing = card.querySelector<HTMLFormElement>(':scope > form')
  const projSel = existing?.querySelector<HTMLSelectElement>('select[aria-label="Progetto"]')
  if (projSel && projects && projSel.value === '') {
    projSel.replaceChildren(...projects.map((p) => new Option(p.name, p.id)))
  }
  const holder = card
  card = top
  card.replaceChildren()
  // Worth launching now: a window with room left that resets within the hour.
  const hot = (['claude', 'codex'] as const).filter((p) => {
    const w = s.limits?.[p]?.session
    return w && w.resetsAt - s.now < 60 * 60_000 && w.resetsAt > s.now && w.usedPercent < 70
  })
  holder.classList.toggle('hot', !!(hot.length && s.reserve.length))
  const sh = el('div', 'fhead')
  sh.append(el('h3', '', `Riserva · ${s.reserve.length}`))
  card.append(sh)
  if (hot.length) {
    const names = hot.map((p) => (p === 'claude' ? 'Claude' : 'Codex')).join(' e ')
    card.append(el('div', 'res-hint', `${names}: la finestra si resetta entro un'ora con margine. Lancia qualcosa.`))
  } else {
    card.append(el('div', 'muted', 'Lavori da far partire quando una finestra sta per resettarsi con token avanzati.'))
  }
  const list = el('div', 'rlist')
  for (const t of s.reserve) {
    const it = el('div', 'ritem')
    const tt = el('div', 'rt')
    tt.append(el('b', '', t.title), el('span', '', `${t.projectName} · ${t.agent === 'claude' ? 'Claude' : 'Codex'}`))
    tt.title = t.prompt
    const ra = el('div', 'ra')
    const go = el('button', 'go-btn', 'Lancia')
    go.type = 'button'
    go.title = 'Crea un worktree nuovo e avvia l’agent con questo prompt'
    go.addEventListener('click', async () => {
      go.disabled = true
      go.textContent = 'Lancio…'
      const r = await orca.plugin.request('orchina.reserve.launch', { id: t.id }, { timeoutMs: 60_000 }).catch(() => ({ ok: false, reason: 'Errore' }))
      go.textContent = r.ok ? 'Partito' : (r.reason ?? 'Errore')
    })
    const del = el('button', 'trash')
    del.type = 'button'
    del.innerHTML = TRASH
    del.setAttribute('aria-label', `Togli ${t.title}`)
    del.addEventListener('click', () => void orca.plugin.request('orchina.reserve.remove', { id: t.id }))
    ra.append(go, del)
    it.append(tt, ra)
    list.append(it)
  }
  card.append(list)
  if (existing) return
  // add form
  const form = el('form', 'rform')
  const prompt = el('textarea')
  prompt.id = `res-prompt-${mode}`
  prompt.placeholder = 'Cosa deve fare? Es. "Aggiungi i test mancanti a packages/platforms"'
  prompt.rows = 2
  const row = el('div', 'row2')
  const proj = el('select')
  proj.id = `res-project-${mode}`
  proj.setAttribute('aria-label', 'Progetto')
  if (!projects) {
    proj.append(new Option('Carico i progetti…', ''))
    loadProjects()
  } else for (const p of projects) proj.append(new Option(p.name, p.id))
  const agent = el('select')
  agent.id = `res-agent-${mode}`
  agent.setAttribute('aria-label', 'Agent')
  agent.append(new Option('Claude', 'claude'), new Option('Codex', 'codex'))
  const add = el('button', 'btn', 'Aggiungi')
  add.type = 'submit'
  row.append(proj, agent, add)
  form.append(prompt, row)
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault()
    if (!prompt.value.trim() || !proj.value) return
    add.disabled = true
    await orca.plugin.request('orchina.reserve.add', { title: '', prompt: prompt.value, projectId: proj.value, agent: agent.value as 'claude' | 'codex' }).catch(() => null)
    prompt.value = ''
    add.disabled = false
  })
  holder.append(form)
}

// ---- shareable card ----------------------------------------------------------------------

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const i = new Image()
    i.onload = () => resolve(i)
    i.onerror = reject
    i.src = src
  })
}

/** Draws the share card: a collectible "orca card" (1080x1350). The subscription price never
 *  appears, only the multiplier and the API-priced dollars. */
export async function drawCard(s: Snapshot): Promise<HTMLCanvasElement> {
  const W = 1080
  const H = 1350
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = H
  const g = cv.getContext('2d')!
  // Trading cards set names and moves in Gill Sans, numbers in a geometric bold.
  const F = (w: number, px: number, italic = false) => `${italic ? 'italic ' : ''}${w >= 700 ? 700 : w >= 600 ? 600 : 400} ${px}px "Gill Sans", "Gill Sans MT", "Gill Sans Nova", Cabin, system-ui, sans-serif`
  const NUM = (px: number) => `700 ${px}px Futura, "Futura PT", "Century Gothic", "Gill Sans", system-ui, sans-serif`
  const c = s.cost
  const month = c.last30.claude + c.last30.codex
  const plan = s.plans.claudeUsd + s.plans.codexUsd
  const mult = plan ? month / plan : 0
  const pace = ((c.last7.claude + c.last7.codex) / 7) * 30
  const x = (v: number) => (v >= 10 ? String(Math.round(v)) : v.toFixed(1).replace('.', ','))
  const [art, foil, orcaLogo, ...logos] = await Promise.all([
    loadImg(asset('tcg-art', 'jpg')).catch(() => loadImg(asset('card-art', 'jpg'))),
    loadImg(asset('holo-foil', 'jpg')).catch(() => null),
    loadImg(asset('brand/orca')).catch(() => null),
    ...(['claude', 'codex', 'gemini'] as const).map((k) => loadImg(asset(`brand/${k}`, 'svg')).catch(() => null))
  ])
  const LOGO: Record<string, HTMLImageElement | null> = { claude: logos[0], codex: logos[1], gemini: logos[2] }
  const cover = (img: HTMLImageElement, x0: number, y0: number, w: number, h: number) => {
    const k = Math.max(w / img.width, h / img.height)
    const sw = w / k
    const sh = h / k
    g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x0, y0, w, h)
  }
  const rr = (x0: number, y0: number, w: number, h: number, r: number) => {
    g.beginPath()
    g.roundRect(x0, y0, w, h, r)
  }

  // the table: deep ocean with a few sparkles
  const bg = g.createRadialGradient(W / 2, H * 0.35, 80, W / 2, H / 2, H * 0.8)
  bg.addColorStop(0, '#1c3c6e')
  bg.addColorStop(1, '#060a14')
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)
  let seed = 7
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280)
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(255,255,255,${0.15 + rnd() * 0.5})`
    g.beginPath()
    g.arc(rnd() * W, rnd() * H, 1 + rnd() * 2.2, 0, Math.PI * 2)
    g.fill()
  }

  // the card (63x88 proportions)
  const CW = 900
  const CH = 1257
  const X = (W - CW) / 2
  const Y = (H - CH) / 2
  g.save()
  g.shadowColor = 'rgba(0,0,0,.55)'
  g.shadowBlur = 50
  g.shadowOffsetY = 18
  g.fillStyle = '#f2cf3a'
  rr(X, Y, CW, CH, 34)
  g.fill()
  g.restore()
  // yellow border with a faint holo sheen
  if (foil) {
    g.save()
    rr(X, Y, CW, CH, 34)
    g.clip()
    g.globalAlpha = 0.28
    g.globalCompositeOperation = 'overlay'
    cover(foil, X, Y, CW, CH)
    g.restore()
  }
  // body: water type
  const B = 26
  const BX = X + B
  const BY = Y + B
  const BW = CW - B * 2
  const BH = CH - B * 2
  const body = g.createLinearGradient(BX, BY, BX + BW, BY + BH)
  body.addColorStop(0, '#bfe6f6')
  body.addColorStop(0.5, '#8fcfee')
  body.addColorStop(1, '#5aa9db')
  g.fillStyle = body
  rr(BX, BY, BW, BH, 18)
  g.fill()
  // diagonal texture
  g.save()
  rr(BX, BY, BW, BH, 18)
  g.clip()
  g.strokeStyle = 'rgba(255,255,255,.18)'
  g.lineWidth = 2
  for (let i = -BH; i < BW; i += 22) {
    g.beginPath()
    g.moveTo(BX + i, BY)
    g.lineTo(BX + i + BH * 0.6, BY + BH)
    g.stroke()
  }
  g.restore()

  const P = 30 // inner padding
  const L = BX + P
  const R = BX + BW - P
  const ink = '#1d1d22'

  // header: stage, name, HP, type
  g.fillStyle = 'rgba(255,255,255,.75)'
  rr(L, BY + 18, 92, 26, 13)
  g.fill()
  g.fillStyle = ink
  g.font = F(700, 17)
  g.textAlign = 'center'
  g.fillText('BASE', L + 46, BY + 37)
  g.textAlign = 'left'
  g.font = F(700, 60)
  g.fillText('Orchina', L, BY + 104)
  // top right: Orca's own app icon, where a card shows its type
  const tx = R - 30
  const ty = BY + 82
  if (orcaLogo) {
    g.save()
    g.shadowColor = 'rgba(0,0,0,.35)'
    g.shadowBlur = 8
    g.drawImage(orcaLogo, tx - 32, ty - 32, 64, 64)
    g.restore()
  }
  const hp = mult ? String(Math.round(mult * 10)) : String(Math.round(month))
  g.textAlign = 'right'
  g.fillStyle = '#c0392b'
  g.font = NUM(54)
  g.fillText(hp, tx - 44, BY + 102)
  const hpw = g.measureText(hp).width
  g.font = F(700, 22)
  g.fillText('PS', tx - 52 - hpw, BY + 100)

  // art window with a silver bevel
  const AY = BY + 128
  const AW = R - L
  const AH = 560
  const bevel = g.createLinearGradient(L, AY, R, AY + AH)
  bevel.addColorStop(0, '#f4f4f4')
  bevel.addColorStop(0.5, '#9ea3ab')
  bevel.addColorStop(1, '#e8e8e8')
  g.fillStyle = bevel
  rr(L - 8, AY - 8, AW + 16, AH + 16, 10)
  g.fill()
  g.save()
  rr(L, AY, AW, AH, 4)
  g.clip()
  cover(art, L, AY, AW, AH)
  if (foil) {
    g.globalAlpha = 0.16
    g.globalCompositeOperation = 'screen'
    cover(foil, L, AY, AW, AH)
  }
  g.restore()

  // info strip under the art
  const IY = AY + AH + 16
  const strip = g.createLinearGradient(L, 0, R, 0)
  strip.addColorStop(0, '#d9a93a')
  strip.addColorStop(0.5, '#f7e08a')
  strip.addColorStop(1, '#d9a93a')
  g.fillStyle = strip
  rr(L + 40, IY, AW - 80, 32, 6)
  g.fill()
  g.fillStyle = ink
  g.textAlign = 'center'
  g.font = F(600, 19, true)
  const tok = c.last30Tokens >= 1e9 ? `${(c.last30Tokens / 1e9).toFixed(1).replace('.', ',')} MLD` : `${Math.round(c.last30Tokens / 1e6)} MLN`
  g.fillText(`Orca dei token.  Durata: 30 giorni.  Peso: ${tok} di token.`, (L + R) / 2, IY + 23)

  // energy symbols: each provider's official mark on its colour
  const ENERGY: Record<string, [string, string]> = { claude: ['#fbf3ea', '#e9d5c2'], codex: ['#ffffff', '#d9dde3'], gemini: ['#f3effa', '#d9cdee'] }
  const energy = (cx: number, cy: number, kind: string) => {
    const [a, b] = ENERGY[kind] ?? ['#f4f4f4', '#bbbbbb']
    const gr = g.createRadialGradient(cx - 5, cy - 6, 2, cx, cy, 18)
    gr.addColorStop(0, a)
    gr.addColorStop(1, b)
    g.fillStyle = gr
    g.beginPath()
    g.arc(cx, cy, 17, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = 'rgba(0,0,0,.35)'
    g.lineWidth = 1.5
    g.stroke()
    const img = LOGO[kind]
    if (img) g.drawImage(img, cx - 11, cy - 11, 22, 22)
  }

  // attacks
  let y = IY + 84
  const attack = (cost: string[], name: string, dmg: string, text: string) => {
    cost.forEach((k, i) => energy(L + 18 + i * 38, y - 12, k))
    g.textAlign = 'left'
    g.fillStyle = ink
    g.font = F(700, 38)
    g.fillText(name, L + 18 + cost.length * 38 + 14, y)
    g.textAlign = 'right'
    g.font = NUM(42)
    g.fillText(dmg, R, y)
    g.textAlign = 'left'
    g.font = F(400, 21)
    g.fillStyle = '#26323d'
    g.fillText(text, L + 18, y + 34)
    y += 104
  }
  // Energy cost follows each provider's share of the 30 days: 1 to 4 symbols.
  const spent = [
    { k: 'claude', usd: c.last30.claude, plan: s.plans.claudeUsd, name: 'Abbuffata', label: 'Claude' },
    { k: 'codex', usd: c.last30.codex, plan: s.plans.codexUsd, name: 'Morso di Codex', label: 'Codex' }
  ]
    .filter((p) => p.usd > 0.005)
    .sort((a, b) => b.usd - a.usd)
    .slice(0, 2)
  for (const p of spent) {
    const n = Math.min(4, Math.max(1, Math.round((p.usd / Math.max(0.01, month)) * 4)))
    attack(
      new Array(n).fill(p.k),
      p.name,
      usd(p.usd),
      p.plan ? `${p.label}: ×${x(p.usd / p.plan)} il suo abbonamento in 30 giorni.` : `${p.label} a prezzi API in 30 giorni.`
    )
  }

  // weakness / resistance / retreat
  g.strokeStyle = 'rgba(0,0,0,.25)'
  g.lineWidth = 2
  g.beginPath()
  g.moveTo(L, y - 26)
  g.lineTo(R, y - 26)
  g.stroke()
  const col3 = AW / 3
  const tri = (i: number, label: string, value: string) => {
    const cx = L + col3 * i + col3 / 2
    g.textAlign = 'center'
    g.fillStyle = '#26323d'
    g.font = F(600, 16)
    g.fillText(label, cx, y)
    g.fillStyle = ink
    g.font = F(700, 23)
    g.fillText(value, cx, y + 30)
  }
  tri(0, 'debolezza', 'limite 5 ore ×2')
  tri(1, 'resistenza', 'cache −90%')
  tri(2, 'costo di ritirata', '★ ★')

  // flavor text
  const FY = y + 56
  g.fillStyle = 'rgba(255,255,255,.55)'
  rr(L, FY, AW, 92, 8)
  g.fill()
  g.strokeStyle = '#d9a93a'
  g.lineWidth = 3
  g.stroke()
  g.fillStyle = ink
  g.textAlign = 'left'
  g.font = F(500, 21, true)
  const flavor = plan
    ? [`Vale ×${x(mult)} l’abbonamento: ${usd(month)} di API in 30 giorni.`, `Se continua così arriverà a ×${x(pace / plan)}. Ama le finestre da 5 ore piene.`]
    : [`${usd(month)} di API in 30 giorni.`, 'Ama le finestre da 5 ore piene e non spreca un token.']
  g.fillText(flavor[0], L + 18, FY + 38)
  g.fillText(flavor[1], L + 18, FY + 70)

  // footer
  g.font = F(600, 16)
  g.fillStyle = '#1e3a55'
  g.textAlign = 'left'
  g.fillText('Illus. Codex image gen', L, BY + BH - 18)
  g.textAlign = 'right'
  const serial = String(Math.min(999, Math.round(mult || 0))).padStart(3, '0')
  g.fillText(`Orchina · plugin per Orca  ${serial}/100 ★  ${new Date(s.now).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })}`, R, BY + BH - 18)
  return cv
}

export async function shareCard(s: Snapshot): Promise<string> {
  const cv = await drawCard(s)
  const blob: Blob = await new Promise((res) => cv.toBlob((b) => res(b!), 'image/png'))
  const data = await blob.arrayBuffer()
  if (!orca.files) return 'Salvataggio non disponibile qui'
  const out = await orca.files.saveAs({ suggestedName: `orchina-tokenmaxxing-${new Date(s.now).toISOString().slice(0, 10)}.png`, mimeType: 'image/png', data })
  return out.status === 'saved' ? 'Salvata' : 'Annullato'
}

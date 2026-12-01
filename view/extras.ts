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
      head.replaceChildren(el('span', 'acctitle', title), v, chev)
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

export async function shareCard(s: Snapshot): Promise<string> {
  const W = 1080
  const H = 1350
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = H
  const g = cv.getContext('2d')!
  const bg = g.createRadialGradient(W * 0.5, 0, 50, W * 0.5, H * 0.4, H)
  bg.addColorStop(0, '#2a1d18')
  bg.addColorStop(0.55, '#121318')
  bg.addColorStop(1, '#0b0c10')
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)
  const font = (w: number, px: number) => `${w} ${px}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`
  const c = s.cost
  const month = c.last30.claude + c.last30.codex
  const plan = s.plans.claudeUsd + s.plans.codexUsd
  const r = ratio(month, plan)
  const [claude, codex, ...pod] = await Promise.all([
    loadImg(asset('claude-hungry')),
    loadImg(asset('codex-content')),
    ...[0, 1, 2, 3, 4, 5].map((i) => loadImg(asset(`pod-${i}`)))
  ])
  g.textAlign = 'left'
  g.fillStyle = '#f5b941'
  g.font = font(800, 34)
  g.fillText('TOKENMAXXING', 80, 120)
  g.fillStyle = '#eceef5'
  g.font = font(800, 54)
  g.fillText('Il mio abbonamento vale', 80, 200)
  const grad = g.createLinearGradient(80, 0, 900, 0)
  grad.addColorStop(0, '#D97757')
  grad.addColorStop(1, '#f5b941')
  g.fillStyle = grad
  g.font = font(900, 300)
  g.fillText(r ?? usd(month), 64, 480)
  g.fillStyle = '#eceef5'
  g.font = font(700, 46)
  g.fillText(`${usd(month)} di API in 30 giorni`, 80, 570)
  g.fillStyle = '#8a90a2'
  g.font = font(500, 34)
  g.fillText(plan ? `con ${usd(plan)} al mese di abbonamento` : 'a prezzi di listino', 80, 625)
  g.fillText(`Claude ${usd(c.last30.claude)} · Codex ${usd(c.last30.codex)}`, 80, 675)
  g.drawImage(claude, 120, 760, 400, 400)
  g.drawImage(codex, 560, 800, 360, 360)
  const spots = [[60, 1150], [250, 1190], [450, 1170], [650, 1200], [840, 1160], [930, 700]]
  pod.forEach((img, i) => g.drawImage(img, spots[i][0], spots[i][1], 130, 130))
  g.fillStyle = '#8a90a2'
  g.font = font(600, 28)
  g.textAlign = 'right'
  g.fillText(`Orchina · plugin per Orca · ${new Date(s.now).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}`, W - 70, H - 50)
  const blob: Blob = await new Promise((res) => cv.toBlob((b) => res(b!), 'image/png'))
  const data = await blob.arrayBuffer()
  const save = (orca as unknown as { files?: { saveAs(o: { suggestedName: string; mimeType: string; data: ArrayBuffer }): Promise<{ status: string }> } }).files
  if (!save) return 'Salvataggio non disponibile qui'
  const out = await save.saveAs({ suggestedName: `orchina-tokenmaxxing-${new Date(s.now).toISOString().slice(0, 10)}.png`, mimeType: 'image/png', data })
  return out.status === 'saved' ? 'Salvata' : 'Annullato'
}

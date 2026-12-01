import { heatmap, newState, projectRanking, scan } from '../src/cost'
const st = newState()
await scan(st, { sinceMs: Date.now() - 35 * 86400000 })
console.log('sessions', st.sessions.size)
const recent = [...st.sessions].sort((a, b) => b[1].last - a[1].last).slice(0, 6)
for (const [id, v] of recent) console.log(id.slice(0, 8), v.provider, v.project, '$' + v.usd.toFixed(2), 'ctx', v.ctx, '/', v.ctxWindow, v.model)
console.log('top7', projectRanking(st, 7).slice(0, 6).map((p) => `${p.name} $${p.usd.toFixed(0)}`).join(' | '))
const h = heatmap(st, 30)
console.log('heat max', Math.max(...h.flat()).toFixed(0), 'mon', h[0].map((v) => Math.round(v)).join(' '))

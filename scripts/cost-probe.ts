import { newState, scan, sumBetween, daily } from '../src/cost'
const st = newState()
const t0 = Date.now()
const since = Date.now() - 31 * 86400000
const r = await scan(st, { sinceMs: since })
console.log('scan', r.files, 'files', (r.bytes / 1e9).toFixed(2), 'GB in', ((Date.now() - t0) / 1000).toFixed(1), 's')
const t1 = Date.now(); const r2 = await scan(st, { sinceMs: since }); console.log('rescan', r2.files, 'files in', Date.now() - t1, 'ms')
const fmt = (b: any) => `claude $${b.claude.toFixed(2)} (${(b.claudeTokens/1e6).toFixed(1)}M tok)  codex $${b.codex.toFixed(2)} (${(b.codexTokens/1e6).toFixed(1)}M tok)`
console.log('30d ', fmt(sumBetween(st, Date.now() - 30 * 86400000)))
console.log('7d  ', fmt(sumBetween(st, Date.now() - 7 * 86400000)))
console.log('5h  ', fmt(sumBetween(st, Date.now() - 5 * 3600000)))
console.log('unknown models', [...st.unknownModels])
for (const d of daily(st, 10)) console.log(d.day, d.claude.toFixed(2), d.codex.toFixed(2))

// The 5 h and 7 day windows Orca already tracks, read from `orca account list --json`
// (the same source QuotaMax uses). Only numbers and times leave this file: no emails, no tokens.
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'

export interface Window {
  usedPercent: number
  windowMinutes: number
  resetsAt: number // ms
}

export interface ProviderLimits {
  session: Window | null
  weekly: Window | null
  plan: string | null
  status: string
  error: string | null
  resetCredits?: { available: number; nextExpiresAt: number | null }
  monthly?: Window | null // Cursor bills by month
  buckets?: { name: string; usedPercent: number }[] | null
}

export interface Limits {
  claude: ProviderLimits | null
  codex: ProviderLimits | null
  cursor: ProviderLimits | null
  readAt: number
}

const CANDIDATES = ['/Applications/Orca.app/Contents/Resources/bin/orca', '/usr/local/bin/orca', '/opt/homebrew/bin/orca']

function orcaBin(): string {
  for (const c of CANDIDATES) if (existsSync(c)) return c
  return 'orca'
}

function run(): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(orcaBin(), ['account', 'list', '--json'], { timeout: 20_000, maxBuffer: 8 << 20 }, (err, stdout) =>
      err ? reject(err) : resolve(stdout)
    )
  })
}

function win(v: any): Window | null {
  if (!v || typeof v.usedPercent !== 'number') return null
  return {
    usedPercent: Math.max(0, Math.min(100, v.usedPercent)),
    windowMinutes: typeof v.windowMinutes === 'number' ? v.windowMinutes : 0,
    resetsAt: typeof v.resetsAt === 'number' ? v.resetsAt : 0
  }
}

export function parse(raw: string, now = Date.now()): Limits {
  const d = JSON.parse(raw)
  const rl = d?.result?.rateLimits ?? {}
  const one = (v: any): ProviderLimits | null => {
    if (!v) return null
    const out: ProviderLimits = {
      session: win(v.session),
      weekly: win(v.weekly),
      monthly: win(v.monthly),
      buckets: Array.isArray(v.buckets) ? v.buckets.filter((b: any) => typeof b?.usedPercent === 'number').map((b: any) => ({ name: String(b.name ?? ''), usedPercent: b.usedPercent })) : null,
      plan: typeof v.planType === 'string' ? v.planType : null,
      status: String(v.status ?? 'unknown'),
      error: typeof v.error === 'string' ? v.error : null
    }
    const rc = v.rateLimitResetCredits
    if (rc && typeof rc.availableCount === 'number') {
      out.resetCredits = { available: rc.availableCount, nextExpiresAt: typeof rc.nextExpiresAt === 'number' ? rc.nextExpiresAt : null }
    }
    return out
  }
  const cursor = one(rl.cursor)
  return { claude: one(rl.claude), codex: one(rl.codex), cursor: cursor && cursor.status === 'ok' && cursor.monthly ? cursor : null, readAt: now }
}

export async function readLimits(): Promise<Limits> {
  return parse(await run())
}

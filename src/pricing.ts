// API list prices in USD per million tokens, standard tier, short context.
// Claude: Anthropic first-party rates (2026-11). OpenAI: developers.openai.com/api/docs/pricing (2026-12-01).
// Cache writes: Claude 5 min = 1.25x input, 1 h = 2x input. OpenAI: the 30 min write rate.

export type Provider = 'claude' | 'codex'

export interface Price {
  input: number
  output: number
  cacheRead: number
  cacheWrite5m: number
  cacheWrite1h: number
}

function claude(input: number, output: number, cacheRead = input * 0.1): Price {
  return { input, output, cacheRead, cacheWrite5m: input * 1.25, cacheWrite1h: input * 2 }
}

function openai(input: number, cached: number, write30m: number, output: number): Price {
  return { input, output, cacheRead: cached, cacheWrite5m: write30m, cacheWrite1h: write30m }
}

// Longest prefix wins, so 'claude-opus-5-5' beats 'claude-opus-5'.
const TABLE: [string, Price][] = [
  ['claude-fable-5-2', claude(8, 40, 0.2)],
  ['claude-mythos-5-2', claude(8, 40, 0.2)],
  ['claude-fable-5-1', claude(10, 50)],
  ['claude-mythos-5-1', claude(10, 50)],
  ['claude-fable-5', claude(10, 50)],
  ['claude-opus-5-5', claude(4, 20, 0.2)],
  ['claude-opus-5', claude(5, 25)],
  ['claude-opus-4-8', claude(5, 25)],
  ['claude-opus-4-7', claude(5, 25)],
  ['claude-opus-4-6', claude(5, 25)],
  ['claude-opus-4-5', claude(5, 25)],
  ['claude-sonnet-5-5', claude(2, 10, 0.1)],
  ['claude-sonnet-5', claude(2, 10)],
  ['claude-sonnet-4', claude(3, 15)],
  ['claude-haiku-5-5', claude(0.1, 0.5)],
  ['claude-haiku-4-5', claude(1, 5)],
  ['gpt-6.2-astra', openai(8, 0.4, 10, 40)],
  ['gpt-6.2-sol', openai(2, 0.1, 2.5, 10)],
  ['gpt-6.1-sol', openai(2, 0.1, 2.5, 10)],
  ['gpt-6.1-terra', openai(1, 0.05, 1.25, 5)],
  ['gpt-6-astra', openai(10, 1, 12.5, 50)],
  ['gpt-6-sol', openai(2, 0.2, 2.5, 10)],
  ['gpt-6-luna', openai(0.1, 0.01, 0.125, 0.5)]
]
TABLE.sort((a, b) => b[0].length - a[0].length)

// Claude Code aliases and Codex's own helper models.
const ALIASES: Record<string, string> = {
  opus: 'claude-opus-5-5',
  sonnet: 'claude-sonnet-5-5',
  haiku: 'claude-haiku-5-5',
  fable: 'claude-fable-5-2',
  'codex-auto-review': 'gpt-6.2-sol'
}

const FALLBACK: Record<Provider, string> = { claude: 'claude-opus-5-5', codex: 'gpt-6.2-sol' }

export function priceFor(model: string | null | undefined, provider: Provider): { price: Price; known: boolean } {
  const id = ALIASES[model ?? ''] ?? model ?? ''
  for (const [prefix, price] of TABLE) {
    if (id.startsWith(prefix)) return { price, known: true }
  }
  const fb = TABLE.find(([p]) => p === FALLBACK[provider])!
  return { price: fb[1], known: false }
}

export interface Usage {
  input: number // uncached input
  output: number
  cacheRead: number
  cacheWrite5m: number
  cacheWrite1h: number
}

export function costOf(u: Usage, p: Price, fast = false): number {
  const m = fast ? 2 : 1 // fast mode bills 2x standard on Opus 5.5
  return (
    (m * (u.input * p.input + u.output * p.output + u.cacheRead * p.cacheRead) +
      u.cacheWrite5m * p.cacheWrite5m * m +
      u.cacheWrite1h * p.cacheWrite1h * m) /
    1e6
  )
}

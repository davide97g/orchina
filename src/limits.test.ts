import { assert, test } from 'orca/testing'
import { parse } from './limits'

const sample = JSON.stringify({
  ok: true,
  result: {
    claude: { accounts: [] },
    rateLimits: {
      claude: {
        session: { usedPercent: 52, windowMinutes: 300, resetsAt: 1 },
        weekly: { usedPercent: 9, windowMinutes: 10080, resetsAt: 2 },
        planType: 'team',
        status: 'ok',
        error: null
      },
      codex: {
        session: { usedPercent: 11, windowMinutes: 300, resetsAt: 3 },
        weekly: { usedPercent: 18, windowMinutes: 10080, resetsAt: 4 },
        rateLimitResetCredits: { availableCount: 4, nextExpiresAt: 5 },
        status: 'ok'
      },
      cursor: {
        session: null,
        weekly: null,
        monthly: { usedPercent: 20.9, windowMinutes: 43200, resetsAt: 6 },
        buckets: [{ name: 'Cursor Models', usedPercent: 5.8 }],
        status: 'ok'
      }
    }
  }
})

test('reads the windows, Codex reset credits and Cursor buckets', () => {
  const l = parse(sample, 0)
  assert.equal(l.claude?.session?.usedPercent, 52)
  assert.equal(l.codex?.resetCredits?.available, 4)
  assert.equal(l.cursor?.monthly?.usedPercent, 20.9)
  assert.deepEqual(l.cursor?.buckets, [{ name: 'Cursor Models', usedPercent: 5.8 }])
})

test('the snapshot stays plain JSON (no undefined values)', () => {
  const l = parse(sample, 0)
  assert.deepEqual(JSON.parse(JSON.stringify(l)), l)
})

test('Cursor without a monthly window is left out', () => {
  const l = parse(JSON.stringify({ result: { rateLimits: { cursor: { status: 'unavailable', monthly: null } } } }), 0)
  assert.equal(l.cursor, null)
})

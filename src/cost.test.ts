// The transcript scan on a small fake home: Claude Code and Codex files written to a temp dir.
import { mkdir, mkdtemp, writeFile, appendFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { assert, test } from 'orca/testing'
import { liveSubagents, newState, projectRanking, restore, scan, serialize, sumBetween } from './cost'

const SID = '11111111-2222-3333-4444-555555555555'

async function fixture() {
  const root = await mkdtemp(path.join(os.tmpdir(), 'orchina-test-'))
  const claude = path.join(root, 'claude')
  const codex = path.join(root, 'codex')
  const now = new Date()
  const ts = now.toISOString()
  const proj = path.join(claude, '-Users-me-shop')
  await mkdir(path.join(proj, SID, 'subagents'), { recursive: true })
  const turn = (id: string) =>
    JSON.stringify({
      type: 'assistant',
      sessionId: SID,
      cwd: '/Users/me/shop',
      timestamp: ts,
      requestId: 'r-' + id,
      message: { id, model: 'claude-opus-5-5', usage: { input_tokens: 1_000_000, output_tokens: 0, cache_read_input_tokens: 0, cache_creation: { ephemeral_1h_input_tokens: 0, ephemeral_5m_input_tokens: 0 } } }
    })
  const title = JSON.stringify({ type: 'ai-title', aiTitle: 'Fix the cart', sessionId: SID })
  // the same message twice (Claude Code writes one line per content block): counted once
  await writeFile(path.join(proj, `${SID}.jsonl`), [title, turn('m1'), turn('m1')].join('\n') + '\n')
  await writeFile(path.join(proj, SID, 'subagents', 'agent-abc.jsonl'), '{}\n')
  await writeFile(path.join(proj, SID, 'subagents', 'agent-abc.meta.json'), JSON.stringify({ description: 'Find callers', agentType: 'Explore', finished: false }))
  const day = path.join(codex, String(now.getFullYear()), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0'))
  await mkdir(day, { recursive: true })
  const tc = (input: number, cached: number) =>
    JSON.stringify({ timestamp: ts, type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: { input_tokens: input, cached_input_tokens: cached, cache_write_input_tokens: 0, output_tokens: 0 }, last_token_usage: { input_tokens: input }, model_context_window: 475000 } } })
  const rollout = path.join(day, 'rollout-x-aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee.jsonl')
  await writeFile(rollout, [JSON.stringify({ type: 'turn_context', payload: { model: 'gpt-6.2-sol', cwd: '/Users/me/api' } }), tc(1_000_000, 0)].join('\n') + '\n')
  return { claude, codex, rollout, tc }
}

test('prices Claude and Codex turns, dedupes repeated lines, reads titles and subagents', async () => {
  const f = await fixture()
  const st = newState()
  await scan(st, { sinceMs: Date.now() - 86_400_000, claudeRoots: [f.claude], codexRoot: f.codex })
  const b = sumBetween(st, Date.now() - 3_600_000)
  assert.equal(Math.round(b.claude * 100) / 100, 4) // 1M uncached input on Opus 5.5
  assert.equal(Math.round(b.codex * 100) / 100, 2) // 1M uncached input on gpt-6.2-sol
  assert.equal(st.sessions.get(SID)?.title, 'Fix the cart')
  assert.equal(liveSubagents(st, SID)[0]?.description, 'Find callers')
  assert.deepEqual(projectRanking(st, 7).map((p) => p.name).sort(), ['api', 'shop'])
})

test('reads only appended bytes and counts Codex totals as deltas', async () => {
  const f = await fixture()
  const st = newState()
  const opts = { sinceMs: Date.now() - 86_400_000, claudeRoots: [f.claude], codexRoot: f.codex }
  await scan(st, opts)
  await appendFile(f.rollout, f.tc(1_500_000, 400_000) + '\n') // +500k input, 400k of it cached
  await scan(st, opts)
  const b = sumBetween(st, Date.now() - 3_600_000)
  // 2 + 100k uncached ($0.20) + 400k cached ($0.04)
  assert.equal(Math.round(b.codex * 100) / 100, 2.24)
})

test('the cache round-trips', async () => {
  const f = await fixture()
  const st = newState()
  await scan(st, { sinceMs: Date.now() - 86_400_000, claudeRoots: [f.claude], codexRoot: f.codex })
  const back = restore(serialize(st, Date.now() - 86_400_000))
  assert.ok(back)
  assert.equal(back.sessions.get(SID)?.title, 'Fix the cart')
  assert.equal(back.files.size, st.files.size)
})

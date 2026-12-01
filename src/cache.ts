// Where the transcript scan is kept between worker restarts: a plain file in the user's cache
// folder (a few MB of offsets, hourly totals and message ids; no transcript text).
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const dir = process.platform === 'darwin'
  ? path.join(os.homedir(), 'Library', 'Caches', 'orchina')
  : path.join(process.env.XDG_CACHE_HOME ?? path.join(os.homedir(), '.cache'), 'orchina')
const file = path.join(dir, 'scan-v1.json')

export async function loadCache(): Promise<string | null> {
  try {
    return await readFile(file, 'utf8')
  } catch {
    return null
  }
}

export async function saveCache(json: string): Promise<void> {
  await mkdir(dir, { recursive: true })
  const tmp = `${file}.tmp`
  await writeFile(tmp, json)
  await rename(tmp, file)
}

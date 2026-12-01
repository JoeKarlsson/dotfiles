import type { EngineInterface, On } from 'claude-code'

import { liveSessions } from './parallel-sessions'
import { segments, words } from './shell'

// Several Claude sessions share one Mac's cores and memory. On 2026-12-01 one session's
// `pytest` picked up `-n auto` from a repo's addopts and started a worker on each of 18 cores.
// A test that grew to 13 GB, times every worker, took about 75 GB on a 36 GB Mac: swap filled
// and every session crawled, and the session reran it twice before it read the warning.
// While another session is live, a pytest run gets at most MAX_WORKERS workers.
export const MAX_WORKERS = 6

const CONFIGS = ['pytest.ini', '.pytest.ini', 'pyproject.toml', 'tox.ini', 'setup.cfg']
const WRAPPERS = new Set(['uv', 'run', 'poetry', 'pipenv', 'pdm', 'hatch', 'exec', 'timeout', 'nice', 'time', 'env', '--'])

type Run = { args: string[]; dir: string | null }

/** Each pytest run in a command: its arguments, and the last `cd <dir>` before it (null: the session's cwd). */
export function pytestRuns(command: string): Run[] {
  const runs: Run[] = []
  let dir: string | null = null
  for (const seg of segments(command)) {
    const w = words(seg)
    if (w[0] === 'cd' && w[1]) dir = w[1]
    const i = w.findIndex((x, k) => {
      if (x.split('/').at(-1) !== 'pytest') return false
      if (w[k - 1] === '-m') return true
      // pytest is the command itself: everything before it is an assignment or a wrapper like `uv run`
      return w.slice(0, k).every(p => /^\w+=/.test(p) || WRAPPERS.has(p) || /^\d+[smh]?$/.test(p))
    })
    if (i !== -1) runs.push({ args: w.slice(i + 1), dir })
  }
  return runs
}

/** The worker count `-n`/`--numprocesses` asks for: a number, Infinity for auto/logical, null when not given. */
export function workersIn(args: string[]): number | null {
  let n: number | null = null
  for (let k = 0; k < args.length; k++) {
    const a = args[k] ?? ''
    if (a === '-p' && args[k + 1] === 'no:xdist') return 0
    const m = /^(?:-n|--numprocesses)=?(.*)$/.exec(a)
    if (!m) continue
    const v = m[1] || args[++k] || ''
    n = v === 'auto' || v === 'logical' ? Infinity : Number.parseInt(v, 10)
    if (Number.isNaN(n)) n = null
  }
  return n
}

/** A config file's pytest addopts split into words, or null when the file has no pytest section. */
export function addoptsOf(name: string, text: string): string[] | null {
  // pytest 9 reads a native [tool.pytest] table as well as [tool.pytest.ini_options]
  const sections = name === 'pyproject.toml' ? ['[tool.pytest.ini_options]', '[tool.pytest]'] : name === 'setup.cfg' ? ['[tool:pytest]'] : ['[pytest]']
  const section = sections.find(h => text.includes(h))
  if (!section) return null
  const body = text.slice(text.indexOf(section) + section.length).split(/^\[/m)[0] ?? ''
  const line = /^\s*addopts\s*=\s*(.+)$/m.exec(body)?.[1] ?? ''
  // pyproject: addopts = "-n auto" or ["-n", "auto"]; ini: addopts = -n auto
  if (line.startsWith('[')) return [...line.matchAll(/"([^"]*)"|'([^']*)'/g)].flatMap(m => words(m[1] ?? m[2] ?? ''))
  return words(line.replace(/^(["'])(.*)\1$/, '$2'))
}

// pytest's own rootdir search: the first config with a pytest section, walking up from dir.
async function configAddopts($: EngineInterface, dir: string): Promise<string[]> {
  for (let d = dir; d !== ''; d = d === '/' ? '' : d.slice(0, d.lastIndexOf('/')) || '/') {
    for (const name of CONFIGS) {
      const file = `${d}/${name}`
      if (!(await $.fs.exists(file))) continue
      const opts = addoptsOf(name, await $.fs.read(file))
      if (opts) return opts
    }
  }
  return []
}

async function denial($: EngineInterface, command: string): Promise<string | null> {
  const runs = pytestRuns(command)
  if (runs.length === 0) return null
  const cwd = await $.session.cwd()
  const home = (await $.env.get('HOME')) ?? '~'
  for (const run of runs) {
    let n = workersIn(run.args)
    if (n === null) {
      if (run.dir && /[$`]/.test(run.dir)) continue
      const d = run.dir ? run.dir.replace(/^~(?=\/|$)/, home) : cwd
      n = workersIn(await configAddopts($, d.startsWith('/') ? d : `${cwd}/${d}`))
    }
    if (n === null || n <= MAX_WORKERS) continue
    const peers = await liveSessions($)
    if (peers.length === 0) return null
    return (
      `${peers.map(p => p.name).join(', ')} ${peers.length === 1 ? 'is' : 'are'} also running on this Mac, and this pytest run ` +
      `would start ${n === Infinity ? 'a worker on every core' : `${n} workers`} (from -n or the repo's addopts). One ` +
      `memory-hungry test, times every worker, once filled swap and froze every session. ` +
      `Pass -n ${MAX_WORKERS} or fewer (-n 0 for a single file).`
    )
  }
  return null
}

export function registerPytestWorkers(on: On) {
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const deny = await denial($, e.command)
    return deny ? { deny } : next(e)
  })
}

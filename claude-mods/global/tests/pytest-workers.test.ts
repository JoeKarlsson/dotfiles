import { expect, test } from 'claude-code/testing'

import { addoptsOf, pytestRuns, workersIn } from '../hooks/pytest-workers'

test('pytest runs are found however they are started', async () => {
  expect(pytestRuns('pytest tests -q')[0]?.args).toEqual(['tests', '-q'])
  expect(pytestRuns('.venv/bin/python -m pytest -n auto')[0]?.args).toEqual(['-n', 'auto'])
  expect(pytestRuns('cd /r && uv run pytest x.py')[0]).toEqual({ args: ['x.py'], dir: '/r' })
  expect(pytestRuns('FOO=1 timeout 300 .venv/bin/pytest')).toHaveLength(1)
  expect(pytestRuns('pip install pytest pytest-xdist')).toHaveLength(0)
  expect(pytestRuns('grep -rn pytest .; echo "pytest -n auto"')).toHaveLength(0)
})

test('the worker count comes from -n, --numprocesses or -p no:xdist', async () => {
  expect(workersIn(['-n', 'auto'])).toBe(Infinity)
  expect(workersIn(['-nauto'])).toBe(Infinity)
  expect(workersIn(['--numprocesses=logical'])).toBe(Infinity)
  expect(workersIn(['-n', '4'])).toBe(4)
  expect(workersIn(['-n', 'auto', '-n', '2'])).toBe(2)
  expect(workersIn(['-p', 'no:xdist'])).toBe(0)
  expect(workersIn(['-q', 'tests'])).toBe(null)
})

test('addopts is read from each config format, in its pytest section only', async () => {
  expect(addoptsOf('pytest.ini', '[pytest]\naddopts = -m "not Live" -n auto --dist worksteal\n')).toEqual(['-m', 'not Live', '-n', 'auto', '--dist', 'worksteal'])
  expect(addoptsOf('pyproject.toml', '[tool.pytest.ini_options]\naddopts = "-n auto"\n')).toEqual(['-n', 'auto'])
  expect(addoptsOf('pyproject.toml', '[tool.pytest.ini_options]\naddopts = ["-n", "8"]\n')).toEqual(['-n', '8'])
  expect(addoptsOf('setup.cfg', '[flake8]\naddopts = -n auto\n[tool:pytest]\ntestpaths = t\n')).toEqual([])
  expect(addoptsOf('pyproject.toml', '[tool.pytest]\naddopts = ["-n", "auto"]\n')).toEqual(['-n', 'auto'])
  expect(addoptsOf('tox.ini', '[tox]\nenvlist = py3\n')).toBe(null)
})

test('a run that takes -n auto from addopts is refused only while another session is live', async ($, on) => {
  let alive = '42\n'
  const files: Record<string, string> = {
    '/Users/j/.claude/sessions/1.json': JSON.stringify({ sessionId: 'peer', kind: 'interactive', name: 'skills-3e', cwd: '/x', pid: 42 }),
    '/Users/j/repo/pytest.ini': '[pytest]\naddopts = -m "not Live" -n auto\n',
  }
  on('session.id', async () => ({ value: 'me' }) as never)
  on('session.cwd', async () => ({ value: '/Users/j/repo/tests' }) as never)
  on('env.get', async () => ({ value: '/Users/j' }) as never)
  on('fs.exists', async (_$, e) => ({ value: (e as { path: string }).path in files }) as never)
  on('fs.read', async (_$, e) => ({ value: files[(e as { path: string }).path] }) as never)
  on('fs.list', async () => ({ value: [{ name: '1.json' }] }) as never)
  on('process.run', async () => ({ value: { exitCode: 0, stdout: alive, stderr: '' } }) as never)
  on('tool.call', { tool: 'Bash' }, async () => ({ result: 'ran' }) as never)
  const run = async (command: string) => ((await $.tool.call({ tool: 'Bash', command } as never)) as { deny?: string }).deny
  expect(await run('python -m pytest test_x.py')).toContain('skills-3e is also running on this Mac')
  expect(await run('python -m pytest test_x.py -n 4')).toBe(undefined)
  alive = ''
  expect(await run('python -m pytest test_x.py')).toBe(undefined)
})

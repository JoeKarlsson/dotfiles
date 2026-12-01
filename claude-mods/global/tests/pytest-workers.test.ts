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
  expect(addoptsOf('tox.ini', '[tox]\nenvlist = py3\n')).toBe(null)
})

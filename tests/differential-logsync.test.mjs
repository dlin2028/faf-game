import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

test('T802 permits synchronous logging on first and repeat installs while keeping group restrictions', () => {
  const main = fileURLToPath(new URL('../tools/differential/main.mjs', import.meta.url))
  const rejected = (mode, option, message) => {
    const result = spawnSync(process.execPath, [main, mode, option], { encoding: 'utf8', windowsHide: true })
    assert.equal(result.status, 1)
    assert.match(result.stderr, message)
  }
  rejected('run', '--logsync', /missing --out/)
  rejected('rerun', '--logsync', /missing --(out|plan)/)
  rejected('compare', '--logsync', /use --logsync with run or rerun/)
  rejected('run', '--grouped', /use --grouped with rerun/)
})

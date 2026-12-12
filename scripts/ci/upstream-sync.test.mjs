import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const output = 'frontend/src/lib/exercises-data.js'
const source = 'catalogue/exercises/0001.json'
const row = (id, name) => JSON.stringify({
  id, name, bodyPart: 'back', equipment: 'body weight', target: 'spine',
  secondaryMuscles: [], description: 'Example', instructions: ['First', 'Second'],
})

function fixture(t, conflict = false) {
  const cwd = mkdtempSync(join(tmpdir(), 'extended-sync-test-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  // Keep fixture commits and summaries inside this test even when invoked by a Git hook or Actions.
  const env = { ...process.env }
  for (const key of ['GIT_DIR', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE', 'GIT_WORK_TREE', 'GIT_OBJECT_DIRECTORY', 'GITHUB_STEP_SUMMARY']) delete env[key]
  const git = (...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  const run = (script, ...args) => {
    const result = spawnSync(process.execPath, [join(root, 'scripts/ci', script), ...args], { cwd, env, encoding: 'utf8' })
    return { status: result.status, text: result.stdout + result.stderr }
  }
  const merge = ref => run('merge-upstream.mjs', ref)
  const sync = (...args) => run('upstream-release-sync.mjs', ...args)
  const write = (file, value) => {
    mkdirSync(join(cwd, dirname(file)), { recursive: true })
    writeFileSync(join(cwd, file), value)
  }
  const commit = name => { git('add', '.'); git('commit', '-m', name) }
  git('init', '-b', 'extended')
  git('config', 'user.name', 'Test')
  git('config', 'user.email', 'test@example.invalid')
  git('config', 'commit.gpgsign', 'false')
  mkdirSync(join(cwd, 'scripts/catalogue'), { recursive: true })
  for (const script of ['catalogue/build', 'catalogue/validate', 'catalogue/exercise-sources', 'build-coach-assets']) {
    const file = 'scripts/' + script + '.mjs'
    copyFileSync(join(root, file), join(cwd, file))
  }
  write(source, row('0001', 'base'))
  write('catalogue/i18n/zh.json', '{"0001":{"name":"First"}}')
  write('api/coach/core/prompts.js', 'keep')
  write(output, 'base')
  commit('base')
  git('switch', '-c', 'upstream')
  write(source, row('0001', 'upstream'))
  write(output, 'upstream')
  commit('upstream')
  git('switch', 'extended')
  if (conflict) write(source, row('0001', 'local'))
  write('catalogue/extended/exercises/90001.json', row('90001', 'extended'))
  write(output, 'extended')
  commit('extended')
  return { cwd, git, merge, sync, write }
}

test('preflight counts manual paths separately and stats use the common baseline', t => {
  const { git, sync } = fixture(t, true)
  const result = sync('--preflight', git('rev-parse', 'HEAD'), git('rev-parse', 'upstream'))
  assert.equal(result.status, 0, result.text)
  assert.match(result.text, /Manual review: 1. Potential catalogue outputs: 1/)
  const stats = sync('--stats', 'HEAD^')
  assert.equal(stats.status, 0, stats.text)
  assert.match(stats.text, /Upstream locale and exercise sources \| 1 /)
  assert.match(stats.text, /Generated catalogue \| 1 /)
  assert.match(stats.text, /Total \| 2 /)
})

test('rebuild combines both branches and stops before commit', t => {
  const { git, merge } = fixture(t)
  const head = git('rev-parse', 'HEAD')
  const result = merge('upstream')
  assert.equal(result.status, 0, result.text)
  assert.equal(git('rev-parse', 'HEAD'), head)
  assert.equal(git('rev-parse', 'MERGE_HEAD'), git('rev-parse', 'upstream'))
  assert.equal(git('ls-files', '-u'), '')
  for (const file of [output, 'api/coach/core/library-data.js', 'catalogue/browse/back.md']) {
    const data = git('show', ':' + file)
    assert.match(data, /90001/)
    assert.match(data, /upstream/)
  }
  assert.equal(git('show', ':api/coach/core/prompts.js'), 'keep')
})

test('source conflicts require staging and unrelated local edits stay out of the merge', t => {
  const { cwd, git, merge, write } = fixture(t, true)
  const start = merge('upstream')
  assert.equal(start.status, 1)
  assert.match(start.text, /Resolve and stage/)
  assert.match(readFileSync(join(cwd, output), 'utf8'), /<<<<<<< HEAD/)
  write(source, row('0001', 'reviewed'))
  git('add', source)
  write('api/coach/core/prompts.js', 'manual edit')
  const result = merge('--continue')
  assert.equal(result.status, 0, result.text)
  assert.match(git('show', ':' + output), /reviewed/)
  assert.equal(git('diff', '--name-only'), 'api/coach/core/prompts.js')
})

test('a dirty checkout or absent merge is left alone', t => {
  const { git, merge, write } = fixture(t)
  write(output, 'local change')
  assert.match(merge('upstream').text, /clean integration branch/)
  assert.match(merge('--continue').text, /No merge in progress/)
  assert.match(git('diff'), /local change/)
})

test('a changed generator waits for review before execution', t => {
  const { git, merge, write } = fixture(t)
  git('switch', 'upstream')
  write('scripts/catalogue/build.mjs', 'throw Error("unexpected execution")')
  git('add', 'scripts/catalogue/build.mjs')
  git('commit', '-m', 'change generator')
  git('switch', 'extended')
  const result = merge('upstream')
  assert.equal(result.status, 1)
  assert.match(result.text, /Review the changed generators/)
  assert.match(git('ls-files', '-u'), /exercises-data/)
})

test('a path resembling an output stays conflicted when the generator does not emit it', t => {
  const { git, merge, write } = fixture(t)
  const file = 'catalogue/browse/notes.md'
  for (const branch of ['upstream', 'extended']) {
    git('switch', branch)
    write(file, branch)
    git('add', file)
    git('commit', '-m', 'notes')
  }
  const result = merge('upstream')
  assert.equal(result.status, 1)
  assert.match(result.text, /No matching generated output/)
  assert.equal(git('diff', '--name-only', '--diff-filter=U'), file)
})

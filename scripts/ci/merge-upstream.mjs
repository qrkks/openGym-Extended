// Local integration only. Leave MERGE_HEAD and the final review to the maintainer.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { generatedCatalogue } from './upstream-diff.mjs'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
const paths = (...args) => git(...args).split('\0').filter(Boolean)
const conflicts = () => paths('diff', '--name-only', '--diff-filter=U', '-z')
const generators = ['scripts/catalogue/build.mjs', 'scripts/catalogue/validate.mjs',
  'scripts/catalogue/exercise-sources.mjs', 'scripts/build-coach-assets.mjs']
const inputs = [...generators, 'catalogue/exercises', 'catalogue/extended', 'catalogue/i18n',
  'frontend/public/exercise-media/still']

// Use only staged inputs, with no pre-existing outputs. The actual generator
// determines which paths are safe to resolve, including partial language packs.
function rebuild(dir) {
  const entries = paths('ls-files', '--stage', '-z', '--', ...inputs)
  const files = entries.map(entry => {
    if (!/^100(644|755) [a-f0-9]+ 0\t/.test(entry)) throw new Error('Review catalogue input: ' + entry)
    return entry.slice(entry.indexOf('\t') + 1)
  })
  execFileSync('git', ['checkout-index', '-z', '--stdin', '--prefix=' + dir.replaceAll('\\', '/') + '/'],
    { input: files.join('\0') + '\0' })
  // The Coach builder also produces prompts. Keep those outside this merge helper.
  mkdirSync(join(dir, 'api/coach/prompts'), { recursive: true })
  mkdirSync(join(dir, 'api/coach/core'), { recursive: true })
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
  execFileSync(process.execPath, ['scripts/catalogue/build.mjs'], { cwd: dir, stdio: ['ignore', 'ignore', 'inherit'] })
  const outputs = readdirSync(dir, { recursive: true }).map(file => file.replaceAll('\\', '/')).filter(generatedCatalogue)
  const changed = []
  const unresolved = new Set(conflicts())
  const tracked = new Set(paths('ls-files', '-z'))
  for (const file of outputs) {
    for (let path = file; path !== '.'; path = dirname(path)) {
      if (lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error('Review symbolic link: ' + path)
    }
    if (existsSync(file) && !tracked.has(file)) throw new Error('Review untracked output: ' + file)
    const body = readFileSync(join(dir, file), 'utf8')
    if (unresolved.has(file) || !existsSync(file) || readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== body) {
      changed.push([file, body])
    }
  }
  for (const [file, body] of changed) {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, body)
  }
  if (changed.length) git('add', '--', ...changed.map(([file]) => file))
  console.log('Rebuilt and staged ' + changed.length + ' catalogue output(s).')
}

function integrate(ref) {
  if (!ref || process.argv.length !== 3) throw new Error('Expected a local upstream ref or --continue.')
  if (git('rev-parse', '--show-prefix').trim()) throw new Error('Run from the repository root.')
  const merging = () => existsSync(git('rev-parse', '--git-path', 'MERGE_HEAD').trim())
  if (ref !== '--continue') {
    if (merging() || git('status', '--porcelain')) throw new Error('Start on a clean integration branch.')
    const commit = git('rev-parse', '--verify', '--end-of-options', ref + '^{commit}').trim()
    const merge = spawnSync('git', ['merge', '--no-ff', '--no-commit', commit], { stdio: 'inherit' })
    if (merge.status === 0 && !merging()) return
    if (![0, 1].includes(merge.status) || !merging()) throw new Error('Git could not start the merge.')
    if (git('diff', '--name-only', 'HEAD', '--', ...generators)) {
      throw new Error('Review the changed generators before running --continue.')
    }
  }
  if (!merging()) throw new Error('No merge in progress.')
  const unresolved = conflicts()
  const blocked = unresolved.filter(file => !generatedCatalogue(file))
  if (blocked.length) throw new Error('Resolve and stage these files before --continue:\n' + blocked.join('\n'))
  const edits = paths('diff', '--name-only', '-z').filter(file => generatedCatalogue(file) && !unresolved.includes(file))
  if (edits.length) throw new Error('Review unstaged output edits first:\n' + edits.join('\n'))
  const dir = mkdtempSync(join(tmpdir(), 'opengym-merge-'))
  try { rebuild(dir) } finally { rmSync(dir, { recursive: true, force: true }) }
  if (conflicts().length) throw new Error('No matching generated output. Review manually:\n' + conflicts().join('\n'))
  console.log('Review the staged merge and run tests before committing.')
}

try { integrate(process.argv[2]) } catch (error) {
  console.error(error.message)
  process.exitCode = 1
}

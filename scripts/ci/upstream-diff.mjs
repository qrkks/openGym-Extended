import { execFileSync } from 'node:child_process'

export const generatedCatalogue = file =>
  /^(?:catalogue\/browse\/[\w-]+\.md|frontend\/src\/(?:instr|exercise-names|exercise-desc)\/[\w-]+\.js)$/.test(file) ||
  ['frontend/src/lib/exercises-data.js', 'frontend/src/lib/exercise-muscle-map.json',
    'frontend/src/lib/catalogue-langs.js', 'api/coach/core/library-data.js'].includes(file)

const matches = pattern => file => pattern.test(file)
const groups = [
  ['Upstream locale and exercise sources', matches(/^(frontend\/src\/locales|catalogue\/(exercises|i18n))\//)],
  ['Generated catalogue', generatedCatalogue],
  ['Page and workout hosts', matches(/^frontend\/src\/(views\/(Home|History|Stats|Plan)|components\/(TabBar|StartSheets)|sheets)\.jsx$/)],
  ['Coach setup and chat', matches(/^frontend\/src\/views\/Coach(Setup|Chat)\.jsx$/)],
  ['Storage and sync', matches(/^(frontend\/src\/(store\/useStore|lib\/sync-(merge|changes))|api\/sync-stamps)\.js$/)],
  ['Other', matches(/.*/)],
]

// Count existing files only. New Extended modules and moves out of Core should
// not inflate the number of upstream files we still edit in place.
export function upstreamDiff(ancestor, head) {
  const stats = execFileSync('git', [
    'diff', '--no-renames', '--diff-filter=M', '--numstat', '-z', ancestor, head, '--',
  ], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
  const counts = groups.map(() => [0, 0, 0])
  const total = [0, 0, 0]
  for (const row of stats.split('\0').filter(Boolean)) {
    const [added, removed, ...path] = row.split('\t')
    const file = path.join('\t')
    const index = groups.findIndex(([, includes]) => includes(file))
    for (const values of [counts[index], total]) {
      values[0]++
      values[1] += Number(added) || 0
      values[2] += Number(removed) || 0
    }
  }
  return [
    'Modified upstream files (' + ancestor.slice(0, 12) + ' → ' + head.slice(0, 12) + ')',
    '', '| Area | Files | Lines added | Lines removed |', '| --- | ---: | ---: | ---: |',
    ...groups.map(([name], i) => '| ' + name + ' | ' + counts[i].join(' | ') + ' |'),
    '| Total | ' + total.join(' | ') + ' |',
    '', 'Excludes added and deleted paths. Binary files count towards files only.',
  ].join('\n')
}

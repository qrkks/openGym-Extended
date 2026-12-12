import { execFileSync, spawnSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { generatedCatalogue, upstreamDiff } from './upstream-diff.mjs'

const upstream = 'DuarteSantos8/openGym'
const target = 'qrkks/openGym-Extended'
const base = 'main'
const targetUrl = `https://github.com/${target}.git`
const upstreamUrl = `https://github.com/${upstream}.git`
const dryRun = process.argv.includes('--dry-run') || process.env.DRY_RUN === 'true'
const commitId = /^[0-9a-f]{40}$/

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim()
}

function mergeReport(baseCommit, upstreamCommit) {
  if (!commitId.test(baseCommit) || !commitId.test(upstreamCommit)) {
    throw new Error('Merge preflight requires two full commit SHAs.')
  }
  const merge = spawnSync('git', [
    'merge-tree', '--write-tree', '--name-only', '--no-messages', '-z', baseCommit, upstreamCommit,
  ], { encoding: 'utf8' })
  if (merge.status !== 0 && merge.status !== 1) {
    throw new Error('Could not simulate the merge: ' + (merge.error?.message || merge.stderr.trim()))
  }
  const [tree, ...entries] = merge.stdout.split('\0')
  if (!commitId.test(tree)) throw new Error('Git did not return the simulated merge tree.')
  if (merge.status === 0) return 'Merge preflight passed. The Tests workflow checks the proposed merge.'
  const files = [...new Set(entries.filter(Boolean))]
  const manual = files.filter(file => !generatedCatalogue(file))
  const generated = files.filter(generatedCatalogue)
  const shown = [...manual, ...generated].slice(0, 100)
  const report = ['Merge preflight found conflicts in ' + files.length + ' file(s).',
    'Manual review: ' + manual.length + '. Potential catalogue outputs: ' + generated.length + '.',
    '', ...shown.map(file => '    ' + JSON.stringify(file))]
  if (files.length > shown.length) report.push('', (files.length - shown.length) + ' additional paths omitted from this summary.')
  if (generated.length) {
    report.push('', 'After reviewing and staging source conflicts, run `node scripts/ci/merge-upstream.mjs --continue` in the local merge to rebuild catalogue outputs.')
  }
  let excerptCount = 0
  for (const file of shown) {
    if (excerptCount === 5) break
    if (generatedCatalogue(file)) continue
    const blob = tree + ':' + file
    const size = spawnSync('git', ['cat-file', '-s', blob], { encoding: 'utf8' })
    if (size.status !== 0 || Number(size.stdout) > 2 * 1024 * 1024) continue
    const read = spawnSync('git', ['cat-file', 'blob', blob], { encoding: 'utf8', maxBuffer: 2 * 1024 * 1024 })
    if (read.status !== 0 || read.stdout.includes('\0')) continue
    const lines = read.stdout.split(/\r?\n/)
    const start = lines.findIndex(line => /^<{7,} /.test(line))
    if (start < 0) continue
    const end = lines.findIndex((line, index) => index > start && /^>{7,} /.test(line))
    const last = end < 0 ? start + 12 : Math.min(end + 1, start + 12)
    report.push('', 'Excerpt from ' + JSON.stringify(file) + ':', '',
      ...lines.slice(start, last).map(line => '    ' + (line.length > 180 ? line.slice(0, 180) + ' …' : line)))
    if (end >= last) report.push('    …')
    excerptCount++
  }
  return report.join('\n')
}

function api(method, path, body) {
  const args = ['api', '--method', method, path]
  if (body) args.push('--input', '-')
  return JSON.parse(execFileSync('gh', args, {
    encoding: 'utf8',
    input: body && JSON.stringify(body),
  }))
}

async function latestStableTag() {
  // Resolve GitHub's latest full release link without the shared unauthenticated API quota.
  const github = 'https://github.com'
  const releasesPath = `/${upstream}/releases`
  const response = await fetch(`${github}${releasesPath}/latest`, {
    method: 'HEAD',
    redirect: 'manual',
    signal: AbortSignal.timeout(30000),
  })
  const location = response.headers.get('location')
  if (response.status !== 302 || !location) {
    throw new Error(`The latest upstream release link returned GitHub HTTP ${response.status}.`)
  }
  const release = new URL(location, github)
  const prefix = `${releasesPath}/tag/`
  const tag = release.pathname.slice(prefix.length)
  if (release.origin !== github || !release.pathname.startsWith(prefix) ||
      !/^v?\d+\.\d+\.\d+$/.test(tag)) {
    throw new Error('The latest upstream release does not have a stable version tag.')
  }
  return tag
}

function prsFor(branch) {
  const head = encodeURIComponent(`qrkks:${branch}`)
  return api('GET', `repos/${target}/pulls?state=all&base=${base}&head=${head}&per_page=1`)
}

function publishBranch(branch, sha) {
  const ref = `refs/heads/${branch}`
  const existingSha = () => git('ls-remote', targetUrl, ref).split(/\s/, 1)[0]
  const existing = existingSha()
  if (existing === sha) return
  if (existing) throw new Error(`${branch} already points at a different commit.`)

  const token = Buffer.from(`x-access-token:${process.env.GH_TOKEN}`).toString('base64')
  const push = spawnSync('git', [
    'push', `--force-with-lease=${ref}:`, targetUrl, `${sha}:${ref}`,
  ], {
    env: {
      ...process.env,
      // Supply the token only for this repository and never put it in command arguments.
      GIT_CONFIG_COUNT: '1',
      GIT_CONFIG_KEY_0: `http.${targetUrl}.extraheader`,
      GIT_CONFIG_VALUE_0: `Authorization: Basic ${token}`,
      GIT_TERMINAL_PROMPT: '0',
    },
    encoding: 'utf8',
  })
  // The empty lease means a racing push can create the branch but cannot be overwritten.
  if (push.status !== 0 && existingSha() !== sha) {
    throw new Error(`Could not create ${branch}: ${push.error?.message || push.stderr.trim()}`)
  }
}

async function sync() {
  if (!dryRun && (
    process.env.GITHUB_REPOSITORY !== target ||
    process.env.GITHUB_REF !== `refs/heads/${base}` ||
    !process.env.GH_TOKEN
  )) {
    throw new Error('Publishing requires the Extended main workflow and its GitHub App token.')
  }

  const tag = await latestStableTag()
  const branch = `automation/upstream-${tag}`

  const tagRef = `refs/tags/${tag}`
  const peeledTagRef = `${tagRef}^{}`
  const advertisedTags = git('ls-remote', '--exit-code', upstreamUrl, tagRef, peeledTagRef)
  const tagRefs = new Map(advertisedTags.split(/\r?\n/).map(line => {
    const [object, ref] = line.split('\t')
    return [ref, object]
  }))
  const sha = tagRefs.get(peeledTagRef) ?? tagRefs.get(tagRef)
  const { object: head } = api('GET', `repos/${target}/git/ref/heads/${base}`)
  if (!commitId.test(sha) || !commitId.test(head.sha)) {
    throw new Error('GitHub returned an unexpected commit ID.')
  }

  git('fetch', '--quiet', '--no-tags', targetUrl, `refs/heads/${base}`)
  git('fetch', '--quiet', '--no-tags', upstreamUrl, tagRef)
  if (git('rev-parse', 'FETCH_HEAD^{commit}') !== sha) {
    throw new Error(`The fetched tag ${tag} does not match the GitHub release commit.`)
  }

  const ancestor = git('merge-base', head.sha, sha)
  const stats = upstreamDiff(ancestor, head.sha)
  if (ancestor === sha) return `OpenGym ${tag} is already included in ${target}:${base}.\n\n${stats}`
  const [previous] = prsFor(branch)
  if (previous) return `An upgrade PR for ${tag} already exists: ${previous.html_url}\n\n${stats}`
  const count = git('rev-list', '--count', `${head.sha}..${sha}`)
  const preflight = [mergeReport(head.sha, sha), stats].join('\n\n')
  if (dryRun) return `Would open a draft PR for ${tag} with ${count} new upstream commits.\n\n${preflight}`

  publishBranch(branch, sha)
  const [existing] = prsFor(branch)
  if (existing) return `An upgrade PR for ${tag} already exists: ${existing.html_url}`

  const pr = api('POST', `repos/${target}/pulls`, {
    title: `Sync OpenGym ${tag} into Extended`,
    base,
    head: branch,
    draft: true,
    body: [
      `同步上游正式版 **${tag}**，包含 ${count} 个 Extended 尚未纳入的上游提交。`,
      '',
      `- [上游发布说明](https://github.com/${upstream}/releases/tag/${tag})`,
      `- [上游的代码变更](https://github.com/${upstream}/compare/${ancestor}...${sha})`,
      '',
      preflight,
      '',
      '在干净的本地集成分支执行 `node scripts/ci/merge-upstream.mjs ' + sha + '`，合并会停在提交前供审查。',
      '',
      '请先处理合并冲突，审查工作流和发布配置的变更，再运行 Extended 的测试。评审通过后使用 merge commit，保留上游提交历史。',
    ].join('\n'),
  })
  return `Created ${pr.html_url}\n\n${preflight}`
}

try {
  const args = process.argv.slice(2)
  const resolve = ref => git('rev-parse', '--verify', '--end-of-options', ref + '^{commit}')
  let summary
  if (args[0] === '--stats' && args[1] && args.length <= 3) summary = upstreamDiff(resolve(args[1]), resolve(args[2] || 'HEAD'))
  else if (args[0] === '--preflight') summary = mergeReport(args[1] || '', args[2] || '')
  else if (args.length === 0 || args[0] === '--dry-run') summary = await sync()
  else throw new Error('Expected --stats <upstream> [extended], --preflight <sha> <sha>, or --dry-run.')
  console.log(summary)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}

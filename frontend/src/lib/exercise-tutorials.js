import { cleanUrl } from './media-refs.js'
import { isCustomEx } from './exercises.js'

const isDomain = (host, domain) => host === domain || host.endsWith('.' + domain)

export function tutorialProvider(hostname) {
  const host = hostname.replace(/\.$/, '')
  if (isDomain(host, 'bilibili.com') || isDomain(host, 'b23.tv')) return 'bilibili'
  if (isDomain(host, 'douyin.com')) return 'douyin'
  return null
}

const cleanTitle = raw => typeof raw === 'string' ? raw.trim().slice(0, 100) : ''

function sharedTitle(text, provider) {
  if (provider === 'bilibili') {
    const title = text.match(/^【([\s\S]+)】$/)?.[1]
    return cleanTitle(title?.replace(/\s*[-－–—]\s*哔哩哔哩(?:_bilibili)?\s*$/i, ''))
  }
  if (provider === 'douyin') {
    const title = text.match(/【[^【】]+的作品】\s*([\s\S]*)$/)?.[1]
    return cleanTitle(title?.replace(/(?:^|\s)(?:#[^\s#]+\s*)+$/, ''))
  }
  return ''
}

export function parseTutorialShare(raw) {
  const text = raw.trim()
  const match = text.match(/(?:^|[\s（【】「『《：，。])(https?:\/\/[^\s<>"“”（）【】「」『』《》，。；！？]+)/i)
  const url = cleanUrl(match?.[1] ?? (/\s/.test(text) ? null : text))
  if (!url) return null
  const beforeUrl = match ? text.slice(0, match.index + match[0].length - match[1].length).trim() : ''
  return { url, title: sharedTitle(beforeUrl, tutorialProvider(new URL(url).hostname)) }
}

const customExerciseFor = (state, ex) => isCustomEx(ex) ? (state.customEx || []).find(c => c.id === ex.id) : null

export function tutorialLinksOf(state, ex) {
  if (!ex?.id) return []
  const links = []
  const custom = customExerciseFor(state, ex)
  const ownUrl = cleanUrl(custom?.url)
  if (ownUrl) links.push({ id: null, url: ownUrl, title: cleanTitle(custom.tutorialTitle) })
  // Older copies stored one bare URL under the exercise id. Keep its key when it is edited.
  for (const [id, entry] of Object.entries(state.exTutorialLinks || {})) {
    const legacy = typeof entry === 'string' && id === ex.id
    if (!legacy && entry?.exId !== ex.id) continue
    const url = cleanUrl(legacy ? entry : entry.url)
    if (url) links.push({ id, url, title: cleanTitle(entry.title) })
  }
  return links
}

// Each entry gets its own sync stamp, so changes to different links of one exercise can merge.
export function setTutorialLink(state, ex, id, link) {
  if (id === null) {
    const custom = customExerciseFor(state, ex)
    if (!custom) return
    if (link) custom.url = link.url
    else delete custom.url
    const title = cleanTitle(link?.title)
    if (title) custom.tutorialTitle = title
    else delete custom.tutorialTitle
  } else {
    const links = { ...state.exTutorialLinks }
    if (link) links[id] = { exId: ex.id, url: link.url, title: cleanTitle(link.title) }
    else delete links[id]
    state.exTutorialLinks = links
  }
}

export function chineseTutorialQuery(ex, names) {
  const name = String(names?.[ex.id] || ex.n).replace(/\s+/g, ' ').trim().slice(0, 100)
  return name + ' 动作教学'
}

export function tutorialWebUrl(provider, query) {
  const keyword = encodeURIComponent(query)
  if (provider === 'bilibili') return 'https://search.bilibili.com/all?keyword=' + keyword
  if (provider === 'douyin') return 'https://www.douyin.com/search/' + keyword
  return null
}

export async function openAndroidTutorialSearch(provider, query) {
  try {
    const { registerPlugin } = await import('@capacitor/core')
    const result = await registerPlugin('ExerciseTutorialSearch').open({ provider, query })
    return result?.opened === true
  } catch {
    return false
  }
}

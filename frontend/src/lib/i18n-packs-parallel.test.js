// @vitest-environment happy-dom
/* Interface words, Extended words, exercise steps and exercise names can all start loading
   together before Home draws. */
import { describe, expect, it, vi } from 'vitest'

const { log, wordsReady, releaseWords } = vi.hoisted(() => {
  let releaseWords
  const wordsReady = new Promise(resolve => { releaseWords = resolve })
  return { log: [], wordsReady, releaseWords }
})
vi.mock('../locales/de.js', async () => {
  log.push('words')
  await wordsReady
  return { default: { Plan: 'Plan (de)' } }
})
vi.mock('../extended/locales/de.js', () => {
  log.push('extended words')
  return { default: { 'Sport Statistics': 'Sportstatistik' }, overrides: {} }
})
vi.mock('../instr/de.js', () => { log.push('steps'); return { default: {} } })
vi.mock('../exercise-names/de.js', () => { log.push('names'); return { default: {} } })

import { setLang, t, getLang } from './i18n.js'

describe('setLang', () => {
  it('fetches the language packs side by side', async () => {
    const switching = setLang('de')
    try {
      await vi.waitFor(() => expect(log).toEqual(expect.arrayContaining(['words', 'extended words', 'steps', 'names'])))
    } finally {
      releaseWords()
      await switching
    }
    expect(getLang()).toBe('de')
    expect(t('Plan')).toBe('Plan (de)')
    expect(t('Sport Statistics')).toBe('Sportstatistik')
  })
})

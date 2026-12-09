// @vitest-environment happy-dom
import { afterEach, expect, test } from 'vitest'
import { setLang, t } from './i18n.js'

afterEach(() => setLang('en'))

test('loads upstream and Extended messages together', async () => {
  await setLang('ja')

  expect(t('Confirm')).toBe('確定')
  expect(t('Shoulder and rotator cuff exercises')).toBe('肩と腱板のエクササイズ')
})

test('uses the regional Extended translation for Brazilian Portuguese', async () => {
  await setLang('pt-BR')

  expect(t('Sport Statistics')).toBe('Estatísticas esportivas')
})

test('applies declared overrides to upstream messages', async () => {
  await setLang('zh')
  expect(t('Log an activity')).toBe('记录运动')

  await setLang('zh-TW')
  expect(t('Log an activity')).toBe('記錄運動')
})

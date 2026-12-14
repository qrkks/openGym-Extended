// @vitest-environment happy-dom
// List or cards (S.exerciseView): one button beside the search field switches every exercise
// list — the Library, the add-exercise picker and the muscle explorer — between rows with a 50px
// thumbnail and a grid of picture cards with the name under the picture. The list stays the default, so a profile that
// never touches the button sees exactly what it saw before.
import React, { act } from 'react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { DEF, useStore } from './store/useStore.js'
import { useUI } from './store/useUI.js'
import { setLang } from './lib/i18n.js'
import { exerciseDetailSheet, exercisePicker } from './sheets.jsx'
import { EXIDX } from './lib/exercises.ts'
import Library from './views/Library.jsx'
import Muscles from './views/Muscles.jsx'

vi.mock('react-router-dom', () => ({ useNavigate: () => () => {}, useLocation: () => ({ pathname: '/muscles', state: null }), useSearchParams: () => [new URLSearchParams()] }))

const mounted = []
const view = () => useStore.getState().S.exerciseView
function render(node) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  mounted.push(root)
  act(() => root.render(node))
  return host
}
// Renders whatever sheet is on top and returns its host element.
function renderTop() {
  const sheet = useUI.getState().sheets.at(-1)
  return render(sheet.render(() => useUI.getState().closeSheet(sheet.id)))
}
const toggle = host => host.querySelector('button[aria-label="Cards"]')
// The button belongs to the search row, next to the field — never in a header (see the next test).
const besideSearch = btn => btn.parentElement.classList.contains('search-row') && !!btn.parentElement.querySelector('.search input')
const isCards = host => host.querySelector('.list').classList.contains('ex-grid')
const pickMuscle = host => act(() => host.querySelector('.chip[aria-pressed]').click())
const setView = v => useStore.setState(s => ({ S: { ...s.S, exerciseView: v } }))

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  useUI.setState({ sheets: [], toastMsg: '' })
  useStore.setState({ S: structuredClone(DEF), user: null })
  document.body.innerHTML = ''
})
afterEach(() => { act(() => { mounted.splice(0).forEach(root => root.unmount()) }) })

describe('exercise list or cards', () => {
  it('finds both neutral-grip front raises in Chinese and shows their own pictures and steps', async () => {
    await setLang('zh', false)
    try {
      const host = render(<Library />)
      const input = host.querySelector('.search input')
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '对握前平举')
        input.dispatchEvent(new Event('input', { bubbles: true }))
      })
      const variants = [
        ['90001', '哑铃坐姿对握前平举', '坐在平凳上'],
        ['90002', '上斜凳坐姿对握前平举（后仰位）', '背部贴住靠垫'],
      ]
      for (const [id, name, setup] of variants) {
        const button = [...host.querySelectorAll('.item-open')].find(b => b.querySelector('.tt').textContent === name)
        expect(button).toBeDefined()
        expect(button.parentElement.querySelector('.thumb').getAttribute('src')).toBe(`exercise-media/still/${id}.webp`)
        act(() => button.click())
        const detail = renderTop()
        expect(detail.querySelector('.exmedia img').getAttribute('src')).toBe(`exercise-media/still/${id}.webp`)
        expect(detail.querySelector('.exmedia video, .gifhint')).toBeNull()
        expect(detail.querySelector('.steps-list li').textContent).toContain(setup)
      }
    } finally {
      await act(() => setLang('en'))
    }
  })

  it('shows the relevant AAOS guides in the catalogue exercise detail', () => {
    const conditioning = 'https://www.orthoinfo.org/bodypart/shoulder/rotator-cuff-and-shoulder-conditioning-program/'
    const surgery = 'https://www.orthoinfo.org/bodypart/shoulder/shoulder-surgery-exercise-guide/'
    const spine = 'https://www.orthoinfo.org/bodypart/back/spine-conditioning-program/'
    const hip = 'https://www.orthoinfo.org/bodypart/hip-thigh/hip-conditioning-program/'
    const knee = 'https://www.orthoinfo.org/bodypart/kneelower-leg/knee-conditioning-program/'
    for (const [id, expected] of [
      ['90007', [conditioning]], ['90014', [surgery]], ['90011', [conditioning, surgery]],
      ['90019', [spine]], ['90004', [hip]], ['90027', [knee]], ['90001', []],
    ]) {
      act(() => exerciseDetailSheet(EXIDX[id]))
      const detail = renderTop()
      const region = detail.querySelector('section[aria-label="Sources"]')
      const links = Array.from(region?.querySelectorAll('a') ?? [], link => link.getAttribute('href'))
      expect(links).toEqual(expected)
      if (expected.length) expect(region.textContent).toContain('AAOS · OrthoInfo')
      else expect(region).toBeNull()
    }
  })

  it('Library: a list until the button beside the search turns the cards on, and back', () => {
    const host = render(<Library />)
    expect(isCards(host)).toBe(false)
    expect(besideSearch(toggle(host))).toBe(true)
    expect(toggle(host).closest('.hdr')).toBeNull()
    expect(toggle(host).getAttribute('aria-pressed')).toBe('false')
    act(() => toggle(host).click())
    expect(view()).toBe('cards')
    expect(isCards(host)).toBe(true)
    expect(toggle(host).getAttribute('aria-pressed')).toBe('true')
    act(() => toggle(host).click())
    expect(view()).toBe('list')
    expect(isCards(host)).toBe(false)
  })

  it('reads a profile saved before the setting existed as the list', () => {
    useStore.setState(s => { const S = { ...s.S }; delete S.exerciseView; return { S } })
    expect(isCards(render(<Library />))).toBe(false)
  })

  it('keeps "Create your own exercise" a full-width row above the cards', () => {
    setView('cards')
    const first = render(<Library />).querySelector('.list.ex-grid > .item')
    expect(first.classList.contains('ex-new')).toBe(true)
  })

  it('picker: follows the same setting and switches it beside its own search, by muscle too', () => {
    exercisePicker(vi.fn())
    const host = renderTop()
    expect(isCards(host)).toBe(false)
    expect(besideSearch(toggle(host))).toBe(true)
    act(() => toggle(host).click())
    expect(view()).toBe('cards')
    expect(isCards(host)).toBe(true)
    act(() => [...host.querySelectorAll('button')].find(b => b.textContent === 'By muscle').click())
    pickMuscle(host)
    expect(isCards(host)).toBe(true)
    expect(besideSearch(toggle(host))).toBe(true)
    expect(toggle(host).getAttribute('aria-pressed')).toBe('true')
    act(() => toggle(host).click())
    expect(isCards(host)).toBe(false)
  })

  it('Muscles page: the results follow the setting, with the button beside their search', () => {
    setView('cards')
    const host = render(<Muscles />)
    pickMuscle(host)
    expect(isCards(host)).toBe(true)
    expect(besideSearch(toggle(host))).toBe(true)
    expect(toggle(host).closest('.hdr')).toBeNull()
  })

  // The desktop layout turns every #app list into two columns and forces every sheet list back
  // into one column, both on an id selector — the grid has to win over each of them.
  it('lays the cards out as a grid over the desktop two-column and the sheet column rules', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')
    const rule = css.match(/^([^{}\n]*\.list\.ex-grid[^{}\n]*)\{([^}]*)\}/m)
    expect(rule?.[1]).toContain('#app .list.ex-grid')
    expect(rule[1]).toContain('#modal-root .list.ex-grid')
    expect(rule[2]).toContain('display:grid')
  })
})

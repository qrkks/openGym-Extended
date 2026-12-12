// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEF, useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { setNav } from '../lib/nav.js'
import RehabProgramsEntry from './RehabPrograms.jsx'

const navigate = vi.fn()
let host, root
const button = name => [...host.querySelectorAll('button')].find(el => el.textContent.trim() === name)
const checkbox = number => [...host.querySelectorAll('.rehab-row')][number - 1].querySelector('input')
const click = element => act(() => element.click())

function openHub(routines) {
  useStore.setState({ S: { ...structuredClone(DEF), routines }, user: null })
  act(() => root.render(<RehabProgramsEntry />))
  click(button('Rehab programs'))
  const sheet = useUI.getState().sheets.at(-1)
  act(() => root.render(<div className="sheet">{sheet.render(() => useUI.getState().closeSheet(sheet.id))}</div>))
}

function openTopic(routines) {
  openHub(routines)
  click(button('Shoulder and rotator cuff exercises'))
}

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  localStorage.clear()
  navigate.mockClear()
  setNav(navigate)
  useUI.setState({ sheets: [] })
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})

afterEach(() => {
  act(() => { root.unmount(); useUI.getState().closeAll() })
  host.remove()
  setNav(() => {})
})

describe('AAOS rehab programs', () => {
  it.each([
    ['Spine', 11, '90021', 5, 'reps', false],
    ['Hip', 9, '90025', 4, 'time', true],
    ['Knee', 12, '90031', 12, 'reps', true],
  ])('lists and saves the complete %s guide in source order', (region, count, id, number, mode, side) => {
    openHub([])
    expect([...host.querySelectorAll('h5')].map(h => h.textContent))
      .toEqual(['Shoulder joint', 'Spine', 'Hip joint', 'Knee joint'])
    const title = region + ' conditioning exercises'
    click(button(title))
    expect([...host.querySelectorAll('.rehab-number')].map(el => Number(el.textContent)))
      .toEqual(Array.from({ length: count }, (_, i) => i + 1))
    for (let i = count; i > 0; i--) click(checkbox(i))
    click(button('Add to my plan'))
    click(button('New routine' + count + ' exercises'))
    const [routine] = useStore.getState().S.routines
    expect(routine.name).toBe(title)
    expect(new Set(routine.ex.map(ex => ex.id)).size).toBe(count)
    expect(routine.ex[number - 1]).toMatchObject({ id, mode, side, prog: 'off' })
  })

  it('links both sources for a shared stretch and skips it when adding knee exercises', () => {
    openHub([{ id: 'hip', name: 'Hip practice', ex: [{ id: '90025', mode: 'time', side: true }] }])
    click(button('Knee conditioning exercises'))
    click(host.querySelectorAll('.rehab-detail')[2])
    const sheet = useUI.getState().sheets.at(-1)
    const detail = document.createElement('div')
    const detailRoot = createRoot(detail)
    try {
      act(() => detailRoot.render(sheet.render(() => {})))
      expect([...detail.querySelectorAll('a[href*="orthoinfo.org"]')].map(a => a.pathname))
        .toEqual(['/bodypart/hip-thigh/hip-conditioning-program/', '/bodypart/kneelower-leg/knee-conditioning-program/'])
    } finally {
      act(() => { detailRoot.unmount(); useUI.getState().closeSheet(sheet.id) })
    }
    click(checkbox(3))
    click(checkbox(4))
    click(button('Add to my plan'))
    click(button('Hip practice1 exercise'))
    expect(useStore.getState().S.routines[0].ex.map(ex => ex.id)).toEqual(['90025', '90027'])
  })

  it('lists every source number and saves only the checked catalogue exercises', () => {
    openTopic([])
    expect(host.querySelectorAll('.rehab-row')).toHaveLength(18)
    expect(host.querySelectorAll('.rehab-row input')).toHaveLength(18)
    expect(button('Add to my plan').disabled).toBe(true)

    click(checkbox(7))
    click(checkbox(2))
    click(checkbox(13))
    click(checkbox(18))
    click(button('Add to my plan'))
    click(button('Back'))
    expect(checkbox(2).checked).toBe(true)
    expect(checkbox(7).checked).toBe(true)
    expect(checkbox(13).checked).toBe(true)
    expect(checkbox(18).checked).toBe(true)
    click(button('Add to my plan'))
    click(button('New routine4 exercises'))

    const [routine] = useStore.getState().S.routines
    expect(routine.ex).toMatchObject([
      { id: '1793', mode: 'time', side: true, prog: 'off' },
      { id: '8363', mode: 'reps', side: true, reps: 20, prog: 'off' },
      { id: '90003', mode: 'time', side: false, prog: 'off' },
      { id: '90011', mode: 'reps', side: true, prog: 'off' },
    ])
    expect(routine.ex).toHaveLength(4)
    expect(navigate).toHaveBeenCalledWith('/plan/r/' + routine.id)
  })

  it('skips an exercise already in the target and preserves that slot', () => {
    const existing = { id: '1793', mode: 'time', sets: 2, sec: 15, side: true }
    openTopic([{ id: 'shoulder-routine', name: 'Shoulder practice', ex: [existing] }])
    click(checkbox(2))
    click(button('Add to my plan'))
    expect(button('Shoulder practicealready in').disabled).toBe(true)
    click(button('Back'))
    click(checkbox(7))
    click(button('Add to my plan'))
    click(button('Shoulder practice1 exercise'))

    const [routine] = useStore.getState().S.routines
    expect(routine.ex).toHaveLength(2)
    expect(routine.ex[0]).toEqual(existing)
    expect(routine.ex[1].id).toBe('8363')
    expect(navigate).toHaveBeenCalledWith('/plan/r/shoulder-routine')
  })

  it('opens both guides and returns focus to the program in the hub', () => {
    openHub([])
    expect(host.querySelector('section[aria-label="AAOS · OrthoInfo"]')).not.toBeNull()
    expect(button('Shoulder and rotator cuff exercises')).toBeTruthy()
    click(button('Shoulder surgery exercises'))
    expect(host.querySelector('h3').textContent).toBe('Shoulder surgery exercises')
    expect(host.textContent).toContain('which exercises to do and when to start')
    click(host.querySelector('button[aria-label="Back"]'))
    expect(host.querySelector('h3').textContent).toBe('Rehab programs')
    expect(document.activeElement).toBe(button('Shoulder surgery exercises'))
  })

  it('fills the surgery guide, preserving the shared weighted exercise and bilateral tracking', () => {
    const pendulum = { id: '6438', mode: 'reps', reps: 8, side: true }
    const internalRotation = { id: '90011', mode: 'reps', reps: 12, weight: 1, side: true }
    openHub([{ id: 'shared-routine', name: 'Shared routine', ex: [pendulum, internalRotation] }])
    click(button('Shoulder surgery exercises'))
    expect(host.querySelectorAll('.rehab-row')).toHaveLength(14)
    expect(host.querySelectorAll('.rehab-row input')).toHaveLength(14)
    expect(checkbox(3).getAttribute('aria-label')).toBe('Stick-assisted shoulder external rotation')

    click(checkbox(1))
    click(checkbox(8))
    click(checkbox(9))
    click(checkbox(13))
    click(button('Add to my plan'))
    click(button('Shared routine2 exercises'))

    const [routine] = useStore.getState().S.routines
    expect(routine.ex).toHaveLength(4)
    expect(routine.ex.slice(0, 2)).toEqual([pendulum, internalRotation])
    expect(routine.ex.slice(2)).toMatchObject([
      { id: '90016', side: false, mode: 'reps', reps: 10, prog: 'off' },
      { id: '10126', side: true, mode: 'reps', prog: 'off' },
    ])
    expect(navigate).toHaveBeenCalledWith('/plan/r/shared-routine')
  })
})

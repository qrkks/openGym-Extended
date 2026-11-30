// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEF, useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { setNav } from '../lib/nav.js'
import ShoulderExercisesEntry from './ShoulderExercises.jsx'

const navigate = vi.fn()
let host, root
const button = name => [...host.querySelectorAll('button')].find(el => el.textContent.trim() === name)
const checkbox = number => [...host.querySelectorAll('.shoulder-row')][number - 1].querySelector('input')
const click = element => act(() => element.click())

function openTopic(routines) {
  useStore.setState({ S: { ...structuredClone(DEF), routines }, user: null })
  act(() => root.render(<ShoulderExercisesEntry />))
  click(button('Shoulder and rotator cuff exercisesAAOS · OrthoInfo'))
  const sheet = useUI.getState().sheets.at(-1)
  act(() => root.render(<div className="sheet">{sheet.render(() => useUI.getState().closeSheet(sheet.id))}</div>))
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

describe('AAOS shoulder exercise selection', () => {
  it('lists every source number and saves only the checked catalogue exercises', () => {
    openTopic([])
    expect(host.querySelectorAll('.shoulder-row')).toHaveLength(18)
    expect(host.querySelectorAll('.shoulder-row input')).toHaveLength(12)
    expect(checkbox(18)).toBeNull()
    expect(button('Add to my plan').disabled).toBe(true)

    click(checkbox(7))
    click(checkbox(2))
    click(button('Add to my plan'))
    click(button('Back'))
    expect(checkbox(2).checked).toBe(true)
    expect(checkbox(7).checked).toBe(true)
    click(button('Add to my plan'))
    click(button('New routine2 exercises'))

    const [routine] = useStore.getState().S.routines
    expect(routine.ex).toMatchObject([
      { id: '1793', mode: 'time', side: true, prog: 'off' },
      { id: '8363', mode: 'reps', side: true, reps: 20, prog: 'off' },
    ])
    expect(routine.ex).toHaveLength(2)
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
})

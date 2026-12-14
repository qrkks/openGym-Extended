// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEF, useStore } from '../../../store/useStore.js'
import { useUI } from '../../../store/useUI.js'
import { setNav } from '../../../lib/nav.js'
import { RehabProgramsEntry } from './index.js'
import { todayISO } from '../../../lib/format.ts'
import { markAllSetsDone } from '../../../lib/backfill.js'
import { buildCompletedWorkout } from '../../../lib/finish-workout.ts'
import { hasStrengthWork, rehabSummary } from './activity.js'
import { exConfigSheet, repeatWorkout } from '../../../sheets.jsx'
import { EXIDX } from '../../../lib/exercises.ts'
import { planMenuItems } from '../../adapters/plan.js'
import { asRehabSlot, isRehabSlot } from './slots.js'

import { REHAB_SOURCES } from './rehab-programs.js'
import { selectedSlots } from './selection.js'
import { scheduledEntries } from '../../lib/workout-start.js'
import { trainingExercise, limbLabel, holdInterval } from './guide-view.js'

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

describe('one-off rehab from a guide', () => {
  const select = () => {
    openTopic([])
    act(() => useStore.getState().update(s => { s.weighIn = false }))
    expect(button('Start now').disabled).toBe(true)
    expect(host.querySelector('.rehab-frequency').textContent).toContain('AAOS: 5–6 days/week')
    expect(host.querySelector('.rehab-frequency').textContent).toContain('This week: 0 days')
    click(checkbox(7))
    click(checkbox(2))
  }

  it('starts in guide order without a routine and preserves an existing booking and rehab history', () => {
    select()
    const today = todayISO()
    act(() => useStore.getState().update(s => { s.scheduledWorkouts = { [today]: { id: 'booked', ex: [{ id: '0025' }] } } }))
    click(button('Start now'))
    const { active, routines, scheduledWorkouts } = useStore.getState().S
    expect(routines).toEqual([])
    expect(scheduledWorkouts[today].id).toBe('booked')
    expect(active.scheduledWorkoutId).toBeUndefined()
    expect(active.routineIds).toEqual([])
    expect(active.entries.map(e => e.id)).toEqual(['1793', '8363'])
    expect(active.entries.every(e => e.noProg && isRehabSlot(e.target))).toBe(true)
    expect(navigate).toHaveBeenCalledWith('/workout')
    const logged = structuredClone(active)
    logged.entries = markAllSetsDone(logged.entries)
    const workout = buildCompletedWorkout(logged)
    expect(hasStrengthWork(workout)).toBe(false)
    expect(rehabSummary([workout], today, today)).toMatchObject({ days: 1, exercises: 2 })
    act(() => {
      useStore.getState().update(s => { s.active = null })
      repeatWorkout(workout)
    })
    expect(useStore.getState().S.active.entries).toHaveLength(2)
    expect(useStore.getState().S.active.entries.every(e => e.noProg && isRehabSlot(e.target))).toBe(true)
  })

  it('carries the selection through the normal weigh-in and does not overwrite a newer session', () => {
    select()
    act(() => useStore.getState().update(s => { s.weighIn = true }))
    click(button('Start now'))
    const sheet = useUI.getState().sheets.at(-1)
    act(() => root.render(sheet.render(() => useUI.getState().closeSheet(sheet.id))))
    expect(useStore.getState().S.active).toBeFalsy()
    act(() => useStore.getState().update(s => { s.active = { id: 'watch', entries: [] } }))
    click(button('Start without weighing in'))
    expect(useStore.getState().S.active).toEqual({ id: 'watch', entries: [] })
  })

  it('adds to the live workout without changing the original strength entry or duplicating rehab', () => {
    select()
    const strength = { id: '1793', target: { id: '1793' }, sets: [{ w: 10, done: true }] }
    act(() => useStore.getState().update(s => { s.active = { id: 'current', entries: [strength], cur: 0 } }))
    click(button('Add to current workout'))
    const active = useStore.getState().S.active
    expect(active.id).toBe('current')
    expect(active.entries[0]).toEqual(strength)
    expect(active.entries).toHaveLength(3)
    expect(active.entries.slice(1).every(e => e.noProg && isRehabSlot(e.target))).toBe(true)
    expect(hasStrengthWork(active)).toBe(true)
    click(button('Add to current workout'))
    expect(useStore.getState().S.active.entries).toHaveLength(3)
  })

  it('schedules the selection directly without saving a routine and refuses an occupied day', () => {
    select()
    click(button('Schedule rehab'))
    const confirm = () => host.querySelector('.rehab-actions .primary')
    expect(host.querySelector('[data-datefield]').value).toBe(todayISO())
    click(confirm())
    const state = useStore.getState().S
    expect(state.routines).toEqual([])
    expect(state.active).toBeFalsy()
    expect(state.scheduledWorkouts[todayISO()].ex.map(e => e.id)).toEqual(['1793', '8363'])
    expect(confirm().disabled).toBe(true)
  })
})

describe('AAOS rehab programs', () => {
  it.each([
    ['Spine', 11, '90021', 5, 'reps', false],
    ['Hip', 9, '90025', 4, 'reps', true],
    ['Knee', 12, '90031', 12, 'reps', false],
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
      { id: '8363', mode: 'reps', side: false, reps: 8, prog: 'off' },
      { id: '90003', mode: 'reps', repHold: 10, side: false, prog: 'off' },
      { id: '90011', mode: 'reps', side: false, prog: 'off' },
    ])
    expect(routine.ex).toHaveLength(4)
    expect(routine.ex.every(cfg => isRehabSlot(cfg))).toBe(true)
    expect(routine.ex[0].extended.rehab.programId).toBe('shoulder-conditioning')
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
      { id: '90016', side: false, mode: 'reps', reps: 5, repHold: 5, prog: 'off' },
      { id: '10126', side: false, mode: 'reps', repHold: 5, prog: 'off' },
    ])
    expect(navigate).toHaveBeenCalledWith('/plan/r/shared-routine')
  })
})

describe('rehabilitation in an existing plan', () => {
  const cfg = { id: '0025', sets: 2, reps: 8, weight: 0, mode: 'reps', prog: 'off' }
  const routine = { id: 'one', name: 'Mixed workout', ex: [asRehabSlot(cfg), { ...cfg, id: '0098' }] }

  it('opens from Plan, counts only marked slots and links back to the routine', () => {
    const marked = { id: cfg.id, target: asRehabSlot(cfg), noProg: true }
    const workouts = [
      { id: 'a', d: '2026-10-01', entries: [marked, { id: '0098', target: cfg }] },
      { id: 'b', d: '2026-10-02', entries: [{ id: cfg.id, noProg: true }] },
    ]
    useStore.setState({ S: { ...structuredClone(DEF), routines: [routine], workouts } })
    act(() => planMenuItems().find(x => x.label === 'Rehab programs').onClick())
    const sheet = useUI.getState().sheets.at(-1)
    act(() => root.render(sheet.render(() => useUI.getState().closeSheet(sheet.id))))
    expect(host.textContent).toContain('Your routines')
    expect(host.textContent).toContain('Recent workouts')
    expect(host.querySelectorAll('.rehab-program .ss')).toHaveLength(2)
    const plan = host.querySelector('.rehab-program')
    expect(plan.textContent).toContain('1 exercise')
    click(plan)
    expect(navigate).toHaveBeenCalledWith('/plan/r/one')
  })

  it('opts an existing exercise in and out through the editor and keeps its mark on a normal save', () => {
    useStore.setState({ S: { ...structuredClone(DEF), routines: [routine] } })
    const edit = (before, toggle) => {
      const save = vi.fn()
      exConfigSheet(EXIDX[cfg.id], before, save, null, routine, null, null, undefined, { backups: true })
      const sheet = useUI.getState().sheets.at(-1)
      act(() => root.render(<div key={sheet.id}>{sheet.render(() => useUI.getState().closeSheet(sheet.id))}</div>))
      const field = host.querySelector('[role="switch"][aria-label="rehab"]')
      expect(field.getAttribute('aria-checked')).toBe(String(isRehabSlot(before)))
      if (toggle) click(field)
      click(button('Save'))
      return { ...save.mock.calls[0][0], id: cfg.id }
    }
    const added = edit(cfg, true)
    expect(isRehabSlot(added)).toBe(true)
    expect(added.prog).toBe('off')
    const saved = edit(added, false)
    expect(isRehabSlot(saved)).toBe(true)
    expect(edit(saved, true).extended).toBeUndefined()
  })
})

it('keeps guide doses and side rules when building every AAOS session', () => {
  const state = structuredClone(DEF)
  let count = 0
  for (const program of REHAB_SOURCES[0].regions.flatMap(r => r.programs)) {
    const items = program.groups.flatMap(g => g.items)
    const ex = selectedSlots(items, program.id, state)
    const entries = scheduledEntries(state, { ex })
    expect(entries).toHaveLength(items.length)
    entries.forEach(({ target, sets, noProg }, i) => {
      const item = items[i]
      const both = item.tracking === 'both'
      expect(noProg).toBe(true)
      expect(target).toMatchObject({ id: item.id, mode: item.mode, side: both, sets: item.sets })
      expect(holdInterval(target)).toBe(item.holdBack)
      expect(target.repHold || 0).toBe(item.repHold || 0)
      if (item.mode === 'time') expect(target.sec).toBe(item.sec)
      else expect(target.reps).toBe(item.reps * (both ? 2 : 1))
      expect(sets).toHaveLength(item.sets * (both && item.mode === 'time' ? 2 : 1))
      sets.forEach((row, index) => {
        if (item.mode === 'time') {
          expect(row.sec).toBe(item.sec)
          expect(row.side).toBe(both ? (index % 2 ? 'R' : 'L') : undefined)
        } else if (both) {
          expect(row.sides.L.r).toBe(item.reps)
          expect(row.sides.R.r).toBe(item.reps)
        } else {
          expect(row.sides).toBeUndefined()
          expect(row.r).toBe(item.reps)
        }
      })
      count++
    })
  }
  expect(count).toBe(64)
})

it('keeps an edited hold and a named side through completion, with rehab-only stills', () => {
  openTopic([])
  act(() => useStore.getState().update(s => { s.weighIn = false }))
  click(checkbox(6))
  const side = host.querySelector('.rehab-options select')
  act(() => {
    side.value = 'left'
    side.dispatchEvent(new Event('change', { bubbles: true }))
  })
  const hold = [...host.querySelectorAll('.rehab-options input')].at(-1)
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(hold, '7')
    hold.dispatchEvent(new Event('input', { bubbles: true }))
  })
  click(button('Start now'))
  const logged = structuredClone(useStore.getState().S.active)
  logged.entries = markAllSetsDone(logged.entries)
  const { target } = buildCompletedWorkout(logged).entries[0]
  expect(target).toMatchObject({ repHold: 7, side: false })
  expect(limbLabel(target)).toBe('Left side')
  const ex = EXIDX['0988']
  expect(trainingExercise(ex, target).img).toBe('rehab-0988.webp')
  expect(trainingExercise(ex, { id: ex.id })).toBe(ex)
})

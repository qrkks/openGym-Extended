// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, it, expect, vi } from 'vitest'
import Workout from '../../../views/Workout.jsx'
import { useStore, DEF } from '../../../store/useStore.js'
import { useUI } from '../../../store/useUI.js'
import { buildCompletedWorkout } from '../../../lib/finish-workout.ts'
import { buildSessionEntries } from '../../../lib/session-start.js'
import { reports, setReport } from './records.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
const id = '0025'
const routine = { id: 's', name: 'Strength', ex: [{ id, sets: 1, reps: 8, weight: 40, prog: 'linear' }] }
const active = () => useStore.getState().S.active
const click = el => act(() => el.click())
let host, root, sheet, sheetRoot
const button = name => [...sheet.querySelectorAll('button')].find(el => el.textContent.trim() === name)
function showSheet() {
  const item = useUI.getState().sheets.at(-1)
  act(() => sheetRoot.render(<div key={item.id}>{item.render(() => useUI.getState().closeSheet(item.id))}</div>))
}

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  useUI.setState({ sheets: [], toastMsg: '', timer: null, work: null })
  host = document.body.appendChild(document.createElement('div'))
  sheet = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
  sheetRoot = createRoot(sheet)
})
afterEach(() => {
  act(() => { root.unmount(); sheetRoot.unmount(); useUI.getState().closeAll() })
  host.remove()
  sheet.remove()
  vi.clearAllTimers()
  vi.useRealTimers()
})

function renderWorkout(workouts) {
  const S = { ...structuredClone(DEF), routines: [routine], workouts }
  S.active = { id: 'today', d: '2026-12-12', start: Date.now(), name: 'Strength', routineIds: ['s'], cur: 0,
    entries: buildSessionEntries(S, routine).map(e => ({ ...e, rid: 's' })) }
  useStore.setState({ S, user: null })
  act(() => root.render(<MemoryRouter><Workout /></MemoryRouter>))
}

it('logs, revises and removes a report from the workout without changing the sets', () => {
  renderWorkout([])
  const rows = structuredClone(active().entries[0].sets)
  click(host.querySelector('button[title="Pain log"]'))
  showSheet()
  expect(button('Save').disabled).toBe(true)
  click(button('4'))
  click(button('Shoulder'))
  expect(button('Save').disabled).toBe(true)
  click(button('Left'))
  click(button('Save'))
  expect(reports(active())).toEqual([{ exerciseId: id, score: 4, area: 'shoulder', side: 'left' }])
  expect(active().entries[0].sets).toEqual(rows)
  const notice = () => host.querySelector('button.progline.warn')
  expect(notice().textContent).toContain('Shoulder · Left · 4/10')
  click(notice())
  showSheet()
  click(button('0'))
  click(button('Save'))
  expect(notice().textContent).toContain('No pain')
  click(notice())
  showSheet()
  click(button('Remove'))
  expect(active().extended).toBeUndefined()
  expect(notice()).toBeNull()
})

it('explains the hold and shows previous reports without copying them to today', () => {
  const w = buildCompletedWorkout({ id: 'old', d: '2026-12-10', start: 1, routineIds: ['s'],
    entries: [{ id, rid: 's', sets: [{ w: 40, r: 8, done: true }] }] })
  setReport(w, id, { score: 5, area: 'elbow', side: 'right' })
  renderWorkout([w])
  const notice = host.querySelector('button.progline.warn')
  expect(notice.textContent).toContain('Automatic progression paused')
  click(notice)
  showSheet()
  expect(sheet.textContent).toContain('Elbow · Right · 5/10')
  expect(button('Save').disabled).toBe(true)
  expect(reports(active())).toEqual([])
})

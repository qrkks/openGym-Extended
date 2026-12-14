// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, it, expect } from 'vitest'
import { DEF, useStore } from '../../../store/useStore.js'
import { useUI } from '../../../store/useUI.js'
import { todayISO, fmtDate } from '../../../lib/format.ts'
import { buildCompletedWorkout } from '../../../lib/finish-workout.ts'
import { scheduledEntries } from '../../adapters/sheets.js'
import { withScheduledWorkout, pendingScheduledWorkout } from '../../lib/scheduled-workouts.js'
import { mergeStates } from '../../../lib/sync-merge.ts'
import { asRehabSlot } from './slots.js'
import { RehabPlan, scheduleRehab } from './RehabPlan.jsx'
import { rehabSummary, rehabCalendar } from './activity.js'
import HomeCalendar from '../../components/HomeCalendar.jsx'
import History from '../../../views/History.jsx'
import Plan from '../../../views/Plan.jsx'

const today = todayISO()
const strength = { id: '0025', sets: 1, reps: 8, weight: 45 }
const rehab = asRehabSlot({ id: '90007', sets: 1, reps: 6, weight: 0, sg: 3 })
const entry = cfg => ({ id: cfg.id, target: cfg, sets: [{ w: cfg.weight, r: cfg.reps, done: true }] })
const workout = (name, ex) => buildCompletedWorkout({
  id: name, name, d: today, start: Date.now() - 60000, entries: ex.map(entry),
})
const state = () => ({ ...structuredClone(DEF), week: {}, dayPlan: {}, workouts: [], active: null, weighIn: false,
  routines: [{ id: 'mixed', name: 'Mixed', ex: structuredClone([strength, rehab]) }] })
const click = el => act(() => el.click())
let root, host
const button = text => [...host.querySelectorAll('button')].find(b => b.textContent.trim() === text)
const render = el => act(() => root.render(<MemoryRouter>{el}</MemoryRouter>))
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  localStorage.clear()
  useStore.setState({ S: state(), user: null })
  host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
})
afterEach(() => {
  act(() => { root.unmount(); useUI.getState().closeAll() })
  host.remove()
})

it('schedules just the marked exercises from Plan and starts them through the workout builder', () => {
  render(<Plan />)
  click(button('Rehab'))
  expect(localStorage.getItem('gym_plan_view')).toBe('rehab')
  expect(button('Start full routine')).toBeTruthy()
  click(button('Schedule rehab'))
  click(button('Schedule for ' + fmtDate(today, true)))
  const S = useStore.getState().S
  const plan = pendingScheduledWorkout(S, today)
  expect(plan.ex.map(c => c.id)).toEqual([rehab.id])
  expect(plan.ex[0].sg).toBeUndefined()
  expect(S.routines[0].ex).toHaveLength(2)
  expect(S.dayPlan).toEqual({})
  expect(scheduledEntries(S, plan)[0]).toMatchObject({ noProg: true, sets: [{ w: 0, r: 6 }] })
  click(button('Start workout'))
  expect(useStore.getState().S.active).toMatchObject({ scheduledWorkoutId: plan.id, entries: [{ id: rehab.id, noProg: true }] })
})

it('keeps a dated snapshot, respects an occupied date and a later synced removal', () => {
  const S = state()
  expect(scheduleRehab(S, '2000-01-01', 'mixed')).toBe(false)
  expect(scheduleRehab(S, today, 'mixed')).toBe(true)
  const saved = S.scheduledWorkouts[today]
  S.routines[0].ex[1].reps = 12
  expect(saved.ex[0].reps).toBe(6)
  expect(scheduleRehab(S, today, 'mixed')).toBe(false)
  expect(S.scheduledWorkouts[today]).toBe(saved)
  const peer = structuredClone(S)
  peer.scheduledWorkouts = withScheduledWorkout(peer.scheduledWorkouts, today, null)
  expect(pendingScheduledWorkout(mergeStates(S, peer), today)).toBeNull()
  S.scheduledWorkouts = withScheduledWorkout({}, today, { id: 'other', ex: [strength] })
  expect(scheduleRehab(S, today, 'mixed')).toBe(false)
  expect(S.scheduledWorkouts[today].id).toBe('other')
})

it('keeps an active workout intact and exposes the guide without routines', () => {
  useStore.setState({ S: { ...state(), active: { id: 'live' } } })
  render(<RehabPlan />)
  expect(button('Start full routine')).toBeFalsy()
  act(() => useStore.setState({ S: { ...state(), routines: [] } }))
  click(button('Rehab programs'))
  expect(useUI.getState().sheets).toHaveLength(1)
})

it('marks both weekly plans and one-offs, then uses saved targets after the routine changes', () => {
  const S = state()
  const status = rehabCalendar([], S.routines)
  expect(status(today, ['mixed'])).toBe('planned')
  expect(status(today, [])).toBe('')
  scheduleRehab(S, today, 'mixed')
  const calendar = s => <HomeCalendar today={today} state={s} activities={[]} onDay={() => {}} />
  render(calendar(S))
  expect(host.querySelector('.rehab-mark.planned')).toBeTruthy()
  const w = workout('Finished', [strength, rehab])
  render(calendar({ ...state(), routines: [], workouts: [w] }))
  expect(host.querySelector('button[aria-current="date"]').getAttribute('aria-label')).toContain('Rehab logged')
  click(button('Month view'))
  expect(host.querySelector('.home-month .rehab-mark.done')).toBeTruthy()
})

it('shows mixed sessions in both filters and once in all, without inferring rehab from progression off', () => {
  const workouts = [workout('Both', [strength, rehab]), workout('Only rehab', [rehab]), workout('Ordinary', [{ ...strength, prog: 'off' }])]
  useStore.setState({ S: { ...state(), workouts } })
  render(<History />)
  const names = () => [...host.querySelectorAll('.list .item .tt')].map(el => el.textContent).sort()
  expect(names()).toEqual(['Both', 'Only rehab', 'Ordinary'])
  click(button('Rehab'))
  expect(names()).toEqual(['Both', 'Only rehab'])
  click(button('Strength training'))
  expect(names()).toEqual(['Both', 'Ordinary'])
  expect(rehabSummary(workouts, today, today)).toMatchObject({ days: 1, exercises: 2 })
})

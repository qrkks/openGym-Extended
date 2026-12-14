// @vitest-environment happy-dom
// Home week strip reflects logged activities (blue) and recovery sessions (teal), matching the month calendar.
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useStore } from '../store/useStore.js'
import { isoOf, weekDayOffset } from '../lib/format.ts'
import Home from './Home.jsx'

vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }))
vi.mock('../sheets.jsx', () => ({
  starterPlanSheet: vi.fn(), bwSheet: vi.fn(), goalSheet: vi.fn(), dayOverrideSheet: vi.fn(),
  calendarSheet: vi.fn(), startFlow: vi.fn(), bwDeltaColor: () => '', weighInsSheet: vi.fn(),
}))

let host, root
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); host.remove() })

const weekDates = () => {
  const today = new Date()
  const start = new Date(today)
  start.setDate(today.getDate() - weekDayOffset(today.getDay(), 1))
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    return isoOf(d)
  })
}

const routines = [{ id: 'A', name: 'Push', ex: [] }]
const mountWith = patch => {
  useStore.setState(s => ({
    S: {
      ...s.S,
      routines,
      workouts: [],
      activities: {},
      recoverySessions: {},
      dayNotes: {},
      bodyweight: [],
      dayPlan: {},
      week: {},
      active: null,
      queue: null,
      rotation: null,
      scheduleMode: null,
      weekStart: 1,
      ...patch,
    },
    user: null,
  }))
  act(() => root.render(<Home />))
}

const mark = (idx, selector) => host.querySelectorAll('.week .wday')[idx]?.querySelector(selector)

describe('Home week strip dots for activities and recovery sessions', () => {
  it('shows sport (blue) and recov (teal) dots and keeps simultaneous activities visible', () => {
    const [mon, tue, wed, thu, fri, sat, sun] = weekDates()
    mountWith({
      week: { 1: ['A'], 2: ['A'], 5: ['A'] }, // Mon, Tue, Fri planned
      workouts: [{ id: 'w1', d: mon, start: Date.now(), name: 'Push', routineIds: ['A'], entries: [] }],
      activities: {
        a1: { d: wed, sport: 'ruck', min: 65, packKg: 10.886, _ts: 1 },
        // Monday has both a workout and an activity.
        a2: { d: mon, sport: 'ruck', min: 30, _ts: 1 },
      },
      recoverySessions: {
        r1: { d: fri, kind: 'walk', min: 40, _ts: 1 },
        // Wednesday has both an activity and recovery.
        r2: { d: wed, kind: 'walk', min: 20, _ts: 1 },
        r3: { d: sat, kind: 'walk', min: 30, _ts: 1 },
      },
      dayNotes: { [thu]: { tag: 'rest', _ts: 1 } },
    })

    expect(mark(0, '.dot.done.workout-mark')).toBeTruthy()
    expect(mark(0, '.sport-mark.done')).toBeTruthy()
    expect(mark(1, '.dot.plan')).toBeTruthy()
    expect(mark(2, '.sport-mark.done')).toBeTruthy()
    expect(mark(2, '.recovery-mark.done')).toBeTruthy()
    expect(mark(3, '.dot.noted')).toBeTruthy()
    expect(mark(4, '.dot.plan')).toBeTruthy()
    expect(mark(4, '.recovery-mark.done')).toBeTruthy()
    expect(mark(5, '.recovery-mark.done')).toBeTruthy()
    expect(mark(6, '.dot')?.className).toBe('dot')
    void sun
  })

  it('defines matching CSS dot colors for sport and recov', () => {
    const css = readFileSync(resolve(import.meta.dirname, '../index.css'), 'utf8')
    expect(css).toMatch(/\.sport-mark\{--mark-color:var\(--blue\)/)
    expect(css).toMatch(/\.recovery-mark\{--mark-color:var\(--teal\)/)
  })
})

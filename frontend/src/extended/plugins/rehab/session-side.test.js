import { describe, expect, it } from 'vitest'
import { changeSessionSide, sessionSide } from './session-side.js'
import { asRehabSlot } from './slots.js'
import { makeSideSet, toggleSide } from '../../../lib/workout-model.ts'
import { buildCompletedWorkout } from '../../../lib/finish-workout.ts'

const entry = () => ({
  id: '6438',
  target: asRehabSlot({ id: '6438', mode: 'reps', reps: 20, side: true }, 'shoulder-conditioning'),
  sets: [makeSideSet({ w: 0, r: 20 })],
})

describe('one exercise, one session', () => {
  it('saves partial work even without changing the side setting', () => {
    const e = entry()
    e.sets[0] = toggleSide(e.sets[0], 'R')
    const workout = buildCompletedWorkout({ id: 'a', start: Date.now(), entries: [e] })
    expect(workout.entries[0].sets[0].sides).toMatchObject({ R: { done: true }, L: { done: false } })
  })
  it('keeps the completed side and restores only the missing side as open', () => {
    const e = entry()
    e.sets[0].sides.R.r = 8
    e.sets[0] = toggleSide(e.sets[0], 'R')
    expect(changeSessionSide(e, 'left')).toBeNull()
    const right = changeSessionSide(e, 'right')
    expect(right.target.reps).toBe(10)
    expect(right.sets[0]).toMatchObject({ done: true, r: 8 })
    expect(changeSessionSide(right, 'left')).toBeNull()
    const both = changeSessionSide(right, 'both')
    expect(both.target.reps).toBe(20)
    expect(both.sets[0].sides).toMatchObject({ L: { r: 10, done: false }, R: { r: 8, done: true } })
    expect(e.target.side).toBe(true)
  })
  it('switches before logging and preserves timed rows in left/right order', () => {
    const e = entry()
    e.target = { ...e.target, mode: 'time', side: false, sec: 30 }
    e.sets = [{ sec: 30, done: false }, { sec: 25, done: false }]
    const right = changeSessionSide(changeSessionSide(e, 'left'), 'right')
    const both = changeSessionSide(right, 'both')
    expect(both.sets.map(row => row.side)).toEqual(['L', 'R', 'L', 'R'])
    expect(changeSessionSide(both, 'right').sets).toEqual(e.sets)
  })
  it('excludes ordinary exercise slots and combined movements', () => {
    expect(sessionSide({ id: '6438', target: { side: true, mode: 'reps' } })).toBeNull()
    expect(sessionSide({ id: '90003', target: asRehabSlot({ id: '90003', mode: 'reps' }, 'shoulder-conditioning') })).toBeNull()
  })
})

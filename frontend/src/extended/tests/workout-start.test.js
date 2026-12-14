import { describe, expect, it } from 'vitest'
import { applyStartDetails, resolveStart, scheduledStart, startLocation } from '../lib/workout-start.js'

const today = '2026-12-14'
const plan = { id: 'p1', name: 'Evening', workoutLocation: 'home', ex: [{ id: '0025' }] }
const state = { scheduledWorkouts: { [today]: plan }, workouts: [] }
const { scheduled } = scheduledStart(state, today, today)

describe('scheduled workout selection across check-in and weigh-in', () => {
  it('carries the date and ID and uses the current version of that plan', () => {
    expect(scheduled).toEqual({ iso: today, id: plan.id })
    const edited = { ...plan, name: 'Edited' }
    const current = { scheduledWorkouts: { [today]: edited } }
    expect(resolveStart(current, scheduled, today).plan).toBe(edited)
  })

  it.each([
    ['midnight', state, '2026-12-15'],
    ['removal', { scheduledWorkouts: {} }, today],
    ['replacement', { scheduledWorkouts: { [today]: { ...plan, id: 'p2' } } }, today],
    ['completion', { ...state, workouts: [{ scheduledWorkoutId: plan.id, entries: plan.ex }] }, today],
  ])('rejects a stale selection after %s', (_, current, day) => {
    expect(resolveStart(current, scheduled, day)).toEqual({ error: 'The scheduled workout is no longer available.' })
  })

  it('protects an active workout before and after the prompt and leaves regular starts to the host', () => {
    const busy = { ...state, active: { id: 'other' } }
    expect(scheduledStart(busy, today, today).error).toBe('Finish the current workout first.')
    expect(resolveStart(busy, scheduled, today)).toEqual(scheduledStart(busy, today, today))
    expect(resolveStart(busy, null, today)).toEqual({ plan: null })
  })

  it('preserves the scheduled identity while an explicit location wins', () => {
    const current = { ...state, active: { routineIds: [] } }
    expect(startLocation(current, [], { scheduled })).toBe('home')
    expect(startLocation(current, [], { scheduled, location: 'gym' })).toBe('gym')
    applyStartDetails(current, plan, 'gym')
    expect(current.active).toMatchObject({ name: plan.name, scheduledWorkoutId: plan.id, workoutLocation: 'gym' })
    expect(current.lastWorkoutLocation).toBe('gym')
  })

  it('does not replace the remembered location for a mixed-location routine selection', () => {
    const current = { active: { routineIds: ['a', 'b'], name: 'Combined' }, lastWorkoutLocation: 'home',
      routines: [{ id: 'a', workoutLocation: 'home' }, { id: 'b', workoutLocation: 'gym' }] }
    applyStartDetails(current, null, null)
    expect(current.active).toMatchObject({ name: 'Combined', workoutLocation: 'unspecified' })
    expect(current.active).not.toHaveProperty('scheduledWorkoutId')
    expect(current.lastWorkoutLocation).toBe('home')
  })
})

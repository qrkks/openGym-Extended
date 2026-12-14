import { buildCombinedEntries } from '../../lib/session-merge.js'
import { buildPlannedEntry } from '../../lib/session-start.js'
import { isKnownWorkoutLocation, plannedWorkoutLocation, setActiveWorkoutLocation } from '../../lib/workout-location.js'
import { pendingScheduledWorkout, scheduledWorkoutOf } from './scheduled-workouts.js'

export const scheduledEntries = (state, plan) =>
  plan.ex.map(cfg => ({ id: cfg.id, ...buildPlannedEntry(state, cfg, null, { noProg: true }) }))

// Carry only the identity across the check-in and weigh-in. An edit, sync or
// another start can invalidate the original selection before either returns.
export function scheduledStart(state, iso, today) {
  if (state.active) return { error: 'Finish the current workout first.' }
  const plan = iso === today && pendingScheduledWorkout(state, iso)
  return plan ? { scheduled: { iso, id: plan.id } } : null
}

export function resolveStart(state, scheduled, today, oneOff = null) {
  if (oneOff) return state.active ? { error: 'Finish the current workout first.' } : { plan: oneOff }
  if (!scheduled) return { plan: null }
  const plan = scheduled.iso === today && pendingScheduledWorkout(state, today)
  if (!plan || plan.id !== scheduled.id) return { error: 'The scheduled workout is no longer available.' }
  if (state.active) return { error: 'Finish the current workout first.' }
  return { plan }
}

export function startEntries(state, routineIds, plan) {
  return plan
    ? { routineIds: [], routines: [], entries: scheduledEntries(state, plan) }
    : buildCombinedEntries(state, routineIds)
}

export function startLocation(state, routineIds, opts) {
  const plan = opts.scheduled && scheduledWorkoutOf(state, opts.scheduled.iso)
  return opts.location ?? plannedWorkoutLocation(state, routineIds, plan)
}

export function applyStartDetails(state, plan, location) {
  if (plan) {
    state.active.name = plan.name
    if (plan.id) state.active.scheduledWorkoutId = plan.id
  }
  const value = location ?? plannedWorkoutLocation(state, state.active.routineIds, plan) ?? state.lastWorkoutLocation
  setActiveWorkoutLocation(state, value, location != null || isKnownWorkoutLocation(value))
}

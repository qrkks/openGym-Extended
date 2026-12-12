import { workoutDay } from '../../../lib/history.js'
import { isRehabSlot } from './slots.js'

// The saved target, not today's routine, determines what was actually logged.
export const rehabSlots = routine => (routine?.ex || []).filter(cfg => isRehabSlot(cfg))
export const hasRehab = routine => !!routine?.ex?.some(cfg => isRehabSlot(cfg))
export const isRehabEntry = entry => isRehabSlot(entry?.target, entry?.id)
export const hasRehabWork = workout => !!workout?.entries?.some(isRehabEntry)
export const hasStrengthWork = workout => !workout?.entries?.length || workout.entries.some(e => !isRehabEntry(e))

export function rehabCalendar(workouts, routines) {
  const days = new Set((workouts || []).filter(hasRehabWork).map(workoutDay))
  const plans = new Set((routines || []).filter(hasRehab).map(r => r.id))
  return (iso, ids, extra) => days.has(iso) ? 'done'
    : hasRehab(extra) || ids.some(id => plans.has(id)) ? 'planned' : ''
}

export function rehabSummary(workouts, from, to) {
  const history = []
  const days = new Set()
  let exercises = 0
  for (const workout of workouts || []) {
    const count = workout.entries?.filter(isRehabEntry).length || 0
    if (!count) continue
    const d = workoutDay(workout)
    if (!d || d < from || d > to) continue
    days.add(d)
    exercises += count
    history.push({ workout, count, d })
  }
  return { days: days.size, exercises, history: history.reverse() }
}

import { pickedExerciseConfig } from '../../../lib/history.ts'
import { todayISO, uid } from '../../../lib/format.ts'
import { scheduledWorkoutOf, withScheduledWorkout } from '../../lib/scheduled-workouts.js'
import { asRehabSlot } from './slots.js'

export function selectedSlots(items, programId, state) {
  return items.filter(item => !state.exMerged?.[item.id]?.into).map(({ id, mode, side = true }) => {
    const cfg = pickedExerciseConfig(id, mode, state)
    const reps = side && mode === 'reps' && !cfg.side ? { reps: cfg.reps * 2 } : {}
    return asRehabSlot({ id, ...cfg, ...reps, side }, programId)
  })
}

// The routine picker and the guide share one dated slot. Check it again at commit time.
export function scheduleSelection(state, iso, name, slots, today = todayISO()) {
  if (!slots.length || !iso || iso < today || scheduledWorkoutOf(state, iso)) return false
  const ex = slots.map(({ sg, sgName, sgCircuit, sgRest, ...cfg }) => structuredClone(cfg))
  state.scheduledWorkouts = withScheduledWorkout(state.scheduledWorkouts, iso, { id: uid(), name, ex })
  return true
}

import { pickedExerciseConfig } from '../../../lib/history.ts'
import { todayISO, uid } from '../../../lib/format.ts'
import { scheduledWorkoutOf, withScheduledWorkout } from '../../lib/scheduled-workouts.js'
import { asRehabSlot } from './slots.js'

export function selectedSlots(items, programId, state) {
  return items.filter(item => !state.exMerged?.[item.id]?.into).map(item => {
    const { id, mode, sets, reps, sec, tracking, repHold, restSec } = item
    const cfg = pickedExerciseConfig(id, mode, state)
    const side = tracking === 'both'
    const dose = mode === 'time' ? { sec } : { reps: reps * (side ? 2 : 1) }
    const slot = asRehabSlot({ ...cfg, id, mode, sets, side, ...dose,
      ...(repHold ? { repHold } : {}), ...(restSec ? { restSec } : {}) }, programId)
    if (tracking === 'left' || tracking === 'right') slot.extended.rehab.limb = tracking
    if (item.goal) slot.extended.rehab.goal = item.goal
    if (item.holdBack && repHold) slot.extended.rehab.holdBack = item.holdBack
    return slot
  })
}

// The routine picker and the guide share one dated slot. Check it again at commit time.
export function scheduleSelection(state, iso, name, slots, today = todayISO()) {
  if (!slots.length || !iso || iso < today || scheduledWorkoutOf(state, iso)) return false
  const ex = slots.map(({ sg, sgName, sgCircuit, sgRest, ...cfg }) => structuredClone(cfg))
  state.scheduledWorkouts = withScheduledWorkout(state.scheduledWorkouts, iso, { id: uid(), name, ex })
  return true
}

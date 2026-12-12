import { buildPlannedEntry } from '../../lib/session-start.js'
import { datedActivitiesOn, plannedSportsOn } from '../lib/dated-activity-plan.js'

export { DayAssignSports, openDatedActivitySheet, openScheduledWorkoutSheet, openPlannedActivityOptions } from '../sheets/ActivityPlanning.jsx'
export { DayOverrideSchedule, DayOverrideActivityLog } from '../sheets/DayOverrideActivities.jsx'
export { scheduledWorkoutOf, pendingScheduledWorkout } from '../lib/scheduled-workouts.js'

export function calendarActivityStatus(state, iso, recDays, actDays) {
  return {
    rec: recDays.has(iso) ? 'done' : datedActivitiesOn(state, iso, 'recovery').length ? 'planned' : '',
    act: actDays.has(iso) ? 'done' : plannedSportsOn(state, iso).length ? 'planned' : '',
  }
}

export const scheduledEntries = (state, plan) =>
  plan.ex.map(cfg => ({ id: cfg.id, ...buildPlannedEntry(state, cfg, null, { noProg: true }) }))

export { rehabGuidesFor } from '../plugins/rehab/rehab-programs.js'
export { RehabSlot as TrainingSlotFields } from '../plugins/rehab/RehabSlot.jsx'
export { rehabCalendar } from '../plugins/rehab/activity.js'

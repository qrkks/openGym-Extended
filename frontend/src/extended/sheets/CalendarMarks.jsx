import { useMemo } from 'react'
import { t } from '../../lib/i18n.js'
import { activityDays } from '../../lib/activities.js'
import { recoveryDays } from '../../lib/recovery-sessions.js'
import { WORKOUT_LOCATION_LABELS, workoutLocationsByDay } from '../../lib/workout-location.js'
import { WorkoutLocationLegend } from '../../components/WorkoutLocation.jsx'
import { scheduledWorkoutOf } from '../lib/scheduled-workouts.js'
import { datedActivitiesOn, plannedSportsOn } from '../lib/dated-activity-plan.js'
import { rehabCalendar } from '../plugins/rehab/activity.js'

// Index the history once. The legend only reflects dates rendered in this month.
export function useCalendarMarks(state) {
  const locationsByDay = useMemo(() => workoutLocationsByDay(state.workouts), [state.workouts])
  const sports = useMemo(() => activityDays({ activities: state.activities }), [state.activities])
  const recovery = useMemo(() => recoveryDays({ recoverySessions: state.recoverySessions }), [state.recoverySessions])
  const rehabOn = useMemo(() => rehabCalendar(state.workouts, state.routines), [state.workouts, state.routines])
  return (iso, ids) => {
    const extra = scheduledWorkoutOf(state, iso)
    const locations = locationsByDay.get(iso) || []
    const act = sports.has(iso) ? 'done' : plannedSportsOn(state, iso).length ? 'planned' : ''
    const rec = recovery.has(iso) ? 'done' : datedActivitiesOn(state, iso, 'recovery').length ? 'planned' : ''
    const rehab = rehabOn(iso, ids, extra)
    const labels = [
      ...locations.map(location => t(WORKOUT_LOCATION_LABELS[location])),
      act && t(act === 'done' ? 'Sport logged' : 'Planned sport'),
      rec && t(rec === 'done' ? 'Recovery logged' : 'Planned recovery'),
      rehab && t(rehab === 'done' ? 'Rehab logged' : 'Planned rehab'),
    ]
    return { locations, act, rec, rehab, labels, trained: !!locations.length, planned: !!ids.length || !!extra }
  }
}

export function CalendarMarks({ day, dot, moved }) {
  const { locations, act, rec, rehab, trained } = day
  return <span className="wday-marks" aria-hidden="true">
    {locations.map((location, i) => <i key={location} className={'done workout-mark ' + location + (moved && i === 0 ? ' moved' : '')} />)}
    {(dot || (!trained && !act && !rec)) && <i className={dot} />}
    {act && <span className={'sport-mark ' + act} />}
    {rec && <span className={'recovery-mark ' + rec} />}
    {rehab && <span className={'rehab-mark ' + rehab} />}
  </span>
}

export function CalendarLegend({ days, children }) {
  return <div className="cal-legend">
    <WorkoutLocationLegend showUnspecified={days.some(day => day.locations.includes('unspecified'))} />
    {children}
    {days.some(day => day.rec === 'done') && <span><i style={{ background: 'var(--teal)' }} />{t('Recovery')}</span>}
    {days.some(day => day.act === 'done') && <span><i style={{ background: 'var(--blue)' }} />{t('Sport')}</span>}
    {days.some(day => day.act === 'planned') && <span><span className="sport-mark planned" />{t('Planned sport')}</span>}
    {days.some(day => day.rec === 'planned') && <span><span className="recovery-mark planned" />{t('Planned recovery')}</span>}
    {days.some(day => day.rehab === 'planned') && <span><span className="rehab-mark planned" />{t('Planned rehab')}</span>}
    {days.some(day => day.rehab === 'done') && <span><span className="rehab-mark done" />{t('Rehab logged')}</span>}
  </div>
}

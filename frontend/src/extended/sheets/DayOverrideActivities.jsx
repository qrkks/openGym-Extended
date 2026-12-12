import { t } from '../../lib/i18n.js'
import { exCount } from '../../lib/format.js'
import { tappable } from '../../lib/use-sheet-keyboard.js'
import { activitiesOn, SPORT_ICON, SPORT_LABEL } from '../../lib/activities.js'
import { recoveryOn, RECOVERY_ICON, RECOVERY_LABEL } from '../../lib/recovery-sessions.js'
import { datedActivitiesOn, plannedSportsOn } from '../lib/dated-activity-plan.js'
import { scheduledWorkoutOf, completedScheduledWorkout } from '../lib/scheduled-workouts.js'
import { activitySheet, ActivityRow } from '../../components/ActivitySheet.jsx'
import { recoverySheet, RecoveryRow } from '../../components/RecoverySheet.jsx'
import { Button, Row } from '../../components/ui.jsx'
import Icon from '../../components/Icon.jsx'
import { openRehabPlan } from '../plugins/rehab/RehabPlan.jsx'
import { hasRehab } from '../plugins/rehab/activity.js'

// The core day sheet hosts the workout planner. Extended owns its optional
// one-off workout, sport, and recovery schedule rows.
export function DayOverrideSchedule({
  state, iso, today, close, onOpenScheduledWorkout, onStartScheduledWorkout, onScheduleActivity,
}) {
  const scheduled = scheduledWorkoutOf(state, iso)
  const scheduledDone = completedScheduledWorkout(state, scheduled)
  return <>
    {(scheduled || iso >= today) && <div style={{ display: 'grid', gap: 8, marginBottom: 14 }}>
      {scheduled && <Row icon={hasRehab(scheduled) ? 'heart' : 'dumbbell'} title={scheduled.name} subtitle={exCount(scheduled.ex.length)}
        accessory="chevron" value={scheduledDone ? t('Done') : undefined} onClick={onOpenScheduledWorkout} />}
      {!scheduled && <Button variant="tinted" icon="plus" onClick={onOpenScheduledWorkout}>{t('Schedule a one-off workout')}</Button>}
      {scheduled && !scheduledDone && iso === today && <Button icon="play" variant="tinted"
        onClick={onStartScheduledWorkout}>{t('Start workout')}</Button>}
      {iso >= today && <>
        <Button variant="tinted" icon="figureRun" onClick={() => onScheduleActivity('sport')}>{t('Schedule sport')}</Button>
        <Button variant="tinted" icon="sparkles" onClick={() => onScheduleActivity('recovery')}>{t('Schedule recovery')}</Button>
        {!scheduled && <Button variant="tinted" icon="heart" onClick={() => { close?.(); openRehabPlan(iso) }}>{t('Schedule rehab')}</Button>}
      </>}
    </div>}
  </>
}

export function DayOverrideActivityLog({ state, iso, today, close, onPlannedActivityOptions }) {
  const recs = recoveryOn(state, iso)
  const acts = activitiesOn(state, iso)
  const pendingSports = plannedSportsOn(state, iso).filter(sport => !acts.some(a => a.sport === sport))
  const pendingRecovery = datedActivitiesOn(state, iso, 'recovery').filter(kind => !recs.some(r => r.kind === kind))
  return <>
    {/* Activities on this day: a run, a match. Logged by hand here too. */}
    {(acts.length > 0 || pendingSports.length > 0 || iso <= today) && <div className="day-note day-recov" style={{ marginBottom: 14 }}>
      {acts.map(a => <ActivityRow key={a.id} a={a} showDate={false} />)}
      {pendingSports.map(sport => <Row key={sport} icon={SPORT_ICON[sport]} title={t(SPORT_LABEL[sport])}
        subtitle={t(iso > today ? 'Planned sport' : 'Record completion')}
        accessory="chevron" onClick={iso > today
          ? () => onPlannedActivityOptions('sport', sport)
          : () => { close(); activitySheet({ day: iso, sport, planned: true }) }} />)}
      {iso <= today && <div className="item act-row" {...tappable(() => { close(); activitySheet({ day: iso }) })}>
        <span className="lrow-i act-i" aria-hidden="true"><Icon name="figureRun" /></span>
        <div className="grow"><div className="tt">{t('Log an activity')}</div><div className="ss">{t('A run, a ride, a match')}</div></div>
        <Icon name="plus" className="chev" />
      </div>}
    </div>}
    {/* Recovery sessions on this day, and a way to log one on a past day or today. */}
    {(recs.length > 0 || pendingRecovery.length > 0 || iso <= today) && <div className="day-note day-recov" style={{ marginBottom: 14 }}>
      {recs.map(r => <RecoveryRow key={r.id} r={r} showDate={false} />)}
      {pendingRecovery.map(kind => <Row key={kind} icon={RECOVERY_ICON[kind]} title={t(RECOVERY_LABEL[kind])}
        subtitle={t(iso > today ? 'Planned recovery' : 'Record completion')}
        accessory="chevron" onClick={iso > today
          ? () => onPlannedActivityOptions('recovery', kind)
          : () => { close(); recoverySheet({ day: iso, kind }) }} />)}
      {iso <= today && <div className="item rec-row" {...tappable(() => { close(); recoverySheet({ day: iso }) })}>
        <span className="lrow-i rec-i" aria-hidden="true"><Icon name="sparkles" /></span>
        <div className="grow"><div className="tt">{t('Log recovery')}</div><div className="ss">{t('Sauna, ice bath, massage, mobility')}</div></div>
        <Icon name="plus" className="chev" />
      </div>}
    </div>}
  </>
}

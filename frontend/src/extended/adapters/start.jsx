import { exCount } from '../../lib/format.ts'
import { t } from '../../lib/i18n.js'
import { Row } from '../../components/ui.jsx'
import { pendingScheduledWorkout } from '../lib/scheduled-workouts.js'
import { activitiesOn, SPORT_ICON, SPORT_LABEL } from '../../lib/activities.js'
import { datedActivitiesOn, plannedSportsOn } from '../lib/dated-activity-plan.js'
import { recoveryOn, RECOVERY_ICON, RECOVERY_LABEL } from '../../lib/recovery-sessions.js'
import { activitySheet } from '../../components/ActivitySheet.jsx'
import { recoverySheet } from '../../components/RecoverySheet.jsx'
import { openRehabPlan } from '../plugins/rehab/RehabPlan.jsx'
import { hasRehab } from '../plugins/rehab/activity.js'

export function startActivitySlots(st, today, close, onStartScheduled) {
  const scheduled = pendingScheduledWorkout(st, today)
  const loggedSports = activitiesOn(st, today)
  const loggedRecovery = recoveryOn(st, today)
  const sports = plannedSportsOn(st, today).filter(sport => !loggedSports.some(a => a.sport === sport))
  const recovery = datedActivitiesOn(st, today, 'recovery').filter(kind => !loggedRecovery.some(r => r.kind === kind))
  const logSport = sport => { close(); activitySheet({ day: today, sport }) }
  const logRecovery = kind => { close(); recoverySheet({ day: today, kind }) }
  return {
    todayRows: (scheduled || sports.length || recovery.length) ? <>
      {scheduled && <Row icon={hasRehab(scheduled) ? 'heart' : 'dumbbell'} title={scheduled.name} subtitle={exCount(scheduled.ex.length)}
        accessory="chevron" onClick={onStartScheduled} />}
      {sports.map(sport => <Row key={'sport-' + sport} icon={SPORT_ICON[sport]} iconClassName="act-i" title={t(SPORT_LABEL[sport])}
        subtitle={t('Record completion')} accessory="chevron" onClick={() => logSport(sport)} />)}
      {recovery.map(kind => <Row key={'recovery-' + kind} icon={RECOVERY_ICON[kind]} iconClassName="rec-i" title={t(RECOVERY_LABEL[kind])}
        subtitle={t('Record completion')} accessory="chevron" onClick={() => logRecovery(kind)} />)}
    </> : null,
    logRows: <>
      <Row icon="figureRun" iconClassName="act-i" title={t('Log an activity')} accessory="chevron" onClick={() => logSport()} />
      <Row icon="stretch" iconClassName="rec-i" title={t('Log recovery')} accessory="chevron" onClick={() => logRecovery()} />
      <Row icon="heart" title={t('Rehab')} accessory="chevron" onClick={() => { close(); openRehabPlan() }} />
    </>,
  }
}

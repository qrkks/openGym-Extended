import { useMemo } from 'react'
import { t, tn } from '../../lib/i18n.js'
import { exCount, fmtNum, weekKey } from '../../lib/format.ts'
import { activitiesOf, activityName, activityTotals, SPORT_ICON, SPORT_LABEL } from '../../lib/activities.js'
import { datedActivitiesOn, plannedSportsOn } from '../lib/dated-activity-plan.js'
import { recoveryOn, RECOVERY_ICON, RECOVERY_LABEL } from '../../lib/recovery-sessions.js'
import { sportProgress } from '../lib/sport-statistics.js'
import { scheduledWorkoutOf, completedScheduledWorkout } from '../lib/scheduled-workouts.js'
import { sessionClock, workoutTimeParts } from '../../lib/session-time.js'
import { Row } from '../../components/ui.jsx'
import CardHead from '../../components/CardHead.jsx'
import Icon from '../../components/Icon.jsx'
import { hasRehab } from '../plugins/rehab/activity.js'

export function useHomeActivityModel(state, selectedDay, today, weekStart) {
  const scheduled = scheduledWorkoutOf(state, selectedDay)
  const scheduledDone = completedScheduledWorkout(state, scheduled)
  const activities = useMemo(() => activitiesOf({ activities: state.activities }), [state.activities])
  const dayActivities = activities.filter(activity => activity.d === selectedDay)
  const pendingSports = plannedSportsOn(state, selectedDay).filter(sport =>
    !dayActivities.some(activity => activity.sport === sport))
  const hasSport = pendingSports.length > 0 || dayActivities.length > 0
  const dayRecovery = useMemo(() => recoveryOn({ recoverySessions: state.recoverySessions }, selectedDay),
    [state.recoverySessions, selectedDay])
  const pendingRecovery = datedActivitiesOn(state, selectedDay, 'recovery').filter(kind =>
    !dayRecovery.some(session => session.kind === kind))
  const hasRecovery = pendingRecovery.length > 0 || dayRecovery.length > 0
  const sport = useMemo(() => sportProgress(activities, today, weekStart),
    [activities, today, weekStart])
  const sportsByCount = useMemo(() => {
    const weekStartKey = weekKey(today, weekStart)
    const weeklyCounts = new Map()
    for (const { d, sport: kind } of activities) {
      if (d < weekStartKey || d > today) continue
      weeklyCounts.set(kind, (weeklyCounts.get(kind) ?? 0) + 1)
    }
    const totals = activityTotals({ activities: state.activities }, activities.at(-1)?.d ?? today, today)
    return totals.sports.sort((a, b) => b.n - a.n)
      .map(({ sport: kind, n }) => ({ sport: kind, n, weekly: weeklyCounts.get(kind) ?? 0 }))
  }, [activities, state.activities, today, weekStart])

  return {
    scheduled, scheduledDone, activities, dayActivities, pendingSports, hasSport,
    dayRecovery, pendingRecovery, hasRecovery, hasActivities: hasSport || hasRecovery, sport, sportsByCount,
  }
}

export function HomeScheduledWorkout({ scheduled, completed, isToday, activeScheduledId, WorkoutRow, onOpen, onStart }) {
  if (!scheduled || (isToday && activeScheduledId === scheduled.id)) return null
  const exerciseCount = exCount(scheduled.ex.length)
  const icon = hasRehab(scheduled) ? 'heart' : 'dumbbell'
  return <div className="home-scheduled-workout">
    {isToday && !completed ? <WorkoutRow className="home-one-off" onOpen={onOpen}
      action={<button type="button" className="tag acc home-day-action" onClick={onStart}>{t('Start')}</button>}>
      <span className="lrow-i"><Icon name={icon} /></span>
      <span className="grow"><span className="ttl">{scheduled.name}</span><span className="ss">{exerciseCount}</span></span>
    </WorkoutRow> : <Row icon={completed ? 'checkCircle' : icon} title={scheduled.name}
      subtitle={completed ? [...workoutTimeParts(completed), exerciseCount].join(' · ') : exerciseCount}
      value={t(completed ? 'Done' : 'Planned')} onClick={onOpen} />}
  </div>
}

export function HomeSelectedDayActivities({ view, selectedDay, today, onOpenDayMenu, onPlannedActivityOptions }) {
  const { pendingSports, dayActivities, dayRecovery, pendingRecovery, hasSport, hasRecovery } = view
  return <>
    {hasSport && <div className="home-sport-rows">
      {pendingSports.map(sport => <Row key={sport} icon={SPORT_ICON[sport]} title={t(SPORT_LABEL[sport])}
        subtitle={t(selectedDay >= today ? 'Planned sport' : 'Record completion')} accessory="chevron"
        onClick={selectedDay >= today ? () => onPlannedActivityOptions('sport', sport) : onOpenDayMenu} />)}
      {dayActivities.map(activity => <Row key={activity.id} icon={SPORT_ICON[activity.sport]} title={activityName(activity, t)}
        subtitle={[sessionClock(activity.at), t('{0} min', activity.min)].filter(Boolean).join(' · ')}
        value={t('Done')} onClick={onOpenDayMenu} />)}
    </div>}
    {hasRecovery && <div className="home-recovery-rows">
      {pendingRecovery.map(kind => <Row key={kind} icon={RECOVERY_ICON[kind]} title={t(RECOVERY_LABEL[kind])}
        subtitle={t(selectedDay >= today ? 'Planned recovery' : 'Record completion')} accessory="chevron"
        onClick={selectedDay >= today ? () => onPlannedActivityOptions('recovery', kind) : onOpenDayMenu} />)}
      {dayRecovery.map(session => <Row key={session.id} icon={RECOVERY_ICON[session.kind]} title={t(RECOVERY_LABEL[session.kind])}
        subtitle={[sessionClock(session.at), t('{0} min', session.min)].filter(Boolean).join(' · ')}
        value={t('Done')} onClick={onOpenDayMenu} />)}
    </div>}
  </>
}

export function HomeSportSummary({ sport, sportsByCount, motivation, onOpenStats }) {
  return <div className="card tap-host">
    <CardHead icon="figureRun" title={t('Sport')}
      sub={<>{tn('{0} sport session this week', '{0} sport sessions this week', sport.weekly)}{' · '}{tn('{0} sport session total', '{0} sport sessions total', sport.total)}</>}
      open={{ onClick: onOpenStats }}
      action={<Icon name="chevronRight" className="chev" />} />
    {sportsByCount.length > 0 && <dl className="home-sport-counts card-head-indent">
      {sportsByCount.map(({ sport: kind, n, weekly }) => <div key={kind}>
        <dt>{t(SPORT_LABEL[kind])}</dt>
        <dd>{t('This week')} {fmtNum(weekly)} · {t('{0} total', fmtNum(n))}</dd>
      </div>)}
    </dl>}
    {motivation && <div className="small muted card-head-indent">
      {tn('Sport streak: {0} week', 'Sport streak: {0} weeks', sport.current)}
    </div>}
  </div>
}

import { useMemo } from 'react'
import { activityTotals } from '../../lib/activities.js'
import { recoverySessionsOf } from '../../lib/recovery-sessions.js'
import { isInSessionMonth } from '../../lib/session-stats-period.js'
import SportStatistics from './SportStatistics.jsx'
import RecoveryStatistics from './RecoveryStatistics.jsx'
import RehabStatistics from '../plugins/rehab/RehabStatistics.jsx'

export function useStatsExtension(saved, today) {
  const recoverySessions = useMemo(() => recoverySessionsOf({ recoverySessions: saved.recoverySessions }),
    [saved.recoverySessions])
  const monthSports = activityTotals(saved, today.slice(0, 7) + '-01', today).n
  const monthRecovery = recoverySessions.filter(session => isInSessionMonth(session.d, today)).length
  return { recoverySessions, monthSports, monthRecovery }
}

export function StatsExtensionPanels({ state, recoverySessions, monthDetail }) {
  return <>
    <SportStatistics key={'sport-' + (monthDetail['sport-statistics'] || 0)} activities={state.activities} weekStart={state.weekStart}
      initialPeriod={monthDetail['sport-statistics'] ? 'month' : 'all'} />
    <RecoveryStatistics key={'recovery-' + (monthDetail['recovery-statistics'] || 0)} sessions={recoverySessions} weekStart={state.weekStart}
      initialPeriod={monthDetail['recovery-statistics'] ? 'month' : 'all'} />
    <RehabStatistics routines={state.routines} key={'rehab-' + (monthDetail['rehab-statistics'] || 0)} workouts={state.workouts} weekStart={state.weekStart}
      initialPeriod={monthDetail['rehab-statistics'] ? 'month' : 'all'} />
  </>
}

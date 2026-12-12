import { useStatsExtension, StatsExtensionPanels } from '../components/StatsExtension.jsx'
import { hasRehabWork } from '../plugins/rehab/activity.js'
import { workoutDay } from '../../lib/history.js'
import { isInSessionMonth } from '../../lib/session-stats-period.js'
export { hasStrengthWork } from '../plugins/rehab/activity.js'

export { StatsExtensionPanels as StatsPanels }

export function useStatsSlots(saved, today, openPanel) {
  const { recoverySessions, monthSports, monthRecovery } = useStatsExtension(saved, today)
  const rehab = (saved.workouts || []).filter(w => hasRehabWork(w) && isInSessionMonth(workoutDay(w), today)).length
  return {
    recoverySessions,
    monthTiles: [
      { label: 'Sport', icon: 'figureRun', count: monthSports, open: () => openPanel('sport-statistics') },
      { label: 'Recovery', icon: 'sparkles', count: monthRecovery, open: () => openPanel('recovery-statistics') },
      { label: 'Rehab', icon: 'heart', count: rehab, open: () => openPanel('rehab-statistics') },
    ],
  }
}

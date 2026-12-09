import { useStatsExtension, StatsExtensionPanels } from '../components/StatsExtension.jsx'

export { StatsExtensionPanels as StatsPanels }

export function useStatsSlots(saved, today, openPanel) {
  const { recoverySessions, monthSports, monthRecovery } = useStatsExtension(saved, today)
  return {
    recoverySessions,
    monthTiles: [
      { label: 'Sport', icon: 'figureRun', count: monthSports, open: () => openPanel('sport-statistics') },
      { label: 'Recovery', icon: 'sparkles', count: monthRecovery, open: () => openPanel('recovery-statistics') },
    ],
  }
}

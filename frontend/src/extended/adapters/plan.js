import { t } from '../../lib/i18n.js'
import { openRehabPrograms } from '../plugins/rehab/index.js'
export { RehabPlan } from '../plugins/rehab/RehabPlan.jsx'
import { loggedSportsInRange, planDaySportInfo, hasPlannedSports, PlanSportItems } from '../components/PlanExtension.jsx'

export { PlanSportItems as PlanDayItems }

export function createPlanScheduleSlots(state, from, to) {
  const logged = loggedSportsInRange(state, from, to)
  return {
    day: (weekday, iso) => planDaySportInfo(state, weekday, iso, logged),
    hasItems: weekday => hasPlannedSports(state, weekday),
  }
}

export const planMenuItems = () => [
  { icon: 'heart', label: t('Rehab programs'), onClick: openRehabPrograms },
]

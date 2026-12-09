import { loggedSportsInRange, planDaySportInfo, hasPlannedSports, PlanSportItems } from '../components/PlanExtension.jsx'

export { PlanSportItems as PlanDayItems }

export function createPlanScheduleSlots(state, from, to) {
  const logged = loggedSportsInRange(state, from, to)
  return {
    day: (weekday, iso) => planDaySportInfo(state, weekday, iso, logged),
    hasItems: weekday => hasPlannedSports(state, weekday),
  }
}

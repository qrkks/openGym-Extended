import HomeCalendar from '../components/HomeCalendar.jsx'
import { HomeRehabAction } from '../plugins/rehab/RehabPlan.jsx'
import { HomeScheduledWorkout, HomeSelectedDayActivities, HomeSportSummary } from '../components/HomeExtension.jsx'

export { useHomeActivityModel } from '../components/HomeExtension.jsx'

export const homeSlots = {
  Calendar: HomeCalendar,
  RehabAction: HomeRehabAction,
  ScheduledWorkout: HomeScheduledWorkout,
  DayActivities: HomeSelectedDayActivities,
  SportSummary: HomeSportSummary,
}

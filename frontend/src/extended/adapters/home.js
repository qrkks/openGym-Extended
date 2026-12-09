import HomeCalendar from '../components/HomeCalendar.jsx'
import { HomeScheduledWorkout, HomeSelectedDayActivities, HomeSportSummary } from '../components/HomeExtension.jsx'

export { useHomeActivityModel } from '../components/HomeExtension.jsx'

export const homeSlots = {
  Calendar: HomeCalendar,
  ScheduledWorkout: HomeScheduledWorkout,
  DayActivities: HomeSelectedDayActivities,
  SportSummary: HomeSportSummary,
}

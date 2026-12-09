# Extended integration touchpoints

Use this checklist when merging upstream into `qrkks/openGym-Extended`. The five shared profile fields stay at their existing paths. Changes inside `frontend/src/extended/` normally need review when an upstream dependency below changes or a regression test fails.

## Developing Extended features

Develop new features under `frontend/src/extended/` and connect them through the existing static adapters. Core owns the page layout, workout lifecycle, storage, and sync.

- Start with a slot listed below. For example, add an Extended statistics tile through the Stats adapter and keep its calculations and rendering in Extended.
- Pass only the data and Core actions the feature needs. Reuse the current workout queries, sheet callbacks, and state operations so the feature follows the existing persistence and sync contracts.
- When a feature needs a new Core capability, add the smallest slot or callback that supports it. Record the call site, inputs, and expected behavior in this checklist.
- Review changes to Core training, persistence, or sync rules separately, with tests for the affected Core behavior.
- Use static adapters for features shipped with Extended. Revisit runtime loading when plugins need independent installation or releases.

## Page integration

Each host imports one page-local adapter under `frontend/src/extended/adapters/`. These are static entries. Home and Plan can load independently of the lazy Stats and History routes. The adapters bind the slots and callbacks. The feature components and `extended/lib/` own sport, recovery, and scheduling rules.

| Core host | Integration entry and placement | Core contract to check during a sync |
| --- | --- | --- |
| `frontend/src/views/Home.jsx` | `homeSlots.Calendar`, `ScheduledWorkout`, `DayActivities`, and `SportSummary`. `useHomeActivityModel` gives the host the selected day's data and occupancy. | Keep date selection and regular workout ordering in Home. Preserve the `HomeWorkoutRow` props (`onOpen`, `action`, `className`, `children`), callbacks for day options and starting a workout, and active/saved `scheduledWorkoutId` links. Verify `/stats?focus=sport-statistics`. |
| `frontend/src/views/Plan.jsx` | `createPlanScheduleSlots(state, first, today)` supplies a weekday model and a predicate for the fixed days in rotation view. `PlanDayItems` renders the sport rows alongside strength routines. | Preserve the local date and weekday computed from `weekStart`, the strength portion of the row and its accessible name, and `dayAssignSheet(day)`. |
| `frontend/src/views/Stats.jsx` | `useStatsSlots(savedState, today, openPanel)` supplies the sport and recovery month tiles. `StatsPanels` displays both panels and receives the host's month-detail selection. | Supply saved state for session totals. Keep strength and workout-location totals in Stats. Preserve `sport-statistics` and `recovery-statistics` panel IDs, focus/scroll and period reset behavior, and the `/history?filter=strength&period=month` link. |
| `frontend/src/views/History.jsx` | `extendedHistoryRows` adds chronological entries. The adapter supplies sport filter controls, the sport count, and keyed extended rows and actions. | Preserve the exported `historyRows` and its date ordering, `WorkoutRow` and `DayNoteRow`, the initial strength/month query handling, and pagination. The combined timeline still expects an ISO date in `row.d`. |

## Sheet and workout entry points from phase 1

| Core file | Integration and contract |
| --- | --- |
| `frontend/src/sheets.jsx` | Keeps day notes and strength assignment. `ActivityPlanning.jsx` supplies sport assignment, dated activities, and the scheduled-workout editor. `DayOverrideActivities.jsx` supplies the day sheet's schedule and log sections. Preserve `dayAssignSheet` and `dayNoteSheet`, the exercise picker/configurator and confirm callbacks, and the scheduled workout start and location lifecycle. |
| `frontend/src/components/StartSheets.jsx`, `frontend/src/components/TabBar.jsx` | Consume the moved scheduled-workout and dated-activity helpers. Verify scheduled-session detection in day start, in-progress links, and the bottom tab bar. |

## State and sync integration

| Core file | Contract to check |
| --- | --- |
| `frontend/src/store/useStore.js` | Defaults, local and server restore, offline guest data, and reads of `activities`, `recoverySessions`, `sportPlan`, `scheduledWorkouts`, and `datedActivityPlan`. Keep the existing storage key, field layout, and training records. |
| `frontend/src/lib/sync-merge.js` | Stamped maps, `_ts`, deletion stamps, and multi-device conflicts under the existing sync protocol. |
| `frontend/src/lib/sync-changes.js` | Dirty-state detection and sign-out protection for Extended data. |

## Review an upstream sync

1. Start with conflicted paths and the Core contracts above. Review any upstream changes to routing, workout or day-sheet APIs, and shared row components before adapting the call sites.
2. Run the Home, Plan, Stats, History, and day-sheet tests. Cover selecting dates, starting a one-off workout, sport completion on a weekday, month navigation, History filtering, and a restored legacy profile.
3. Review the state and sync contracts when an upstream change touches these paths. A future move to `S.extended` requires compatible legacy reads and coverage for offline save, backup, restore, and multi-device conflicts.
4. Pass Core sheet actions as callbacks. Keep new feature rules in Extended and reuse the host's existing components and state interfaces.

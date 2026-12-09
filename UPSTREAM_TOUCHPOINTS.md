# Extended integration touchpoints

This file records the boundary between upstream-owned openGym code and Extended-owned features. It is a maintenance map for future upstream syncs.

The rule is to keep upstream-facing files small and explicit: upstream files should host or adapt Extended functionality, not contain its internal business logic.

## UI integration points

| Upstream path | Current responsibility | Extended boundary |
| --- | --- | --- |
| `frontend/src/sheets.jsx` | Hosts the core day-override sheet, calendar, and workout-start lifecycle. | Keeps day notes and strength assignment. Delegates sport assignment, dated activities, and the scheduled-workout editor to `frontend/src/extended/sheets/ActivityPlanning.jsx`; delegates optional sport/recovery rows to `frontend/src/extended/sheets/DayOverrideActivities.jsx`. |
| `frontend/src/views/Home.jsx` | Owns date selection, strength-workout planning, and navigation. | Uses `frontend/src/extended/components/HomeExtension.jsx` for selected-day sport/recovery data, rows, the calendar adapter, and the sport summary. |
| `frontend/src/views/Plan.jsx` | Hosts strength routines and the weekly schedule. | Uses `frontend/src/extended/components/PlanExtension.jsx` for logged sport lookup, weekday summaries, and sport-row rendering. |
| `frontend/src/views/Stats.jsx` | Hosts core training statistics and strength-session/month-location totals. | Uses `frontend/src/extended/components/StatsExtension.jsx` for sport/recovery month totals and the statistics panels. |
| `frontend/src/views/History.jsx` | Hosts pagination, strength rows, and the chronological history view. | Keeps timeline ordering and strength/day-note rows. Uses `frontend/src/extended/components/HistoryExtension.jsx` for sport and recovery data, rows, and actions. |

## State and sync integration — deliberately deferred

Extended data remains in the shared profile state. This refactor does not change those contracts.

| Upstream path | Contract to preserve |
| --- | --- |
| `frontend/src/store/useStore.js` | Defaults, restored-state handling, offline guest data, and local/server restore behavior for Extended fields. |
| `frontend/src/lib/sync-merge.js` | Stamped maps, deletion stamps, and multi-device conflict resolution for activities, recovery sessions, sport plans, dated activity plans, and scheduled workouts. |
| `frontend/src/lib/sync-changes.js` | Dirty-state detection and sign-out protection for Extended data. |

## Refactoring rules

1. Keep Extended-owned components, sheet content, and business logic under `frontend/src/extended/`.
2. Keep upstream files as thin hosts/adapters; avoid copying or rewriting upstream logic just to create a boundary.
3. Extended modules must not import the monolithic `frontend/src/sheets.jsx`. Pass core actions as explicit callbacks or a small service object.
4. UI extraction must not change the persisted state schema, sync protocol, or workout record format.
5. Any future state namespace migration must include backward-compatible reads/migration and tests for offline data, backups, restore, and multi-device conflicts.
6. Keep each extraction small enough to review against the corresponding upstream version independently.

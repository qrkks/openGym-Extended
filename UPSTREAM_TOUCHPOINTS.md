# Extended integration touchpoints

This file records the boundary between upstream-owned openGym code and Extended-owned features. It is a maintenance map for future upstream syncs.

The rule is to keep upstream-facing files small and explicit: upstream files should host or adapt Extended functionality, not contain its internal business logic.

## UI integration points

| Upstream path | Current responsibility | Extended boundary |
| --- | --- | --- |
| `frontend/src/sheets.jsx` | Hosts the core day-override sheet, calendar, and workout-start lifecycle. | Keeps day notes and strength assignment. Delegates sport assignment, dated activities, and the scheduled-workout editor to `frontend/src/extended/sheets/ActivityPlanning.jsx`; delegates optional sport/recovery rows to `frontend/src/extended/sheets/DayOverrideActivities.jsx`. |
| `frontend/src/views/Home.jsx` | Hosts the Home page and core workout actions. | Uses the Extended Home calendar and sport/recovery planning/statistics helpers under `frontend/src/extended/`. |
| `frontend/src/views/Plan.jsx` | Hosts strength routines and the weekly schedule. | Reads sport weekday assignments from `frontend/src/extended/lib/sport-plan.js`. |
| `frontend/src/views/Stats.jsx` | Hosts core training statistics. | Embeds Extended sport and recovery statistics and their date-period helper from `frontend/src/extended/`. |
| `frontend/src/views/History.jsx` | Hosts the chronological history view. | Reads the shared session-period helper from `frontend/src/extended/lib/session-stats-period.js`. |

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

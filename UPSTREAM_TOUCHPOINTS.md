# Extended integration touchpoints

Use this checklist when merging upstream into `qrkks/openGym-Extended`. The five shared profile fields stay at their existing paths. Changes inside `frontend/src/extended/` normally need review when an upstream dependency below changes or a regression test fails.

## Developing Extended features

Build new Extended features as static plugins under `frontend/src/extended/plugins/<feature>/`. Each plugin owns its UI, rules, tests and public exports. Core owns page layout, the workout lifecycle, storage and sync. Keep existing Extended modules in place until a feature needs a change.

- Start with a slot listed below. For example, add an Extended statistics tile through the Stats adapter and keep its calculations and rendering in Extended.
- Pass only the data and Core actions the feature needs. Reuse the current workout queries, sheet callbacks, and state operations so the feature follows the existing persistence and sync contracts.
- When a feature needs a new Core capability, add the smallest slot or callback that supports it. Record the call site, inputs, and expected behavior in this checklist.
- Review changes to Core training, persistence, or sync rules separately, with tests for the affected Core behavior.
- Compose plugins in the relevant page adapter at build time. Keep lazy routes independent. Import another plugin through its public exports only. Revisit runtime loading when plugins need independent installation or releases.
- Keep translations in the existing Extended locale packs and exercise sources in `catalogue/extended/`. Reuse the catalogue generator.
- During review, list each new edit to an upstream-owned file and the capability it adds. Check that the host still works with no plugin data. Use the same upstream baseline to compare the change in shared files.

### Rehabilitation plugin

The static plugin in `frontend/src/extended/plugins/rehab/` presents rehabilitation alongside strength, sport and recovery. The Home shortcut, start picker and Plan tab open the same planner. The exercise library and Plan options still open the AAOS guides with the three most recent rehabilitation workouts. The planner reuses the routine editor, date-specific extra workouts and the ordinary workout recorder.

| Host | What to preserve when merging |
| --- | --- |
| Library and Plan | Library uses the public plugin entry. Plan uses `planMenuItems()`. Preserve AAOS guide links, source order, duplicate checks and navigation to the routine editor. |
| Home, start picker and Plan | Keep `homeSlots.RehabAction`, the Rehab picker row and the remembered Rehab tab. Starting a full routine includes the strength exercises. Scheduling rehab copies only marked exercises, detached from supersets, into the existing one-off slot. Never overwrite an occupied date or the weekly plan. |
| Calendar and day options | Home and the calendar sheet use `rehabCalendar` with effective routine IDs, one-off plans and saved targets. Hollow diamonds mark planned rehab, filled diamonds mark completed rehab. Preserve the marker on exercise edits in the one-off editor. |
| Statistics and history | Read the unfiltered saved log. A mixed workout belongs in each applicable filter and appears once on the combined timeline. Exclude rehab-only workouts from the monthly strength count. Count rehab sessions, distinct dates and marked exercise occurrences without attributing a mixed workout's entire duration to rehab. Preserve the existing overall workout, location and streak semantics. |
| Exercise settings and workout | The sheets adapter exposes the purpose switch when editing routine exercises. A saved target retains its purpose. The Workout menu must keep these entries excluded when the user undoes a session-wide exclusion. |
| Session start | The pure training adapter identifies fixed slots. Keep the planned values even with zero weight, last-session defaults, programme overrides and dated targets. Preview, combined days and backfills share the builder. |
| History and progression | Select the first eligible occurrence per workout. A rehabilitation entry before a strength entry for the same exercise must not mask the strength result. Logged loads still appear in statistics. Finish, edit and sync use `workingWeightForEntry` when rebuilding carried weights. |
| Storage and plan sharing | Store `extended.rehab` on a routine exercise and its saved target with version 1, exercise ID and optional guide ID. The marker travels with the existing routine and workout records and uses their sync resolution. A shared plan exports the purpose only, without the guide ID or unrelated plugin data. |

An unmarked exercise with `prog: 'off'` keeps its old meaning. Mark older exercises explicitly in their routine settings. Disabling rehabilitation leaves progression off until the user selects another rule. Saved history stays unchanged.

Run `node node_modules/vitest/vitest.mjs run extended/plugins/rehab views/Home.startdoor views/Plan.rotation views/Stats.redesign views/History.grow components/StartSheets sheets.calendar` from `frontend/` after changing these interfaces. Cover both orders of the same exercise on a combined day, a shared plan, a backup restore, concurrent routine edits and deletion.

### Pain plugin

The static plugin in `frontend/src/extended/plugins/pain/` records one report per exercise ID per workout. The Pain button on the exercise card opens the editor with up to three prior reports. The workout menu can reopen reports even for exercises skipped before their first set. At least one set somewhere in the workout must still be completed to save it.

| Host | What to preserve when merging |
| --- | --- |
| `views/Workout.jsx` | The workout adapter supplies the action, inline notice and menu items. A report never changes the current rows. Editing a saved workout uses the same controls and the history preceding that workout. |
| `lib/finish-workout.js` | Carry the optional workout-level `extended` namespace. Version 1 of `extended.pain` holds `records` with exercise ID, integer score 0–10 and, for nonzero scores, location and side. Keep reports out of exercise targets, shared routines and the live Coach context. |
| `lib/session-edit.js` | A local removal must survive saving an edit. Retain a newer synced report if the draft left the namespace untouched. The existing workout stamp resolves competing saved edits to the same workout. |
| `lib/session-start.js` | Through the pure training adapter, review a planned rep or timed exercise after programme overrides and before seeding its rows. Keep the last counting rows as ceilings, including asymmetric sides, with lighter prescriptions allowed. Dated targets may replace reviewed rows only if they fit the limits. Fixed rehabilitation slots keep their own targets. |

The latest explicit score for the same exercise ID applies across routines, including reports made in rehabilitation. A positive score pauses automatic progression until a saved zero. Deleting a report reveals the preceding report. No inference from free text, elapsed time or other exercises using the same joint. Individual progression strategies and the sync protocol stay unchanged.

Run `node node_modules/vitest/vitest.mjs run extended/plugins views/Workout.test.jsx lib/session-start lib/session-edit lib/finish-workout lib/session-targets` from `frontend/`. Check the hold in preview and start, programme and dated targets, backfill, skipped exercises, restoration, and editing after sync.

### Future plugin data

Use a versioned namespace for independent records. Preserve the five legacy fields. Before adding a standalone data store, verify offline edits, backup and restore, concurrent edits and deletion stamps on the client and server. Avoid replacing an entire plugin's records on a single edit.

## Page integration

Each host imports one page-local adapter under `frontend/src/extended/adapters/`. These are static entries. Home and Plan can load independently of the lazy Stats and History routes. The adapters bind the slots and callbacks. The feature components and `extended/lib/` own sport, recovery, and scheduling rules.

| Core host | Integration entry and placement | Core contract to check during a sync |
| --- | --- | --- |
| `frontend/src/views/Home.jsx` | `homeSlots.Calendar`, `ScheduledWorkout`, `DayActivities`, and `SportSummary`. `useHomeActivityModel` gives the host the selected day's data and occupancy. | Keep date selection and regular workout ordering in Home. Preserve the `HomeWorkoutRow` props (`onOpen`, `action`, `className`, `children`), callbacks for day options and starting a workout, and active/saved `scheduledWorkoutId` links. Verify `/stats?focus=sport-statistics`. |
| `frontend/src/views/Plan.jsx` | `createPlanScheduleSlots(state, first, today)` supplies a weekday model and a predicate for the fixed days in rotation view. `PlanDayItems` renders the sport rows alongside strength routines. | Preserve the local date and weekday computed from `weekStart`, the strength portion of the row and its accessible name, and `dayAssignSheet(day)`. |
| `frontend/src/views/Stats.jsx` | `useStatsSlots(savedState, today, openPanel)` supplies sport, recovery and rehab month tiles. `StatsPanels` receives the saved state and month-detail selection. | Keep strength and workout-location totals in Stats. Preserve `sport-statistics`, `recovery-statistics` and `rehab-statistics` panel IDs, focus/scroll and period reset behavior, and the `/history?filter=strength&period=month` link. |
| `frontend/src/views/History.jsx` | `extendedHistoryRows` adds chronological entries. The adapter supplies activity filters and keyed extended rows and actions. | Preserve the exported `historyRows` and its date ordering, `WorkoutRow` and `DayNoteRow`, initial filter/month query handling and pagination. The combined timeline still expects an ISO date in `row.d`. |

## Sheets, workout starts and Coach

| Core file | Integration and contract |
| --- | --- |
| `frontend/src/sheets.jsx` | `extended/adapters/sheets.js` connects day assignment, dated activity options, calendar markers and scheduled entries. Keep day notes, strength assignment, exercise picker/configuration, confirmation, location and workout lifecycle in Core. Pass menu and weekday callbacks to the options sheet. Check cancellation, undo and editing a fixed weekday. |
| `frontend/src/components/StartSheets.jsx` | `startActivitySlots` in `extended/adapters/start.jsx` returns today's optional rows and quick logging rows. Preserve the order after strength sessions, hide completed plans and close the picker before logging. |
| `frontend/src/components/TabBar.jsx` | Use the same `pendingScheduledWorkout` query as the picker and workout start. The regular next session takes priority. Keep the long press and the ask setting in Core. |
| `frontend/src/views/CoachSetup.jsx` | `useCoachPresets` owns the device draft, model fields, saved configurations and credential changes. Discovery, sign-in and limits remain in the host. Verify manual IDs survive discovery and keys stay scoped to the provider and exact endpoint. |
| `frontend/src/views/CoachChat.jsx` | `useCoachModel` renders the current model and switches saved phone configurations. Block sends during a switch, recheck running jobs and ignore a previous preset's polled model. Keep the server and demo paths read-only for model selection. |

## State and sync integration

| Core file | Contract to check |
| --- | --- |
| `frontend/src/store/useStore.js` | Defaults, local and server restore, offline guest data, and reads of `activities`, `recoverySessions`, `sportPlan`, `scheduledWorkouts`, and `datedActivityPlan`. Keep the existing storage key, field layout, and training records. |
| `frontend/src/lib/sync-merge.js` | Stamped maps, `_ts`, deletion stamps, and multi-device conflicts under the existing sync protocol. |
| `frontend/src/lib/sync-changes.js` | Dirty-state detection and sign-out protection for Extended data. |

## Measure and prepare an upstream merge

The scheduled check reports modified paths between the common ancestor and Extended main, grouped by area. The numbers exclude additions and deletions. Use them to track edits to shared files. Measure conflicts and token usage separately. To compare two Extended revisions, use the same upstream baseline for both.

```sh
node scripts/ci/upstream-release-sync.mjs --stats 97f0c9192 HEAD
node --test scripts/ci/upstream-sync.test.mjs
```

For a release PR, fetch its head locally. Start a clean integration branch from Extended main. From the repository root run `node scripts/ci/merge-upstream.mjs <upstream-sha>` using the upstream commit in the PR. This starts a local merge with `--no-ff --no-commit`. It never pushes, commits or updates the PR.

- If the generator changed, review it before continuing. Resolve and stage non-generated conflicts, including source JSON. Leave the generated files for the helper. Run `node scripts/ci/merge-upstream.mjs --continue` while the merge is still open. This also works after a manual Git merge.
- The helper builds from staged inputs in a temporary directory. It stages only catalogue outputs actually emitted by the generator, including the Coach exercise index. It ignores the generated Coach prompts. A conflicted path with no corresponding output stays unresolved for manual review.
- Inspect `git diff --cached` and `git status`, then run `node scripts/catalogue/build.mjs --check` and `node scripts/build-coach-assets.mjs --check`. The scheduled workflow only reports conflicts. It never runs the incoming generator with the publishing token.

## Review an upstream sync

1. Start with conflicted paths and the Core contracts above. Review any upstream changes to routing, workout or day-sheet APIs, and shared row components before adapting the call sites.
2. Run the Home, Plan, Stats, History, and day-sheet tests. Cover selecting dates, starting a one-off workout, sport completion on a weekday, month navigation, History filtering, and a restored legacy profile.
3. Review the state and sync contracts when an upstream change touches these paths. A future move to `S.extended` requires compatible legacy reads and coverage for offline save, backup, restore, and multi-device conflicts.
4. Pass Core sheet actions as callbacks. Keep new feature rules in Extended and reuse the host's existing components and state interfaces.

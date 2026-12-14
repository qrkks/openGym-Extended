import { isoOf, todayISO, weekKey, weekStartOf } from '../../../lib/format.ts'
import { workoutDay } from '../../../lib/history.ts'
import { hasCompletedWork, isSideSet, isWarmupRow } from '../../../lib/workout-model.ts'
import { isRehabSlot } from './slots.js'
import { isRehabEntry } from './activity.js'
import { rehabGuidesFor } from './rehab-programs.js'

export function guideForSlot(cfg) {
  const guides = rehabGuidesFor(cfg.id)
  return guides.find(g => g.programId === cfg.extended.rehab.programId)
    || (guides.length === 1 ? guides[0] : null)
}

export function frequencyKey(programId, id) {
  return programId + '/' + id
}

export function weeklyPractice(state, today = todayISO()) {
  const first = weekKey(today, weekStartOf(state))
  const dates = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(first + 'T12:00:00')
    date.setDate(date.getDate() + i)
    return isoOf(date)
  })
  const records = new Map()
  function record(cfg, id = cfg.id) {
    const guide = guideForSlot({ ...cfg, id })
    if (!guide) return
    const key = frequencyKey(guide.programId, id)
    if (!records.has(key)) records.set(key, { guide, days: new Set(), left: new Set(), right: new Set(), sessions: new Set() })
    const row = records.get(key)
    const goal = cfg.extended.rehab.goal
    if (goal) row.goal = goal
    return row
  }
  function count(workout, day) {
    if (!day || day < first || day > today) return
    for (const entry of workout.entries || []) {
      if (!isRehabEntry(entry)) continue
      const sets = (entry.sets || []).filter(s => !isWarmupRow(s) && hasCompletedWork(s))
      if (!sets.length) continue
      const row = record(entry.target, entry.id)
      if (!row) continue
      row.days.add(day)
      if (day === today) row.sessions.add(workout.id ?? workout)
      for (const set of sets) {
        if (isSideSet(set)) {
          if (set.sides.L.done) row.left.add(day)
          if (set.sides.R.done) row.right.add(day)
        } else {
          const limb = entry.target.extended.rehab.limb
          if (set.side === 'L' || limb === 'left') row.left.add(day)
          if (set.side === 'R' || limb === 'right') row.right.add(day)
        }
      }
    }
  }
  for (const w of state.workouts || []) count(w, workoutDay(w))
  for (const routine of state.routines || []) {
    for (const cfg of routine.ex || []) if (isRehabSlot(cfg)) record(cfg)
  }
  const active = state.active
  if (active && !active.editingWorkoutId && !active.backfill) count(active, workoutDay(active) || today)
  return { dates, records, today }
}

// Training cards share one weekly summary for each immutable store snapshot.
const summaries = new WeakMap()
export function currentPractice(state) {
  const today = todayISO()
  const cached = summaries.get(state)
  if (cached?.today === today) return cached
  const week = weeklyPractice(state, today)
  summaries.set(state, week)
  return week
}

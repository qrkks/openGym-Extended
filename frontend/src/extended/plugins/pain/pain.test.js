import { describe, it, expect } from 'vitest'
import { setReport, reports, recentReports, needsReview } from './records.js'
import { buildPlannedEntry, buildSessionEntries } from '../../../lib/session-start.js'
import { buildCompletedWorkout } from '../../../lib/finish-workout.ts'
import { editCompletedSession, saveWorkoutEdit, editChangesNothing } from '../../../lib/session-edit.js'
import { historyAsOf } from '../../../lib/backfill.js'
import { mergeStates, stampWorkout } from '../../../lib/sync-merge.ts'
import { exportBackupZip, readBackupFile } from '../../../lib/backup-media.js'
import { buildPlanBundle } from '../../../lib/plan-share.js'
import { startProgramme } from '../../../lib/programmes.js'
import { stampPut } from '../../../../../api/sync-stamps.js'
import { todayForCoach } from '../../../lib/coach-context.js'
import { asRehabSlot } from '../rehab/slots.js'

const d = '2026-12-10'
const bench = { id: '0025', sets: 1, reps: 8, weight: 40, mode: 'reps', prog: 'linear', inc: 2.5 }
const pain = { area: 'shoulder', side: 'left', score: 4 }
const routine = { id: 's', name: 'Strength', ex: [bench, { ...bench, id: '0043' }] }
const start = S => buildSessionEntries(S, routine)
function state() {
  const S = { unit: 'kg', week: {}, routines: [routine], workouts: [], active: { d } }
  const entries = start(S).map(e => ({ ...e, rid: 's', sets: e.sets.map(row => ({ ...row, done: true })) }))
  S.workouts.push(buildCompletedWorkout({ d, start: 100, id: 'w', routineIds: ['s'], entries }, { end: 100000 }))
  return S
}

describe('exercise pain reports', () => {
  it('requires explicit, valid answers and preserves unrelated metadata', () => {
    const w = { extended: { other: true } }
    for (const score of [-1, undefined, 0.5, 11, '0']) expect(setReport(w, bench.id, { ...pain, score })).toBe(false)
    expect(setReport(w, bench.id, { score: 1 })).toBe(false)
    setReport(w, bench.id, pain)
    setReport(w, bench.id, { ...pain, score: 0 })
    expect(reports(w)).toEqual([{ exerciseId: bench.id, score: 0 }])
    setReport(w, bench.id, null)
    expect(w.extended).toEqual({ other: true })
    w.extended.pain = { version: 2, records: [] }
    expect(setReport(w, bench.id, pain)).toBe(false)
    expect(w.extended.pain.version).toBe(2)
  })

  it('persists a skipped exercise without inventing volume and handles removal in history', () => {
    const S = state()
    const active = S.workouts[0]
    active.entries[0].sets[0].done = false
    setReport(active, bench.id, pain)
    expect(todayForCoach({ active })).not.toHaveProperty('extended')
    const saved = buildCompletedWorkout(active)
    expect(saved.entries.map(e => e.id)).toEqual(['0043'])
    expect(reports(saved)).toEqual([{ ...pain, exerciseId: bench.id }])
    S.active = null
    S.workouts = [saved]
    const draft = editCompletedSession(S, 'w')
    setReport(draft, bench.id, null)
    expect(editChangesNothing(S)).toBe(false)
    expect(reports(saved)).toHaveLength(1)
    expect(saveWorkoutEdit(S).extended).toBeUndefined()
  })

  it('keeps a synced report when the local editor changed only the sets', () => {
    const S = state()
    S.active = null
    const draft = editCompletedSession(S, 'w')
    draft.entries[0].sets[0].r = 7
    setReport(S.workouts[0], bench.id, pain)
    expect(reports(saveWorkoutEdit(S))[0]).toMatchObject(pain)
  })

  it('round-trips backup and workout stamps without publishing pain in a shared plan', async () => {
    const S = state()
    const before = structuredClone(S)
    setReport(S.workouts[0], bench.id, pain)
    stampWorkout(S.workouts[0], 500)
    stampPut(before, S, { stamped: true, now: 600 })
    const merged = mergeStates(before, S)
    expect(needsReview(merged.workouts, bench.id)).toBe(true)
    const { blob } = await exportBackupZip(merged)
    const { state: copy } = await readBackupFile(blob)
    expect(reports(copy.workouts[0])).toEqual(reports(S.workouts[0]))
    expect(JSON.stringify(buildPlanBundle(copy, 'Test'))).not.toContain('shoulder')
    setReport(copy.workouts[0], bench.id, null)
    stampWorkout(copy.workouts[0], 1000)
    expect(needsReview(mergeStates(S, copy).workouts, bench.id)).toBe(false)
  })
})

describe('review after the ordinary progression policy', () => {
  it('holds only this exercise until an explicit zero and respects historical cutoffs', () => {
    const S = state()
    expect(start(S)[0].sets[0].w).toBe(42.5)
    setReport(S.workouts[0], bench.id, pain)
    S.workouts.push({ id: 'next', d: '2026-12-11', entries: [] })
    expect(start(S).map(e => e.sets[0].w)).toEqual([40, 42.5])
    expect(buildPlannedEntry(S, bench, routine)).toMatchObject({ plan: { review: true }, target: { weight: 40 } })
    setReport(S.workouts[1], bench.id, { score: 0 })
    expect(start(S)[0].sets[0].w).toBe(42.5)
    expect(recentReports(S.workouts, bench.id, 3).map(r => r.score)).toEqual([0, 4])
    expect(start(historyAsOf(S, { d, start: 200 }))[0].sets[0].w).toBe(40)
    expect(start(historyAsOf(S, { d, start: 50 }))[0].plan.review).toBeUndefined()
  })

  it('does not let a heavier programme or dated target override the hold', () => {
    const S = state()
    S.programmes = { p: { id: 'p', name: 'Block', at: 1, days: { 4: ['s'] }, weeks: [{ t: { '0025': { pct: 100 } } }] } }
    expect(startProgramme(S, 'p', d)).toBe(true)
    expect(start(S)[0].sets[0].w).toBeGreaterThan(40)
    S.sessionTargets = { q: { d, rid: 's', unit: 'kg', _ts: 5, ex: [{ id: bench.id, rows: [{ w: 80, r: 10 }] }] } }
    expect(start(S)[0].sets[0].w).toBe(80)
    setReport(S.workouts[0], bench.id, pain)
    const [e] = start(S)
    expect(e.sets[0]).toMatchObject({ w: 40, r: 8 })
    expect(e.sessionTarget).toBeUndefined()
    S.sessionTargets.q.ex[0].rows = [{ w: 35, r: 5 }]
    expect(start(S)[0]).toMatchObject({ sessionTarget: { id: 'q' }, sets: [{ w: 35, r: 5 }] })
    S.programmes.p.weeks[0].t['0025'].pct = 50
    expect(start(S)[0].sets[0].w).toBeLessThan(35)
  })

  it('shares a report with rehab without changing a fixed target or borrowing the rehab load', () => {
    const S = state()
    const cfg = asRehabSlot({ ...bench, weight: 2, reps: 5 })
    const w = { d, id: 'r', entries: [{ id: bench.id, noProg: true, target: cfg, sets: [{ w: 2, r: 5, done: true }] }] }
    setReport(w, bench.id, pain)
    S.workouts.push(w)
    expect(start(S)[0].sets[0]).toMatchObject({ w: 40, r: 8 })
    expect(buildPlannedEntry(S, cfg, routine)).toMatchObject({ noProg: true, sets: [{ w: 2, r: 5 }] })
  })

  it('keeps timed sets, descending loads and asymmetric sides from increasing', () => {
    const S = state()
    setReport(S.workouts[0], bench.id, pain)
    const e = S.workouts[0].entries[0]
    e.sets.push({ w: 25, r: 5, done: true })
    expect(buildPlannedEntry(S, { ...bench, sets: 3 }, routine).sets).toMatchObject([{ w: 40, r: 8 }, { w: 25, r: 5 }])
    e.sets = [{ done: true, r: 7, w: 10, sides: { L: { w: 5, r: 3, done: true }, R: { w: 10, r: 4, done: true } } }]
    expect(buildPlannedEntry(S, { ...bench, side: true }, routine).sets[0].sides).toMatchObject({ L: { w: 5, r: 3 }, R: { w: 10, r: 4 } })
    e.target = { id: bench.id, mode: 'time', sets: 1, sec: 30 }
    e.sets = [{ w: 0, sec: 30, done: true }]
    expect(buildPlannedEntry(S, { ...e.target, sec: 40 }, routine).sets[0].sec).toBe(30)
  })
})

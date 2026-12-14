import { describe, expect, it } from 'vitest'
import { asRehabSlot, isRehabSlot } from './slots.js'
import { buildCombinedEntries } from '../../../lib/session-merge.js'
import { buildCompletedWorkout } from '../../../lib/finish-workout.ts'
import { lastEntryFor, workingWeightForEntry } from '../../../lib/history.ts'
import { nextPrescription, sessionsFor } from '../../../lib/progression.ts'
import { stampChange, stampRoutines, stampDeletions, mergeStates } from '../../../lib/sync-merge.ts'
import { stampPut } from '../../../../../api/sync-stamps.js'
import { exportBackupZip, readBackupFile } from '../../../lib/backup-media.js'
import { buildPlanBundle, parsePlan, mergePlan } from '../../../lib/plan-share.js'
import { fixedTrainingEntry } from '../../adapters/training.js'
import { setSessionNoProg } from '../../../lib/session-noprog.js'

const day = '2026-12-12'
const bench = { id: '0025', sets: 1, reps: 8, weight: 40, mode: 'reps', prog: 'linear', inc: 2.5 }
const rehab = asRehabSlot({ ...bench, reps: 5, weight: 0 })
const state = () => ({
  unit: 'kg', workouts: [], week: {}, active: { d: day }, routines: [
    { id: 'r', name: 'Rehab', ex: [structuredClone(rehab)] },
    { id: 's', name: 'Strength', ex: [{ ...bench }] },
  ],
})
const finish = (S, ids) => {
  const active = { ...buildCombinedEntries(S, ids), id: 'w', d: day, start: 1000 }
  for (const e of active.entries) e.sets[0].done = true
  return buildCompletedWorkout(active, { end: 100000 })
}

describe('rehabilitation is a slot purpose', () => {
  it('keeps an unloaded slot at zero even with a last session, a confirmed weight and a dated override', () => {
    const S = state()
    S.workouts = [finish(S, ['s'])]
    S.startFrom = 'last'
    S.exWeights = { '0025': { w: 80 } }
    S.sessionTargets = { plan: { rid: 'r', d: day, unit: 'kg', _ts: 8, ex: [{ id: '0025', rows: [{ w: 60, r: 12 }] }] } }
    const [entry] = buildCombinedEntries(S, ['r']).entries
    expect(entry).toMatchObject({ noProg: true, plan: { kind: 'off' }, sets: [{ w: 0, r: 5 }] })
    expect(entry.sessionTarget).toBeUndefined()
    expect(S.workouts[0].entries[0].sets[0].w).toBe(40)
  })

  it.each([['r', 's'], ['s', 'r']])('keeps strength history with both occurrences ordered %s then %s', (a, b) => {
    const S = state()
    S.lastFrom = 'any'
    S.routines[0].ex[0].weight = 2
    const w = finish(S, [a, b])
    const fixed = w.entries.find(fixedTrainingEntry)
    expect(fixed).toMatchObject({ rid: 'r', noProg: true, sets: [{ w: 2 }] })
    expect(workingWeightForEntry(fixed)).toBe(0)
    expect(w.excludeFromProgression).toBeUndefined()
    S.workouts.push(w)
    expect(sessionsFor(S, bench.id, bench)).toMatchObject([{ rid: 's', weight: 40 }])
    expect(lastEntryFor(S, bench.id).sets[0].w).toBe(40)
    expect(nextPrescription(S, bench, S.routines[1])).toMatchObject({ kind: 'up', weight: 42.5 })
  })

  it('keeps ordinary off slots distinct, including when undoing a session-wide exclusion', () => {
    const S = state()
    const off = { ...bench, id: '0098', prog: 'off' }
    S.routines[0].ex.push(off)
    const active = buildCombinedEntries(S, ['r'])
    setSessionNoProg(active, true)
    setSessionNoProg(active, false, fixedTrainingEntry)
    expect(active.entries.map(e => !!e.noProg)).toEqual([true, false])
    expect(isRehabSlot(off)).toBe(false)
    expect(isRehabSlot({ ...rehab, id: off.id })).toBe(false)
  })

  it('round-trips shared plans with just the public training purpose', () => {
    const S = state()
    S.routines[0].ex[0].extended.privateData = { note: 'private' }
    const bundle = buildPlanBundle(S, 'Test')
    expect(JSON.stringify(bundle)).not.toContain('private')
    const copy = { ...state(), routines: [] }
    mergePlan(copy, parsePlan(JSON.stringify(bundle)))
    expect(isRehabSlot(copy.routines[0].ex[0])).toBe(true)
    expect(isRehabSlot(copy.routines[1].ex[0])).toBe(false)
  })

  it('keeps the saved snapshot separate from later edits through a full backup and restore', async () => {
    const S = state()
    S.workouts.push(finish(S, ['r']))
    S.routines[0].ex = [{ ...bench }]
    const { blob } = await exportBackupZip(S)
    const { state: copy } = await readBackupFile(blob)
    expect(isRehabSlot(copy.routines[0].ex[0])).toBe(false)
    expect(copy.workouts[0].excludeFromProgression).toBe(true)
    expect(fixedTrainingEntry(copy.workouts[0].entries[0])).toBe(true)
    expect(sessionsFor(copy, bench.id, bench)).toEqual([])
  })

  it('survives client and server stamps, a concurrent rename and a later deletion', () => {
    const before = state()
    before.routines[0].ex = [{ ...bench }]
    const left = state()
    const right = structuredClone(before)
    right.routines[0].name = 'Updated'
    stampRoutines(before.routines, left.routines, 100)
    stampRoutines(before.routines, right.routines, 200)
    stampChange(before, left, 100)
    stampChange(before, right, 200)
    stampPut(before, left, { stamped: true, now: 300 })
    const merged = mergeStates(left, right)
    const r = merged.routines.find(x => x.id === 'r')
    expect(r.name).toBe('Updated')
    expect(isRehabSlot(r.ex[0])).toBe(true)
    const deleted = structuredClone(merged)
    deleted.routines = deleted.routines.filter(x => x.id !== 'r')
    stampDeletions(merged, deleted, 500)
    expect(mergeStates(deleted, left).routines.map(x => x.id)).toEqual(['s'])
  })
})

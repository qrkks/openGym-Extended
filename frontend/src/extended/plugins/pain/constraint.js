import { needsReview } from './records.js'
import { isSideSet, isWarmupRow, syncSideAggregate } from '../../../lib/workout-model.ts'

// Seed from the last counting work rows with progression disabled. Drop automatic
// steps (including band climbs and shorter rests), keeping lighter prescriptions.
export function reviewPlan(workouts, cfg, mode, plan, last, assisted) {
  if (!['reps', 'time'].includes(mode) || !needsReview(workouts, cfg.id)) return null
  const previous = last()?.sets || []
  const field = mode === 'time' ? 'sec' : 'r'
  const rows = previous.filter(row => row[field] > 0)
  const held = { policy: plan.policy, kind: 'hold', review: true }
  const seed = { ...cfg, prog: 'off' }
  if (rows.length) {
    const count = field === 'sec' && rows[0].side ? Math.ceil(rows.length / 2) : rows.length
    seed.sets = Math.min(cfg.sets || 1, count)
  }
  // Keep asymmetric sides and descending sets intact. Repeating the first
  // set's weight on all rows can itself be an increase.
  function limit(sets) {
    let i = 0
    return sets.map(row => {
      if (isWarmupRow(row)) return row
      const prev = rows[i++]
      const amount = field === 'sec' ? plan.sec ?? cfg.sec : plan.rowReps?.[i - 1] ?? plan.reps ?? cfg.reps
      function cap(s, before, divisor) {
        const lighter = assisted ? Math.max : Math.min
        const weight = before?.w ?? cfg.weight ?? s.w ?? 0
        const planned = cfg.prog === 'off' && cfg.weight > 0 ? cfg.weight : weight
        const w = lighter(weight, planned, plan.weight ?? weight, s.w ?? weight)
        const n = amount > 0 ? Math.ceil(amount / divisor) : s[field]
        return { ...s, w, [field]: Math.min(s[field], before?.[field] ?? s[field], n) }
      }
      if (!isSideSet(row)) return cap(row, prev, 1)
      const side = key => cap(row.sides[key], prev?.sides?.[key], 2)
      return syncSideAggregate({ ...row, sides: { L: side('L'), R: side('R') } })
    })
  }
  // Reflect the actual first work set after equipment rounding, not a warm-up.
  function summary(sets) {
    const first = sets.find(s => !isWarmupRow(s))
    return { ...held, sets: seed.sets, weight: first?.w, reps: first?.r, sec: first?.sec }
  }
  return { seed, held, limit, summary, buildOptions: { preferLast: true, useTarget: false } }
}

// Dated targets replace all rows. Accept a lower target only as a whole,
// never consume one that would increase the held work or shorten its rests.
export function exceedsReview(entry, candidate, assisted) {
  if (!entry?.plan?.review || !candidate?.sessionTarget) return false
  const work = entry.sets.filter(s => !isWarmupRow(s))
  let i = 0
  return candidate.sets.some(s => {
    const prev = work[isWarmupRow(s) ? 0 : i++]
    if (!prev) return true
    if (assisted ? s.w < prev.w : s.w > prev.w) return true
    return s.r > prev.r || s.sec > prev.sec || (s.restSec != null && s.restSec < (prev.restSec ?? entry.target?.restSec ?? Infinity))
  })
}

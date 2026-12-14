import { hasCompletedWork, isSideSet, isWarmupRow, syncSideAggregate } from '../../../lib/workout-model.ts'
import { REHAB_SOURCES } from './rehab-programs.js'
import { isRehabSlot } from './slots.js'

const eligible = new Map(REHAB_SOURCES.flatMap(source => source.regions.flatMap(region =>
  region.programs.map(program => [program.id, new Set(program.groups.flatMap(group =>
    group.items.filter(item => ['both', 'single'].includes(item.tracking)).map(item => item.id)))]))))

export function sessionSide(entry) {
  const cfg = entry?.target
  if (!isRehabSlot(cfg, entry?.id) || !['time', 'reps'].includes(cfg.mode)) return null
  const { programId, limb } = cfg.extended.rehab
  if (!cfg.side && !limb && !eligible.get(programId)?.has(entry.id)) return null
  return cfg.side ? 'both' : limb || 'single'
}

const key = side => side === 'left' ? 'L' : 'R'

// Work on a copy of the active entry only. Never move a completed set to another limb.
export function changeSessionSide(entry, next) {
  const from = sessionSide(entry)
  if (!from || !['left', 'right', 'both'].includes(next) || next === from) return null
  const cfg = entry.target
  const timed = cfg.mode === 'time'
  const rehab = { ...cfg.extended.rehab }
  const target = { ...cfg, side: next === 'both', extended: { ...cfg.extended, rehab } }
  if (target.side) delete rehab.limb
  else rehab.limb = next
  if (!timed && cfg.reps && !!cfg.side !== target.side) {
    target.reps = target.side ? cfg.reps * 2 : Math.ceil(cfg.reps / 2)
  }
  const sets = []
  for (const row of entry.sets) {
    if (isWarmupRow(row)) { sets.push(row); continue }
    if (from === 'both') {
      if (timed) {
        if (!['L', 'R'].includes(row.side)) return null
        if (row.side !== key(next)) {
          if (row.done || row.note || row.video) return null
          continue
        }
        const { side, ...plain } = row
        sets.push(plain)
      } else {
        if (!isSideSet(row) || row.sides[next === 'left' ? 'R' : 'L'].done) return null
        const { sides, rir, rpe, type, ...plain } = row
        sets.push({ ...plain, ...sides[key(next)] })
      }
    } else {
      if (hasCompletedWork(row) && from !== 'single' && next !== 'both') return null
      if (!target.side) { sets.push(row); continue }
      if (row.done && from === 'single') return null
      const original = key(from === 'single' ? 'left' : from)
      if (timed) {
        for (const side of ['L', 'R']) sets.push(side === original ? { ...row, side }
          : { side, sec: cfg.sec || row.sec, w: row.w, done: false })
      } else {
        const other = { w: row.w, r: cfg.reps || row.r, done: false }
        sets.push(syncSideAggregate({ ...row, sides: { L: other, R: other, [original]: row } }))
      }
    }
  }
  if (!sets.some(row => !isWarmupRow(row))) return null
  return { ...entry, target, sets }
}

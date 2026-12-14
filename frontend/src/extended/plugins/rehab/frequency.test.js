import { expect, it } from 'vitest'
import { weeklyPractice, frequencyKey } from './frequency.js'
import { asRehabSlot } from './slots.js'
import { REHAB_SOURCES } from './rehab-programs.js'

const shoulder = 'shoulder-conditioning'
const surgery = 'shoulder-surgery'
const today = '2026-12-14'
const entry = (program = shoulder, set = { done: true }) => ({
  id: '6438', target: asRehabSlot({ id: '6438' }, program), sets: [set],
})
const session = (id, d, ...entries) => ({ id, d, entries })

it('counts dates once, separates daily sessions and guides, and includes a partial side', () => {
  const right = entry(shoulder, { done: false, sides: { R: { done: true }, L: { done: false } } })
  const workouts = [
    session('prior', '2026-12-13', entry()),
    session('one', today, right, right, entry(surgery)),
    session('two', today, entry(surgery), entry(shoulder, { done: false })),
    session('gym', today, { id: '6438', sets: [{ done: true }] }),
  ]
  const active = session('live', today, entry(shoulder, { done: true, side: 'L' }))
  const { records, dates } = weeklyPractice({ workouts, active }, today)
  const row = records.get(frequencyKey(shoulder, '6438'))
  expect(dates[0]).toBe(today)
  expect(row.days.size).toBe(1)
  expect(row.sessions.size).toBe(2)
  expect(row.right.size).toBe(1)
  expect(row.left.size).toBe(1)
  expect(records.get(frequencyKey(surgery, '6438')).sessions.size).toBe(2)
  const sunday = weeklyPractice({ workouts, weekStart: 0 }, today)
  expect(sunday.records.get(frequencyKey(shoulder, '6438')).days.size).toBe(2)
})

it('shows planned exercises at zero and excludes historical edits', () => {
  const { target } = entry()
  target.extended.rehab.goal = 4
  const active = { ...session('live', today, entry()), editingWorkoutId: 'past' }
  const week = weeklyPractice({ routines: [{ ex: [target] }], active }, today)
  const row = week.records.get(frequencyKey(shoulder, '6438'))
  expect(row.goal).toBe(4)
  expect(row.days.size).toBe(0)
})

it('keeps AAOS weekly ranges and per-day sessions distinct', () => {
  const items = REHAB_SOURCES[0].regions.flatMap(r => r.programs.flatMap(p => p.groups.flatMap(g => g.items)))
  expect(items.filter(item => item.days || item.daily)).toHaveLength(64)
  expect(items[0].days).toEqual([5, 6])
  expect(items[4].daily).toBe(3)
  expect(items[18].daily).toBe(3)
  expect(items[18].days).toBeUndefined()
})

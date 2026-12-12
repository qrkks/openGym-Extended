// One report per exercise per workout. Keep it on the workout so stopping
// before the first set does not require fabricating a completed set.
export const areas = {
  shoulder: 'Shoulder', elbow: 'Elbow', wrist: 'Wrist', neck: 'Neck',
  back: 'Lower back', hip: 'Hip', knee: 'Knee', ankle: 'Ankle', other: 'Other',
}
export const sides = { left: 'Left', right: 'Right', both: 'Both sides', center: 'Midline' }

function valid(report) {
  return typeof report?.exerciseId === 'string' && !!report.exerciseId &&
    Number.isInteger(report.score) && report.score >= 0 && report.score <= 10 &&
    (report.score === 0 || (Object.hasOwn(areas, report.area) && Object.hasOwn(sides, report.side)))
}

export function reports(workout) {
  const data = workout?.extended?.pain
  return data?.version === 1 && Array.isArray(data.records) ? data.records.filter(valid) : []
}

export function setReport(workout, exerciseId, value) {
  const data = workout.extended?.pain
  if (data && data.version !== 1) return false
  const records = reports(workout).filter(r => r.exerciseId !== exerciseId)
  if (value != null) {
    const { score, area, side } = value
    const report = score === 0 ? { exerciseId, score } : { exerciseId, score, area, side }
    if (!valid(report)) return false
    records.push(report)
  }
  const extended = { ...workout.extended }
  if (records.length) extended.pain = { version: 1, records }
  else delete extended.pain
  if (Object.keys(extended).length) workout.extended = extended
  else delete workout.extended
  return true
}

// Core keeps workouts chronological and slices the history for backfills.
// Silence is not a zero. Only an explicit report supersedes a previous one.
export function recentReports(workouts, id, limit = 1) {
  const found = []
  for (let i = (workouts?.length || 0) - 1; i >= 0 && found.length < limit; i--) {
    const w = workouts[i]
    if (!w?.extended?.pain) continue
    const report = reports(w).find(r => r.exerciseId === id)
    if (report) found.push({ ...report, d: w.d })
  }
  return found
}

export const needsReview = (workouts, id) => recentReports(workouts, id)[0]?.score > 0

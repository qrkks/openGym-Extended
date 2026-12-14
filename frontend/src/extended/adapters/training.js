// Keep the session builder independent of React, the store and the guide data.
import { isRehabSlot } from '../plugins/rehab/slots.js'
import { exceedsReview } from '../plugins/pain/constraint.js'
export { reviewPlan as trainingReview } from '../plugins/pain/constraint.js'

export const fixedTrainingSlot = (cfg, id) => isRehabSlot(cfg, id)
export const fixedTrainingEntry = entry => fixedTrainingSlot(entry?.target, entry?.id)
// A fixed slot with zero load must not inherit the last strength session.
// Isolate history before unit conversion, including the saved weight fallback.
export function buildTrainingEntry(state, cfg, opts, build) {
  if (!fixedTrainingSlot(cfg)) return build(state, opts)
  const isolated = { ...state, workouts: [], exWeights: {} }
  return { ...build(isolated, { ...opts, noProg: true }), noProg: true }
}

export function protectTrainingTargets(entries, targeted, isAssisted) {
  if (targeted === entries) return entries
  return targeted.map((candidate, i) => {
    const original = entries[i]
    return fixedTrainingEntry(original) || exceedsReview(original, candidate, isAssisted(original.target))
      ? original : candidate
  })
}

export { saveRehabSlot as saveTrainingSlot, sharedRehabSlot as sharedTrainingSlot } from '../plugins/rehab/slots.js'

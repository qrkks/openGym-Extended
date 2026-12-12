// Keep the session builder independent of React, the store and the guide data.
import { isRehabSlot } from '../plugins/rehab/slots.js'
import { exceedsReview } from '../plugins/pain/constraint.js'
export { reviewPlan as trainingReview } from '../plugins/pain/constraint.js'

export const fixedTrainingSlot = (cfg, id) => isRehabSlot(cfg, id)
export const fixedTrainingEntry = entry => fixedTrainingSlot(entry?.target, entry?.id)
export const protectTrainingTarget = (entry, candidate, assisted) =>
  fixedTrainingEntry(entry) || exceedsReview(entry, candidate, assisted)

export { saveRehabSlot as saveTrainingSlot, sharedRehabSlot as sharedTrainingSlot } from '../plugins/rehab/slots.js'

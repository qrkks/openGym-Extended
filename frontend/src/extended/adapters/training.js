// Keep the session builder independent of React, the store and the guide data.
import { isRehabSlot } from '../plugins/rehab/slots.js'

export const fixedTrainingSlot = (cfg, id) => isRehabSlot(cfg, id)
export const fixedTrainingEntry = entry => fixedTrainingSlot(entry?.target, entry?.id)

export { saveRehabSlot as saveTrainingSlot, sharedRehabSlot as sharedTrainingSlot } from '../plugins/rehab/slots.js'

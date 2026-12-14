import { t } from '../../../lib/i18n.js'
import { isRehabSlot } from './slots.js'

// Guide stills are scoped to rehab. Normal catalogue clips and personal media stay intact.
const stills = new Set(['1793', '2775', '6438', '0988', '0345', '3712'])
export function guideExercise(ex) {
  if (!ex || !stills.has(ex.id)) return ex
  return { ...ex, img: 'rehab-' + ex.id + '.webp', gif: null, fv: null, mv: null }
}

export const trainingExercise = (ex, cfg) => isRehabSlot(cfg, ex?.id) ? guideExercise(ex) : ex

export function limbLabel(cfg) {
  if (!isRehabSlot(cfg) || cfg.side) return ''
  const limb = cfg.extended.rehab.limb
  return limb === 'left' ? t('Left side') : limb === 'right' ? t('Right side') : ''
}

export function trackingLabel(key) {
  switch (key) {
    case 'left': return t('Left side')
    case 'right': return t('Right side')
    case 'both': return t('Each side separately')
    case 'single': return t('One side')
    case 'sequence': return t('Whole sequence')
    default: return t('Together')
  }
}

export function doseLabel(item) {
  const count = item.mode === 'time' ? t('{0} s', item.sec) : t('{0} reps', item.reps)
  return [item.sets + ' × ' + count, item.repHold && t('Hold {0} s each rep', item.repHold),
    trackingLabel(item.tracking)].filter(Boolean).join(' · ')
}

export function holdInterval(cfg) {
  const seconds = isRehabSlot(cfg) && cfg.extended.rehab.holdBack
  return [2, 30].includes(seconds) ? seconds : undefined
}

import Frequency from '../plugins/rehab/Frequency.jsx'
import { currentPractice, guideForSlot } from '../plugins/rehab/frequency.js'
import { isRehabSlot } from '../plugins/rehab/slots.js'
import { useStore } from '../../store/useStore.js'
import { useUI } from '../../store/useUI.js'
import { t } from '../../lib/i18n.js'
import { PainNotice, PainSheet, painMenuItems } from '../plugins/pain/PainSheet.jsx'
import { openRehabPrograms } from '../plugins/rehab/RehabPrograms.jsx'
import { setReport } from '../plugins/pain/records.js'

import { sessionSide, changeSessionSide } from '../plugins/rehab/session-side.js'
import { trackingLabel } from '../plugins/rehab/guide-view.js'

export function trainingSideMenu(active, index, menuSheet) {
  const entry = active.entries[index]
  const current = sessionSide(entry)
  if (!current || active.editingWorkoutId || active.backfill) return null
  const blocked = () => {
    const { work, countIn, timer } = useUI.getState()
    return work || countIn || timer?.forIdx === index
  }
  const open = () => {
    if (blocked()) return useUI.getState().toast(t('Finish the timer before changing sides.'))
    menuSheet({
      title: t('Side to log'),
      subtitle: t('This exercise only, for this workout. Completed sides are kept.'),
      items: ['left', 'right', 'both'].map(side => ({
        label: trackingLabel(side), on: current === side,
        disabled: current !== side && !changeSessionSide(entry, side),
        onClick: () => {
          if (current === side || blocked()) return
          useStore.getState().update(s => {
            const live = s.active?.entries[index]
            if (s.active?.id !== active.id || live?.id !== entry.id || sessionSide(live) !== current) return
            const changed = changeSessionSide(live, side)
            if (changed) s.active.entries[index] = changed
          })
        },
      })),
    })
  }
  return { icon: 'sides', label: t('Side to log'), sub: trackingLabel(current), onClick: open }
}

function openPain(id) {
  const state = useStore.getState().S
  useUI.getState().openSheet(close => <PainSheet state={state} id={id} save={value => {
    useStore.getState().update(s => {
      if (s.active && s.active.id === state.active.id) setReport(s.active, id, value)
    })
    close()
  }} />)
}

export const TrainingAction = ({ id, inEx }) => <button type="button" className="chip nocap"
  aria-label={inEx(t('Pain log'))} title={t('Pain log')} onClick={() => openPain(id)}>{t('Pain')}</button>
export const workoutMenuItems = active => [
  ...(!active.editingWorkoutId && !active.backfill ? [{ icon: 'heart', label: t('Rehab programs'), onClick: () => openRehabPrograms() }] : []),
  ...painMenuItems(active, openPain),
]
export const TrainingNotice = props => <PainNotice {...props} open={openPain} />

export function ExerciseSource({ entry }) {
  const state = useStore(s => s.S)
  if (!isRehabSlot(entry.target, entry.id)) return null
  const guide = guideForSlot({ ...entry.target, id: entry.id })
  if (!guide) return null
  return <><a className="chip nocap" href={guide.url} target="_blank" rel="noopener noreferrer"
    title={guide.heading} aria-label={'AAOS · ' + guide.heading}>AAOS ↗</a>
    <Frequency week={currentPractice(state)} programId={guide.programId}
      item={guide.item} goal={entry.target.extended.rehab.goal} calendar />
  </>
}

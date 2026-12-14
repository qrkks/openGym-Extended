import { useStore } from '../../store/useStore.js'
import { useUI } from '../../store/useUI.js'
import { t } from '../../lib/i18n.js'
import { PainNotice, PainSheet, painMenuItems } from '../plugins/pain/PainSheet.jsx'
import { openRehabPrograms } from '../plugins/rehab/RehabPrograms.jsx'
import { setReport } from '../plugins/pain/records.js'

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

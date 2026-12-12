import { useState } from 'react'
import { t } from '../../lib/i18n.js'
import { historySports, HistorySportFilter, HistorySportTotal } from '../components/HistoryExtension.jsx'
import { hasRehabWork, hasStrengthWork } from '../plugins/rehab/activity.js'

export {
  extendedHistoryRows, renderHistoryExtensionRow, HistoryRecoveryAction,
  HistoryLogActivity, HistoryEmptyRecoveryAction,
} from '../components/HistoryExtension.jsx'

export function useHistorySlots(periodRows, filter) {
  const [sport, setSport] = useState('')
  const sportSelected = filter === 'sport'
  const { total, rows } = historySports(periodRows, sportSelected ? sport : '')
  return {
    rows: filter === 'rehab' ? periodRows.filter(r => r.w && hasRehabWork(r.w))
      : filter === 'recovery' ? periodRows.filter(r => r.rec)
        : filter === 'strength' ? periodRows.filter(r => r.w && hasStrengthWork(r.w)) : rows,
    options: [
      { value: 'sport', label: t('Sport') },
      { value: 'recovery', label: t('Recovery') },
      { value: 'rehab', label: t('Rehab') },
    ],
    controls: sportSelected && <HistorySportFilter value={sport} onChange={setSport} />,
    total: <HistorySportTotal count={total} />,
  }
}

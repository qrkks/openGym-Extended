import { useState } from 'react'
import { t } from '../../lib/i18n.js'
import { historySports, HistorySportFilter, HistorySportTotal } from '../components/HistoryExtension.jsx'

export {
  extendedHistoryRows, renderHistoryExtensionRow, HistoryRecoveryAction,
  HistoryLogActivity, HistoryEmptyRecoveryAction,
} from '../components/HistoryExtension.jsx'

export function useHistorySlots(periodRows, filter, period) {
  const [sport, setSport] = useState('')
  const sportSelected = filter === 'sport'
  const { total, rows } = historySports(periodRows, sportSelected ? sport : '')
  return {
    rows,
    option: { value: 'sport', label: t('Sport') },
    controls: sportSelected && <HistorySportFilter value={sport} onChange={setSport} />,
    total: (filter !== 'strength' || period !== 'month') && <HistorySportTotal count={total} />,
  }
}

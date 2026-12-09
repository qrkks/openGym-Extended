import { t, tn } from '../../lib/i18n.js'
import { Button, SelectRow } from '../../components/ui.jsx'
import Icon from '../../components/Icon.jsx'
import { activitiesOf, SPORTS, SPORT_LABEL } from '../../lib/activities.js'
import { recoverySessionsOf } from '../../lib/recovery-sessions.js'
import { activitySheet, ActivityRow } from '../../components/ActivitySheet.jsx'
import { recoverySheet, RecoveryRow } from '../../components/RecoverySheet.jsx'

export function extendedHistoryRows(state) {
  return [
    ...recoverySessionsOf(state).map(session => ({ d: session.d, rec: session })),
    ...activitiesOf(state).map(activity => ({ d: activity.d, act: activity })),
  ]
}

export function historySports(rows, sport) {
  const activities = rows.filter(row => row.act)
  return {
    total: activities.length,
    rows: sport ? activities.filter(row => row.act.sport === sport) : activities,
  }
}

export function HistorySportTotal({ count }) {
  return <> {'·'} {tn('{0} sport session total', '{0} sport sessions total', count)}</>
}

export function HistoryRecoveryAction({ visible }) {
  return visible && <button className="iconbtn" onClick={() => recoverySheet()}
    aria-label={t('Log recovery')} title={t('Log recovery')} style={{ marginInlineEnd: 8 }}>
    <Icon name="sparkles" />
  </button>
}

export function HistoryLogActivity() {
  return <Button icon="plus" onClick={() => activitySheet()}>{t('Log an activity')}</Button>
}

export function HistorySportFilter({ value, onChange }) {
  return <SelectRow title={t('Sport')} value={value} onChange={onChange}
    options={[{ value: '', label: t('All sports') }, ...SPORTS.map(sport => ({ value: sport, label: t(SPORT_LABEL[sport]) }))]} />
}

export function renderHistoryExtensionRow(row) {
  if (row.rec) return <RecoveryRow key={'rec-' + row.rec.id} r={row.rec} />
  if (row.act) return <ActivityRow key={'act-' + row.act.id} a={row.act} />
  return null
}

export function HistoryEmptyRecoveryAction() {
  return <Button variant="ghost" icon="sparkles" onClick={() => recoverySheet()}>
    {t('Log recovery')}
  </Button>
}

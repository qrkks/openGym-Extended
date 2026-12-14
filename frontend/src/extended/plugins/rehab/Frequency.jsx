import { dateLocale, t } from '../../../lib/i18n-core.ts'
import { fmtNum } from '../../../lib/format.ts'
import { frequencyKey } from './frequency.js'
import './frequency.css'

export default function Frequency({ week, programId, item, goal, calendar = false }) {
  const row = week.records.get(frequencyKey(programId, item.id))
  const days = row?.days.size || 0
  const sessions = row?.sessions.size || 0
  const [min, max] = item.days || []
  const range = max ? fmtNum(min) + '–' + fmtNum(max) : fmtNum(min || 0)
  const target = goal || (item.daily || min)
  const reached = item.daily ? sessions >= target : days >= target
  const recommendation = item.daily ? t('AAOS: {0}/day', fmtNum(item.daily)) : t('AAOS: {0} days/week', range)
  const custom = goal && (item.daily ? t('Goal: {0}/day', fmtNum(goal)) : t('Goal: {0} days/week', fmtNum(goal)))
  const sides = row && (row.left.size || row.right.size)
  return <span className="rehab-frequency">
    <span>{[recommendation, custom].filter(Boolean).join(' · ')}</span>
    <span className={reached ? 'rehab-reached' : undefined}>
      {t('This week: {0} days', fmtNum(days))}
      {item.daily && ' · ' + t('Today: {0} sessions', fmtNum(sessions))}
      {reached && ' ✓'}
    </span>
    {!!sides && <span>{t('Left {0} days · Right {1} days', fmtNum(row.left.size), fmtNum(row.right.size))}</span>}
    {calendar && <span className="rehab-week">{week.dates.map(date =>
      <span key={date} className={row?.days.has(date) ? 'practiced' : undefined}
        aria-current={date === week.today ? 'date' : undefined} title={date}>
        {new Date(date + 'T12:00:00').toLocaleDateString(dateLocale(), { weekday: 'narrow' })}
      </span>)}</span>}
  </span>
}

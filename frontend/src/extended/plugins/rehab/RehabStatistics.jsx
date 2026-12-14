import { useId, useMemo, useState } from 'react'
import { EXIDX } from '../../../lib/exercises.ts'
import { weeklyPractice } from './frequency.js'
import Frequency from './Frequency.jsx'
import { exerciseNameFor, t } from '../../../lib/i18n.js'
import { exCount, fmtDate, fmtNum, todayISO, weekStartOf } from '../../../lib/format.ts'
import { sessionStatsRange } from '../../../lib/session-stats-period.js'
import { Button, Row } from '../../../components/ui.jsx'
import { workoutDetailSheet } from '../../../sheets.jsx'
import SessionStatsPeriod from '../../components/SessionStatsPeriod.jsx'
import { rehabSummary, hasStrengthWork } from './activity.js'
import './statistics.css'

function RecentSessions({ history }) {
  const [limit, setLimit] = useState(10)
  return <>
    <ul role="list">
      {history.slice(0, limit).map(({ workout, count, d }) =>
        <li key={workout.id ?? workout.start}>
          <Row icon="heart" title={workout.name || t('Rehab')}
            subtitle={[fmtDate(d, true, true), hasStrengthWork(workout) && t('Mixed workout')].filter(Boolean).join(' · ')}
            value={exCount(count)} accessory="chevron" onClick={() => workoutDetailSheet(workout)} />
        </li>)}
    </ul>
    {history.length > limit && <Button variant="ghost" onClick={() => setLimit(limit + 10)}>{t('Show more')}</Button>}
  </>
}

export default function RehabStatistics({ routines, workouts, weekStart, initialPeriod }) {
  const id = useId()
  const today = todayISO()
  const [period, setPeriod] = useState(initialPeriod)
  const [from, setFrom] = useState(today.slice(0, 7) + '-01')
  const [to, setTo] = useState(today)
  const range = sessionStatsRange({ period, today, from, to, weekStart: weekStartOf({ weekStart }) })
  const start = period === 'all' ? '' : range.from
  const week = useMemo(() => weeklyPractice({ workouts, weekStart, routines }, today),
    [workouts, weekStart, routines, today])
  const stats = useMemo(() => rehabSummary(workouts, start, range.to), [workouts, start, range.to])
  return <section className="card session-stats" aria-labelledby={id} id="rehab-statistics" tabIndex={-1}>
    <h2 id={id}>{t('Rehab statistics')}</h2>
    {week.records.size > 0 && <details className="rehab-weekly-stats">
      <summary>{t('Exercises this week')}</summary>
      {[...week.records].map(([key, { guide, goal }]) =>
        <div key={key} className="rehab-weekly-entry">
          <strong>{guide.item.name ? t(guide.item.name) : exerciseNameFor(EXIDX[guide.item.id])}</strong>
          <div className="small muted">{t(guide.title)}</div>
          <Frequency week={week} programId={guide.programId} item={guide.item} goal={goal} />
        </div>)}
    </details>}
    <div className="session-stats-filters">
      <SessionStatsPeriod period={period} onPeriod={setPeriod}
        today={today} from={from} to={to} onFrom={setFrom} onTo={setTo} />
    </div>
    <dl className="session-stats-totals" aria-live="polite">
      <div><dt>{t('Rehab sessions')}</dt><dd>{fmtNum(stats.history.length)}</dd></div>
      <div><dt>{t('Rehab days')}</dt><dd>{fmtNum(stats.days)}</dd></div>
      <div><dt>{t('Rehab exercises')}</dt><dd>{fmtNum(stats.exercises)}</dd></div>
    </dl>
    <div className="session-stats-history">
      <h3>{t('History')}</h3>
      {stats.history.length ? <RecentSessions key={period + start + range.to} history={stats.history} />
        : <p className="small muted" role="status">{t('No rehab sessions in this period')}</p>}
    </div>
  </section>
}

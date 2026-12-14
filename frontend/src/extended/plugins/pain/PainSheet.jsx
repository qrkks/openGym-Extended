import { useState } from 'react'
import { t, exerciseNameFor } from '../../../lib/i18n.js'
import { exOr } from '../../../lib/exercises.ts'
import { fmtDate } from '../../../lib/format.ts'
import { sessionHistory } from '../../../lib/backfill.js'
import { Button } from '../../../components/ui.jsx'
import { areas, sides, reports, recentReports } from './records.js'

const summary = r => r.score === 0 ? t('No pain') : [t(areas[r.area]), t(sides[r.side]), r.score + '/10'].join(' · ')
const scores = Array.from({ length: 11 }, (_, n) => n)

function Choices({ label, options, value, onChange }) {
  return <>
    <div className="small muted" style={{ marginBottom: 6 }}>{label}</div>
    <div className="chips" role="group" aria-label={label} style={{ flexWrap: 'wrap', marginBottom: 14 }}>
      {options.map(([id, text]) => <button type="button" key={id} aria-pressed={value === id}
        className={'chip nocap' + (value === id ? ' on' : '')} onClick={() => onChange(id)}>{text}</button>)}
    </div>
  </>
}

export function PainSheet({ state, id, save }) {
  const current = reports(state.active).find(r => r.exerciseId === id)
  const past = recentReports(sessionHistory(state).workouts, id, 3)
  const [score, chooseScore] = useState(current?.score)
  const [area, chooseArea] = useState(current?.area)
  const [side, chooseSide] = useState(current?.side)
  const labels = group => Object.entries(group).map(([key, label]) => [key, t(label)])
  return <>
    <h3>{t('Pain log')}</h3>
    <p>{exerciseNameFor(exOr(id))}</p>
    <Choices label={t('Pain intensity (0 = no pain, 10 = worst)')} value={score} onChange={chooseScore}
      options={scores.map(n => [n, n])} />
    {score > 0 && <>
      <Choices label={t('Pain location')} options={labels(areas)} value={area} onChange={chooseArea} />
      <Choices label={t('Side')} options={labels(sides)} value={side} onChange={chooseSide} />
    </>}
    <p className="small muted">{t('Saved with this workout. Pain pauses automatic progression for this exercise in future workouts until you log 0. Current sets stay unchanged.')}</p>
    <Button variant="primary" icon="check" disabled={score == null || (score > 0 && (!area || !side))}
      onClick={() => save({ score, area, side })}>{t('Save')}</Button>
    {current && <Button onClick={() => save(null)}>{t('Remove')}</Button>}
    {past.length > 0 && <div style={{ marginTop: 16 }}>
      <b>{t('Recent pain reports')}</b>
      {past.map((r, i) => <p className="small" key={i}>{fmtDate(r.d, true, true)} · {summary(r)}</p>)}
    </div>}
  </>
}

export function PainNotice({ active, workouts, entry, open }) {
  const current = reports(active).find(r => r.exerciseId === entry.id)
  const last = current ? null : recentReports(workouts, entry.id)[0]
  if (!current && !last?.score && !entry.plan?.review) return null
  return <button type="button" className="progline warn" onClick={() => open(entry.id)}>
    <span>{[entry.plan?.review && t('Automatic progression paused'),
      current ? t('Pain log') : last && fmtDate(last.d, true), (current || last) && summary(current || last)].filter(Boolean).join(' · ')}</span>
  </button>
}

export function painMenuItems(active, open) {
  return reports(active).map(r => ({
    icon: 'heart', label: exerciseNameFor(exOr(r.exerciseId)), sub: t('Pain log') + ' · ' + summary(r),
    onClick: () => open(r.exerciseId),
  }))
}

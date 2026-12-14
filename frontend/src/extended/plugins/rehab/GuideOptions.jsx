import { t } from '../../../lib/i18n.js'
import { doseLabel, trackingLabel } from './guide-view.js'

export default function GuideOptions({ item, original, change }) {
  const timed = item.mode === 'time'
  const field = (key, label, min, max) => <label>{label}
    <input type="number" inputMode="numeric" min={min} max={max} step="1" value={item[key] ?? 0}
      onChange={e => change({ [key]: e.target.value === '' ? '' : Math.min(max, Math.max(min, Math.round(+e.target.value))) })}
      onBlur={() => { if (item[key] === '') change({ [key]: original[key] ?? 0 }) }} />
  </label>
  return <details className="rehab-options">
    <summary>{doseLabel(item)} · {t('Edit')}</summary>
    <div className="rehab-fields">
      {['single', 'both'].includes(original.tracking) && <label>{t('Side to log')}
        <select value={item.tracking} onChange={e => change({ tracking: e.target.value })}>
          {['single', 'left', 'right', 'both'].map(key => <option key={key} value={key}>{trackingLabel(key)}</option>)}
        </select>
      </label>}
      <label>{item.daily ? t('Sessions per day') : t('Days per week')}
        <select value={item.goal || ''} onChange={e => change({ goal: Number(e.target.value) })}>
          <option value="">AAOS</option>
          {Array.from({ length: item.daily ? 12 : 7 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
        </select>
      </label>
      {field('sets', t('Sets'), 1, 50)}
      {timed ? field('sec', t('Seconds'), 1, 600)
        : field('reps', item.tracking === 'both' ? t('Reps per side') : t('Reps'), 1, 50)}
      {!timed && item.tracking !== 'sequence' && field('repHold', t('Hold each rep (s)'), 0, 120)}
    </div>
  </details>
}

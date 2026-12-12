import { useState } from 'react'
import { useStore } from '../../../store/useStore.js'
import { useUI } from '../../../store/useUI.js'
import { t } from '../../../lib/i18n.js'
import { exCount, fmtDate, todayISO, uid } from '../../../lib/format.js'
import { closeThenNav, nav } from '../../../lib/nav.js'
import { Button, Row } from '../../../components/ui.jsx'
import DateField from '../../../components/DateField.jsx'
import { startFlow, startScheduledWorkout, dayOverrideSheet } from '../../../sheets.jsx'
import { scheduledWorkoutOf, withScheduledWorkout, completedScheduledWorkout } from '../../lib/scheduled-workouts.js'
import { hasRehab, rehabSlots } from './activity.js'
import RehabProgramsEntry from './RehabPrograms.jsx'

// A dated copy uses the existing one-off workout slot, including its sync stamp
// and completion ID. Never replace another workout, even after a stale sheet.
export function scheduleRehab(state, iso, routineId, today = todayISO()) {
  const routine = state.routines.find(r => r.id === routineId)
  const slots = rehabSlots(routine)
  if (!slots.length || !iso || iso < today || scheduledWorkoutOf(state, iso)) return false
  const ex = slots.map(({ sg, sgName, sgCircuit, sgRest, ...cfg }) => structuredClone(cfg))
  const plan = { id: uid(), name: t('Rehab') + ' · ' + routine.name, ex }
  state.scheduledWorkouts = withScheduledWorkout(state.scheduledWorkouts, iso, plan)
  return true
}

export function RehabPlan({ close, date }) {
  const S = useStore(s => s.S)
  const today = todayISO()
  const [iso, setIso] = useState(date || today)
  const [choosing, setChoosing] = useState(!!date)
  const routines = S.routines.filter(hasRehab)
  const scheduled = scheduledWorkoutOf(S, iso)
  const done = completedScheduledWorkout(S, scheduled)
  const upcoming = Object.keys(S.scheduledWorkouts || {}).filter(day =>
    day >= today && day !== iso && hasRehab(scheduledWorkoutOf(S, day))).sort()
  const picking = choosing && !scheduled && routines.length > 0
  const schedule = id => {
    let saved
    useStore.getState().update(s => { saved = scheduleRehab(s, iso, id) })
    useUI.getState().toast(saved ? t('Saved') : t('The scheduled workout is no longer available.'))
    if (saved) setChoosing(false)
  }
  const edit = id => close ? closeThenNav(close, '/plan/r/' + id) : nav('/plan/r/' + id)
  const start = id => {
    if (useStore.getState().S.active) return
    close?.()
    if (id) startFlow([id])
    else startScheduledWorkout(iso)
  }
  return <section className="rehab-plan">
    <div className="row between">
      <h3>{t('Rehab')}</h3>
      <RehabProgramsEntry beforeOpen={close} />
    </div>
    {!routines.length && <p className="small muted">{t('Add exercises from Rehab programs or mark exercises as rehab in a routine.')}</p>}
    <div className="list">
      <Row title={t('Schedule rehab')} icon="calendar">
        <DateField compact label={t('Schedule rehab')} min={today} value={iso} onChange={d => { setIso(d); setChoosing(true) }} />
      </Row>
      {scheduled ? <>
        <Row icon={hasRehab(scheduled) ? 'heart' : 'dumbbell'} title={scheduled.name}
          subtitle={done ? t('Done') : t('One-off workout')} accessory="chevron" onClick={() => { close?.(); dayOverrideSheet(iso) }} />
        {!done && hasRehab(scheduled) && iso === today && !S.active &&
          <Button icon="play" variant="tinted" onClick={() => start()}>{t('Start workout')}</Button>}
      </> : !!routines.length && <Button variant="tinted" onClick={() => setChoosing(!choosing)}>
        {choosing ? t('Cancel') : t('Schedule rehab')}
      </Button>}
    </div>
    {!picking && upcoming.length > 0 && <div className="list">
      {upcoming.map(day => <Row key={day} icon="heart" title={S.scheduledWorkouts[day].name}
        subtitle={fmtDate(day, true, true)} accessory="chevron" onClick={() => { setIso(day); setChoosing(false) }} />)}
    </div>}
    {picking ? <p className="small muted">{t('Only the marked rehab exercises will be scheduled for {0}.', fmtDate(iso, true, true))}</p>
      : !!routines.length && <h4 className="sec">{t('Your routines')}</h4>}
    {routines.map(r => {
      const count = rehabSlots(r).length
      const mixed = count !== r.ex.length
      return <div className="list" key={r.id}>
        <Row icon="heart" title={r.name} subtitle={t('rehab') + ' · ' + exCount(count)} accessory="chevron" onClick={() => edit(r.id)} />
        {picking
          ? <Button variant="tinted" icon="calendar" onClick={() => schedule(r.id)}>{t('Schedule for {0}', fmtDate(iso, true))}</Button>
          : !S.active && <Button variant="tinted" icon="play" onClick={() => start(r.id)}>
            {mixed ? t('Start full routine') : t('Start workout')}
          </Button>}
      </div>
    })}
  </section>
}

export function openRehabPlan(date) {
  useUI.getState().openSheet(close => <RehabPlan close={close} date={date} />)
}

export function HomeRehabAction() {
  return <Button size="sm" variant="ghost" icon="heart" onClick={() => openRehabPlan()}>{t('Rehab')}</Button>
}

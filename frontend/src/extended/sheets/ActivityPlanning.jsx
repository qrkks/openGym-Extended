import { useState } from 'react'
import { useStore } from '../../store/useStore.js'
import { useUI } from '../../store/useUI.js'
import { DAYN, fmtDate, exerciseNameText, todayISO, uid } from '../../lib/format.js'
import { pickedExerciseConfig, exLine } from '../../lib/history.js'
import { t, exerciseNameFor } from '../../lib/i18n.js'
import { speedUnitOf } from '../../lib/speed.js'
import { exView, viewTarget } from '../../lib/ex-unit.js'
import { exOr } from '../../lib/exercises.js'
import { SPORTS, SPORT_ICON, SPORT_LABEL } from '../../lib/activities.js'
import { RECOVERY_KINDS, RECOVERY_ICON, RECOVERY_LABEL } from '../../lib/recovery-sessions.js'
import { sportsOnWeekday, withPlannedSport } from '../lib/sport-plan.js'
import { datedActivitiesOn, withDatedActivity } from '../lib/dated-activity-plan.js'
import { scheduledWorkoutOf, completedScheduledWorkout, withScheduledWorkout } from '../lib/scheduled-workouts.js'
import { workoutLocationOf, WORKOUT_LOCATION_LABELS, isKnownWorkoutLocation } from '../../lib/workout-location.js'
import { WorkoutLocationField } from '../../components/WorkoutLocation.jsx'
import { Button, Row, TextField } from '../../components/ui.jsx'
import { activitySheet } from '../../components/ActivitySheet.jsx'
import { recoverySheet } from '../../components/RecoverySheet.jsx'
import Icon from '../../components/Icon.jsx'
import { isRehabSlot, asRehabSlot } from '../plugins/rehab/slots.js'

const S = () => useStore.getState().S
const update = (...args) => useStore.getState().update(...args)
const toast = message => useUI.getState().toast(message)

export const DATED_ACTIVITY_OPTIONS = {
  sport: { title: 'Schedule sport', kinds: SPORTS, labels: SPORT_LABEL, icons: SPORT_ICON },
  recovery: { title: 'Schedule recovery', kinds: RECOVERY_KINDS, labels: RECOVERY_LABEL, icons: RECOVERY_ICON },
}

export function DatedActivityPlan({ iso, type, close }) {
  const { title, kinds, labels, icons } = DATED_ACTIVITY_OPTIONS[type]
  const [initial] = useState(() => datedActivitiesOn(S(), iso, type))
  const [selected, setSelected] = useState(initial)
  const toggle = kind => setSelected(list => list.includes(kind) ? list.filter(x => x !== kind) : [...list, kind])
  const save = () => {
    if (iso < todayISO()) { close(); return }
    const changes = kinds.filter(kind => selected.includes(kind) !== initial.includes(kind))
    if (changes.length) update(s => {
      s.datedActivityPlan = changes.reduce((plan, kind) =>
        withDatedActivity(plan, iso, type, kind, selected.includes(kind)), s.datedActivityPlan)
    })
    close()
    if (changes.length) toast(t('Saved'))
  }
  return <>
    <h3>{t(title)}</h3>
    <div className="small muted" style={{ marginBottom: 12 }}>{fmtDate(iso, true, true)}</div>
    <div className="chips rec-kinds" role="group" aria-label={t(title)} style={{ marginBottom: 16, flexWrap: 'wrap' }}>
      {kinds.map(kind => {
        const on = selected.includes(kind)
        return <button key={kind} type="button" aria-pressed={on} onClick={() => toggle(kind)}
          className={'chip nocap ichip' + (on ? ' on' : '')}><Icon name={icons[kind]} />{t(labels[kind])}</button>
      })}
    </div>
    <Button variant="primary" icon="check" onClick={save}>{t('Save')}</Button>
  </>
}


export function ScheduledWorkout({ iso, close, openExerciseConfig, openExercisePicker, openConfirm }) {
  const st = useStore(s => s.S)
  const planned = scheduledWorkoutOf(st, iso)
  const [id] = useState(() => planned?.id || uid())
  const [initialStamp] = useState(() => planned?._ts)
  const [name, setName] = useState(() => planned?.name || t('One-off workout'))
  const [location, setLocation] = useState(() => workoutLocationOf(planned))
  const [exercises, setExercises] = useState(() => planned?.ex || [])
  const canEdit = iso >= todayISO() && !completedScheduledWorkout(st, planned) && st.active?.scheduledWorkoutId !== id
  const editExercise = (ex, index = exercises.length) => {
    const existing = exercises[index]
    openExerciseConfig(ex, existing, cfg => {
      setExercises(list => {
        const next = [...list]
        const slot = { ...cfg, id: ex.id }
        next[index] = isRehabSlot(existing, ex.id) ? asRehabSlot(slot, existing.extended.rehab.programId) : slot
        return next
      })
    }, existing ? () => setExercises(list => list.filter((_, i) => i !== index)) : null,
    null, null, null, existing ? t('Save') : t('Add exercise'), { freestyle: 'add' })
  }
  const save = value => {
    const latest = S()
    const current = scheduledWorkoutOf(latest, iso)
    if (iso < todayISO() || latest.active?.scheduledWorkoutId === id || completedScheduledWorkout(latest, current)) return
    if ((current && current.id !== id) || current?._ts !== initialStamp) {
      close()
      toast(t('The scheduled workout is no longer available.'))
      return
    }
    update(s => { s.scheduledWorkouts = withScheduledWorkout(s.scheduledWorkouts, iso, value) })
    close()
    toast(t(value ? 'Saved' : 'Removed'))
  }
  const addExercise = () => openExercisePicker((ex, quick) => {
    if (!quick) { editExercise(ex); return }
    const config = pickedExerciseConfig(ex.id, undefined, S())
    setExercises(list => [...list, { ...config, id: ex.id }])
    toast(t('“{0}” added to {1}', exerciseNameText(ex), name || t('One-off workout')))
  })
  return <>
    <h3>{t(planned ? 'One-off workout' : 'Schedule a one-off workout')}</h3>
    <div className="muted small" style={{ marginBottom: 12 }}>{fmtDate(iso, true, true)}</div>
    {canEdit ? <TextField aria-label={t('Name')} value={name} maxLength={80} onChange={e => setName(e.target.value)} />
      : <div className="tt">{name}</div>}
    {canEdit ? <WorkoutLocationField value={location} onChange={setLocation} />
      : isKnownWorkoutLocation(location) && <Row icon="mapPin" title={t('Workout location')} value={t(WORKOUT_LOCATION_LABELS[location])} />}
    <div className="list" style={{ marginBlock: 12 }}>
      {exercises.map((cfg, i) => {
        const ex = exOr(cfg.id)
        const view = exView(st, cfg.id)
        return <Row key={i} icon={isRehabSlot(cfg) ? 'heart' : 'dumbbell'} title={exerciseNameFor(ex)}
          subtitle={exLine(viewTarget(st, cfg.id, cfg), view.unit, speedUnitOf(view))}
          accessory={canEdit ? 'chevron' : undefined} onClick={canEdit ? () => editExercise(ex, i) : undefined} />
      })}
    </div>
    {canEdit && <div className="list">
      <Button icon="plus" onClick={addExercise}>{t('Add exercise')}</Button>
      <Button variant="primary" disabled={!exercises.length}
        onClick={() => save({
          id, name: name.trim() || t('One-off workout'), ex: exercises,
          ...(isKnownWorkoutLocation(location) ? { workoutLocation: location } : {}),
        })}>{t('Save')}</Button>
      {planned && <Button variant="ghost" icon="trash" onClick={() => openConfirm({
        title: t('Remove scheduled workout?'), confirmText: t('Remove'), danger: true, onConfirm: () => save(null),
      })}>{t('Remove')}</Button>}
    </div>}
  </>
}

export function DayAssignSports({ day }) {
  const st = useStore(s => s.S)
  const sports = sportsOnWeekday(st, day)
  const toggleSport = sport => update(s => {
    s.sportPlan = withPlannedSport(s.sportPlan, day, sport, !sportsOnWeekday(s, day).includes(sport))
  })
  return <>
    <h4 className="sec" id="day-assign-sports">{t('Sport')}</h4>
    <div className="chips rec-kinds" role="group" aria-labelledby="day-assign-sports" style={{ flexWrap: 'wrap' }}>
      {SPORTS.map(sport => {
        const on = sports.includes(sport)
        return <button key={sport} type="button" className={'chip nocap ichip' + (on ? ' on' : '')}
          aria-pressed={on} onClick={() => toggleSport(sport)}><Icon name={SPORT_ICON[sport]} />{t(SPORT_LABEL[sport])}</button>
      })}
    </div>
  </>
}

export const openDatedActivitySheet = (iso, type) =>
  useUI.getState().openSheet(close => <DatedActivityPlan iso={iso} type={type} close={close} />)

export const openScheduledWorkoutSheet = (iso, services) =>
  useUI.getState().openSheet(close => <ScheduledWorkout iso={iso} close={close} {...services} />)

export function openPlannedActivityOptions(iso, type, kind, { menuSheet, dayAssignSheet }) {
  const state = S()
  const today = todayISO()
  const weekday = new Date(iso + 'T12:00:00').getDay()
  const oneOff = datedActivitiesOn(state, iso, type).includes(kind)
  const weekly = type === 'sport' && sportsOnWeekday(state, weekday).includes(kind)
  if (!oneOff && !weekly) return

  const record = () => type === 'sport' ? activitySheet({ day: iso, sport: kind, planned: true }) : recoverySheet({ day: iso, kind })
  const cancel = () => {
    if (iso < todayISO() || !datedActivitiesOn(S(), iso, type).includes(kind)) return
    update(s => { s.datedActivityPlan = withDatedActivity(s.datedActivityPlan, iso, type, kind, false) })
    useUI.getState().toast(t('Removed'), {
      action: t('Undo'),
      onAction: () => update(s => {
        if (iso >= todayISO() && !datedActivitiesOn(s, iso, type).includes(kind)) {
          s.datedActivityPlan = withDatedActivity(s.datedActivityPlan, iso, type, kind, true)
        }
      }),
    })
  }
  menuSheet({
    title: t(DATED_ACTIVITY_OPTIONS[type].labels[kind]),
    subtitle: fmtDate(iso, true, true),
    items: [
      iso <= today && { icon: 'checkCircle', label: t('Record completion'), onClick: record },
      oneOff && iso >= today && {
        icon: 'xmark', danger: true, label: t('Cancel this arrangement'),
        sub: weekly ? t('Also scheduled every {0}', t(DAYN[weekday])) : undefined, onClick: cancel,
      },
      weekly && iso >= today && {
        icon: 'calendar', label: t('Edit fixed days'), sub: t('Every {0}', t(DAYN[weekday])), onClick: () => dayAssignSheet(weekday),
      },
    ],
  })
}

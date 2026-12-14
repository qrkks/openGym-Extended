import { useLayoutEffect, useRef, useState } from 'react'
import { useStore } from '../../../store/useStore.js'
import { useUI } from '../../../store/useUI.js'
import { CATALOGUE, canonicalExId } from '../../../lib/exercises.ts'
import { exCount, exerciseNameText, fmtDate, fmtNum, todayISO, uid } from '../../../lib/format.ts'
import { DEFAULT_GLYPH, glyphOf } from '../../../lib/glyphs.js'
import DateField from '../../../components/DateField.jsx'
import { scheduledWorkoutOf } from '../../lib/scheduled-workouts.js'
import { scheduledEntries } from '../../lib/workout-start.js'
import { scheduleSelection, selectedSlots } from './selection.js'
import { exerciseNameClass, exerciseNameFor, t } from '../../../lib/i18n.js'
import { closeThenNav } from '../../../lib/nav.js'
import { addToRoutine } from '../../../lib/session-routines.js'
import { REHAB_SOURCES } from './rehab-programs.js'
import { isRehabSlot } from './slots.js'
import { exerciseDetailSheet, workoutDetailSheet, startFlow } from '../../../sheets.jsx'
import { openExternal } from '../../../components/CustomMedia.jsx'
import Icon from '../../../components/Icon.jsx'
import { Thumb } from '../../../components/Media.jsx'
import { Button } from '../../../components/ui.jsx'
import Frequency from './Frequency.jsx'
import { currentPractice } from './frequency.js'
import GuideOptions from './GuideOptions.jsx'
import { guideExercise, doseLabel } from './guide-view.js'
import './RehabPrograms.css'

const byId = new Map(CATALOGUE.map(ex => [ex.id, ex]))
const visibleExercise = (item, S) => S.exMerged?.[item.id]?.into ? null : byId.get(item.id)
const routineIds = routine => new Set(routine.ex.map(ex => canonicalExId(ex?.id)))

function ProgramExerciseGroup({ programId, title, items, S, selected, toggle, settings, change }) {
  return <section className="rehab-group" aria-label={title}>
    <h4 className="sec">{title}</h4>
    <ol className="list" start={items[0].number}>
      {items.map(item => {
        const ex = guideExercise(visibleExercise(item, S))
        const variant = item.variantId && visibleExercise({ id: item.variantId }, S)
        const name = item.name ? t(item.name) : exerciseNameFor(byId.get(item.id))
        return <li className={'item rehab-row' + (ex && selected.has(item.id) ? ' is-selected' : '')} key={item.number}>
          <span className="rehab-number">{fmtNum(item.number)}</span>
          {ex ? <>
            <button type="button" className="rehab-detail" aria-haspopup="dialog" onClick={() => exerciseDetailSheet(ex)}>
              <Thumb ex={ex} />
              <span className="grow">
                <span className={`tt ${exerciseNameClass(ex)}`}>{name}</span>
                {!selected.has(item.id) && <span className="ss">{doseLabel({ ...item, ...settings[item.id] })}</span>}
                <Frequency week={currentPractice(S)} programId={programId} item={item} goal={settings[item.id]?.goal} />
                {item.cue && <span className="ss">{t(item.cue)}</span>}
                {!item.usesStick && <span className="ss capitalize">{t(ex.eq)}</span>}
              </span>
            </button>
            <label className="rehab-select">
              <input type="checkbox" aria-label={item.name ? name : exerciseNameText(ex)} checked={selected.has(ex.id)} onChange={() => toggle(ex.id)} />
            </label>
            {selected.has(item.id) && <GuideOptions original={item} item={{ ...item, ...settings[item.id] }}
              change={patch => change(item.id, patch)} />}
          </> : <span className="grow rehab-unavailable">
            <span className="tt">{name}</span>
            {variant
              ? <button type="button" className="rehab-variant" aria-haspopup="dialog" onClick={() => exerciseDetailSheet(variant)}>{t('Bodyweight version in the library')}<Icon name="chevronRight" /></button>
              : <span className="ss">{t('Not in the exercise library')}</span>}
          </span>}
        </li>
      })}
    </ol>
  </section>
}

function ProgramExerciseSheet({ program, sourceName, back, close, date }) {
  const title = t(program.title)
  const S = useStore(s => s.S)
  const [selected, setSelected] = useState(() => new Set())
  const [settings, setSettings] = useState({})
  const change = (id, patch) => setSettings(prev => ({ ...prev, [id]: { ...prev[id], ...patch } }))
  const [choosingRoutine, setChoosingRoutine] = useState(false)
  const [scheduling, setScheduling] = useState(false)
  const [iso, setIso] = useState(date || todayISO())
  const occupied = scheduledWorkoutOf(S, iso)
  const active = S.active
  const step = useRef(null)
  const scroll = useRef(null)
  const action = useRef(null)
  const heading = useRef(null)

  useLayoutEffect(() => {
    const sheet = heading.current?.closest('.sheet')
    if (sheet) sheet.scrollTop = 0
    heading.current?.focus({ preventScroll: true })
  }, [])

  useLayoutEffect(() => {
    if (scroll.current == null) return
    const sheet = (choosingRoutine ? step.current : action.current)?.closest('.sheet')
    if (sheet) sheet.scrollTop = choosingRoutine ? 0 : scroll.current
    if (choosingRoutine) step.current?.focus({ preventScroll: true })
    else {
      scroll.current = null
      action.current?.focus({ preventScroll: true })
    }
  }, [choosingRoutine])

  const toggle = id => setSelected(current => {
    const next = new Set(current)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })
  const chosen = program.groups.flatMap(group => group.items)
    .filter(item => selected.has(item.id) && visibleExercise(item, S))
    .map(item => ({ ...item, ...settings[item.id] }))
  const ready = chosen.length > 0 && chosen.every(item => item.sets && (item.mode === 'time' ? item.sec : item.reps))

  const start = () => {
    const { S: current, update } = useStore.getState()
    const { toast } = useUI.getState()
    const ex = selectedSlots(chosen, program.id, current)
    if (!ex.length || current.active?.id !== active?.id) return toast(t('Not available right now.'))
    if (!current.active) {
      close()
      startFlow([], { oneOff: { name: title, ex } })
      return
    }
    if (current.active.editingWorkoutId || current.active.backfill) return
    // A strength slot with the same ID is independent. Skip only existing rehab slots.
    const existing = new Set(current.active.entries.filter(e => isRehabSlot(e.target, e.id)).map(e => e.id))
    const entries = scheduledEntries(current, { ex: ex.filter(cfg => !existing.has(cfg.id)) })
    if (!entries.length) return toast(t('Already in this workout'))
    update(state => { state.active.entries.push(...entries) })
    closeThenNav(close, '/workout')
  }

  const schedule = () => {
    let saved = false
    useStore.getState().update(state => {
      saved = scheduleSelection(state, iso, title, selectedSlots(chosen, program.id, state))
    })
    if (saved) close()
    useUI.getState().toast(saved ? t('Scheduled for {0}', fmtDate(iso, true)) : t('Not available right now.'))
  }

  const save = routineId => {
    const { update } = useStore.getState()
    let result
    update(state => {
      const routine = routineId == null
        ? { id: uid(), name: title, emoji: DEFAULT_GLYPH, ex: [] }
        : state.routines.find(r => r.id === routineId)
      if (!routine) return
      const existing = routineIds(routine)
      const configs = selectedSlots(chosen.filter(item => !existing.has(item.id)), program.id, state)
      const count = addToRoutine(routine, configs)
      if (count && routineId == null) state.routines.push(routine)
      result = { id: routine.id, name: routine.name, count }
    })
    const { toast } = useUI.getState()
    if (!result) {
      toast(t('Not available right now.'))
      return
    }
    if (!result.count) {
      toast(t('Already in your routines.'))
      return
    }
    closeThenNav(close, '/plan/r/' + result.id)
    toast(t('Added to “{0}”', result.name))
  }

  return <div className="rehab-topic">
    <header className="rehab-heading">
      {!choosingRoutine && <button type="button" className="iconbtn" aria-label={t('Back')} onClick={back}><Icon name="chevronLeft" /></button>}
      <h3 ref={heading} tabIndex={-1}>{title}</h3>
      <button type="button" className="iconbtn" aria-label={t('Close')} onClick={close}><Icon name="xmark" /></button>
    </header>
    {choosingRoutine ? <>
      <Button variant="ghost" size="sm" onClick={() => setChoosingRoutine(false)}>{t('Back')}</Button>
      <h4 className="sec" ref={step} tabIndex={-1}>{t('Add to my plan')}</h4>
      <div className="list">
        {S.routines.map(routine => {
          const ids = routineIds(routine)
          const count = chosen.filter(item => !ids.has(item.id)).length
          return <button type="button" key={routine.id} className="item rehab-destination" disabled={!count} onClick={() => save(routine.id)}>
            <span className="lrow-i"><Icon name={glyphOf(routine.emoji)} /></span>
            <span className="grow"><span className="tt">{routine.name}</span><span className="ss">{count ? exCount(count) : t('already in')}</span></span>
            <Icon name="plus" className="chev" />
          </button>
        })}
        <button type="button" className="item rehab-destination" disabled={!ready} onClick={() => save()}>
          <span className="lrow-i"><Icon name="plusCircle" /></span>
          <span className="grow"><span className="tt">{t('New routine')}</span><span className="ss">{exCount(chosen.length)}</span></span>
          <Icon name="plus" className="chev" />
        </button>
      </div>
    </> : <>
      <div className="rehab-intro">
        <div className="small muted">{t(program.guidance)} {t('Example settings. Select an exercise to edit its dose and side.')}</div>
        <Button variant="tinted" size="sm" onClick={() => openExternal(program.url)}>{sourceName}</Button>
      </div>
      {program.groups.map(group => <ProgramExerciseGroup programId={program.id} key={group.title}
        title={t(group.title)} items={group.items} S={S} selected={selected} toggle={toggle} settings={settings} change={change} />)}
      <footer className="rehab-actions">
        <span className="small muted" role="status">{t('{0} selected', fmtNum(chosen.length))}</span>
        {scheduling ? <>
          <DateField compact label={t('Schedule rehab')} min={todayISO()} value={iso} onChange={setIso} />
          {occupied && <span className="small muted rehab-occupied" role="status">{t('Already scheduled: {0}', occupied.name)}</span>}
          <Button variant="ghost" type="button" onClick={() => setScheduling(false)}>{t('Cancel')}</Button>
          <Button variant="primary" type="button" disabled={!iso || iso < todayISO() || !!occupied || !ready}
            onClick={schedule}>{iso ? t('Schedule for {0}', fmtDate(iso, true)) : t('Schedule rehab')}</Button>
        </> : <>
          <Button variant="primary" icon={active ? 'plus' : 'play'} type="button"
            disabled={!ready || !!active?.editingWorkoutId || !!active?.backfill} onClick={start}>
            {active ? t('Add to current workout') : t('Start now')}
          </Button>
          <Button variant="tinted" size="sm" type="button" ref={action} disabled={!ready} onClick={e => {
            scroll.current = e.currentTarget.closest('.sheet')?.scrollTop || 0
            setChoosingRoutine(true)
          }}>{t('Add to my plan')}</Button>
          <Button variant="tinted" size="sm" type="button" disabled={!ready} onClick={() => setScheduling(true)}>
            {t('Schedule rehab')}
          </Button>
        </>}
      </footer>
    </>}
  </div>
}

// Derive the hub from the current routines and saved targets. A renamed or
// deleted routine must not change which completed entries were rehabilitation.
function MyRehab({ close }) {
  const state = useStore(s => s.S)
  const routines = (state.routines || []).map(routine => ({
    routine, count: (routine.ex || []).filter(cfg => isRehabSlot(cfg)).length,
  })).filter(row => row.count)
  const recent = []
  const workouts = state.workouts || []
  for (let i = workouts.length - 1; i >= 0 && recent.length < 3; i--) {
    const workout = workouts[i]
    const count = workout?.entries?.filter(e => isRehabSlot(e?.target, e?.id)).length
    if (count) recent.push({ workout, count })
  }
  return <>
    {!!routines.length && <section className="rehab-group">
      <h4 className="sec">{t('Your routines')}</h4>
      <div className="list">{routines.map(({ routine, count }) =>
        <button className="item rehab-program" type="button" key={routine.id}
          onClick={() => closeThenNav(close, '/plan/r/' + routine.id)}>
          <span className="grow"><span className="tt">{routine.name}</span>
            <span className="ss">{t('rehab')} · {exCount(count)}</span></span>
          <Icon name="chevronRight" className="chev" />
        </button>)}</div>
    </section>}
    {!!recent.length && <section className="rehab-group">
      <h4 className="sec">{t('Recent workouts')}</h4>
      <div className="list">{recent.map(({ workout, count }) =>
        <button className="item rehab-program" type="button" key={workout.id}
          onClick={() => workoutDetailSheet(workout)}>
          <span className="grow"><span className="tt">{fmtDate(workout.d, true, true)}</span>
            <span className="ss">{t('rehab')} · {exCount(count)}</span></span>
          <Icon name="chevronRight" className="chev" />
        </button>)}</div>
    </section>}
  </>
}

function RehabProgramsSheet({ close, date }) {
  const [selected, setSelected] = useState(null)
  const lastProgram = useRef(null)
  const lastButton = useRef(null)

  useLayoutEffect(() => {
    if (!selected) lastButton.current?.focus()
  }, [selected])

  if (selected) return <ProgramExerciseSheet key={selected.program.id} program={selected.program}
    sourceName={selected.sourceName} date={date} back={() => setSelected(null)} close={close} />

  return <div className="rehab-topic">
    <header className="rehab-heading">
      <h3>{t('Rehab programs')}</h3>
      <button type="button" className="iconbtn" aria-label={t('Close')} onClick={close}><Icon name="xmark" /></button>
    </header>
    <MyRehab close={close} />
    {REHAB_SOURCES.map(source => <section className="rehab-group" key={source.name} aria-label={source.name}>
      <h4 className="sec">{source.name}</h4>
      {source.regions.map(({ title: region, programs }) => <section key={region} className="rehab-group">
        <h5 className="sec">{t(region)}</h5>
        <div className="list">
          {programs.map(program => <button key={program.id} type="button" className="item rehab-program"
            ref={program.id === lastProgram.current ? lastButton : null} onClick={() => {
              lastProgram.current = program.id
              setSelected({ program, sourceName: source.name })
            }}>
            <span className="tt grow">{t(program.title)}</span>
            <Icon name="chevronRight" className="chev" />
          </button>)}
        </div>
      </section>)}
    </section>)}
  </div>
}

export const openRehabPrograms = date => useUI.getState().openSheet(close =>
  <RehabProgramsSheet close={close} date={typeof date === 'string' ? date : undefined} />)

export default function RehabProgramsEntry({ beforeOpen, date } = {}) {
  return <Button size="sm" variant="tinted" icon="heart" type="button" aria-haspopup="dialog"
    onClick={() => { beforeOpen?.(); openRehabPrograms(date) }}>
    {t('Rehab programs')}
  </Button>
}

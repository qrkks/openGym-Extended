import { useLayoutEffect, useRef, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { CATALOGUE, canonicalExId } from '../lib/exercises.js'
import { exCount, exerciseNameText, fmtNum, uid } from '../lib/format.js'
import { DEFAULT_GLYPH, glyphOf } from '../lib/glyphs.js'
import { pickedExerciseConfig } from '../lib/history.js'
import { exerciseNameClass, exerciseNameFor, t } from '../lib/i18n.js'
import { closeThenNav } from '../lib/nav.js'
import { addToRoutine } from '../lib/session-routines.js'
import { REHAB_SOURCES } from '../lib/rehab-programs.js'
import { exerciseDetailSheet } from '../sheets.jsx'
import { openExternal } from './CustomMedia.jsx'
import Icon from './Icon.jsx'
import { Thumb } from './Media.jsx'
import { Button } from './ui.jsx'
import './RehabPrograms.css'

const byId = new Map(CATALOGUE.map(ex => [ex.id, ex]))
const visibleExercise = (item, S) => S.exMerged?.[item.id]?.into ? null : byId.get(item.id)
const routineIds = routine => new Set(routine.ex.map(ex => canonicalExId(ex?.id)))

function ProgramExerciseGroup({ title, items, S, selected, toggle }) {
  return <section className="rehab-group" aria-label={title}>
    <h4 className="sec">{title}</h4>
    <ol className="list" start={items[0].number}>
      {items.map(item => {
        const ex = visibleExercise(item, S)
        const variant = item.variantId && visibleExercise({ id: item.variantId }, S)
        const name = item.name ? t(item.name) : exerciseNameFor(byId.get(item.id))
        return <li className={'item rehab-row' + (ex && selected.has(item.id) ? ' is-selected' : '')} key={item.number}>
          <span className="rehab-number">{fmtNum(item.number)}</span>
          {ex ? <>
            <button type="button" className="rehab-detail" aria-haspopup="dialog" onClick={() => exerciseDetailSheet(ex)}>
              <Thumb ex={ex} />
              <span className="grow">
                <span className={`tt ${exerciseNameClass(ex)}`}>{name}</span>
                {!item.usesStick && <span className="ss capitalize">{t(ex.eq)}</span>}
              </span>
            </button>
            <label className="rehab-select">
              <input type="checkbox" aria-label={item.name ? name : exerciseNameText(ex)} checked={selected.has(ex.id)} onChange={() => toggle(ex.id)} />
            </label>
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

function ProgramExerciseSheet({ program, sourceName, back, close }) {
  const title = t(program.title)
  const S = useStore(s => s.S)
  const [selected, setSelected] = useState(() => new Set())
  const [choosingRoutine, setChoosingRoutine] = useState(false)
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
  const chosen = program.groups.flatMap(group => group.items).filter(item => selected.has(item.id) && visibleExercise(item, S))

  const save = routineId => {
    const { update } = useStore.getState()
    let result
    update(state => {
      const routine = routineId == null
        ? { id: uid(), name: title, emoji: DEFAULT_GLYPH, ex: [] }
        : state.routines.find(r => r.id === routineId)
      if (!routine) return
      const existing = routineIds(routine)
      const configs = chosen.filter(item => !existing.has(item.id) && visibleExercise(item, state)).map(({ id, mode, side = true }) => {
        const cfg = pickedExerciseConfig(id, mode, state)
        const reps = side && mode === 'reps' && !cfg.side ? { reps: cfg.reps * 2 } : {}
        return { id, ...cfg, ...reps, side, prog: 'off' }
      })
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
        <button type="button" className="item rehab-destination" disabled={!chosen.length} onClick={() => save()}>
          <span className="lrow-i"><Icon name="plusCircle" /></span>
          <span className="grow"><span className="tt">{t('New routine')}</span><span className="ss">{exCount(chosen.length)}</span></span>
          <Icon name="plus" className="chev" />
        </button>
      </div>
    </> : <>
      <div className="rehab-intro">
        <div className="small muted">{t(program.guidance)}</div>
        <Button variant="tinted" size="sm" onClick={() => openExternal(program.url)}>{sourceName}</Button>
      </div>
      {program.groups.map(group => <ProgramExerciseGroup key={group.title}
        title={t(group.title)} items={group.items} S={S} selected={selected} toggle={toggle} />)}
      <footer className="rehab-actions">
        <span className="small muted" role="status">{t('{0} selected', fmtNum(chosen.length))}</span>
        <Button variant="primary" icon="plus" type="button" ref={action} disabled={!chosen.length} onClick={e => {
          scroll.current = e.currentTarget.closest('.sheet')?.scrollTop || 0
          setChoosingRoutine(true)
        }}>{t('Add to my plan')}</Button>
      </footer>
    </>}
  </div>
}

function RehabProgramsSheet({ close }) {
  const [selected, setSelected] = useState(null)
  const lastProgram = useRef(null)
  const lastButton = useRef(null)

  useLayoutEffect(() => {
    if (!selected) lastButton.current?.focus()
  }, [selected])

  if (selected) return <ProgramExerciseSheet key={selected.program.id} program={selected.program}
    sourceName={selected.sourceName} back={() => setSelected(null)} close={close} />

  return <div className="rehab-topic">
    <header className="rehab-heading">
      <h3>{t('Rehab programs')}</h3>
      <button type="button" className="iconbtn" aria-label={t('Close')} onClick={close}><Icon name="xmark" /></button>
    </header>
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

export default function RehabProgramsEntry() {
  return <Button size="sm" variant="tinted" icon="heart" type="button" aria-haspopup="dialog"
    onClick={() => useUI.getState().openSheet(close => <RehabProgramsSheet close={close} />)}>
    {t('Rehab programs')}
  </Button>
}

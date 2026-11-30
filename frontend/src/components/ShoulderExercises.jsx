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
import { exerciseDetailSheet } from '../sheets.jsx'
import { openExternal } from './CustomMedia.jsx'
import Icon from './Icon.jsx'
import { Thumb } from './Media.jsx'
import { Button } from './ui.jsx'
import './ShoulderExercises.css'

const SOURCE = 'https://www.orthoinfo.org/bodypart/shoulder/rotator-cuff-and-shoulder-conditioning-program/'
const topicTitle = () => t('Shoulder and rotator cuff exercises')

// AAOS order, with the catalogue ID and existing logging mode for each verified match.
const stretching = [
  { number: 1, id: '6438', mode: 'reps' },
  { number: 2, id: '1793', mode: 'time' },
  { number: 3, name: () => t('Passive shoulder internal rotation') },
  { number: 4, id: '9181', mode: 'time', usesStick: true },
  { number: 5, id: '11374', mode: 'time' },
]
const strengthening = [
  { number: 6, id: '0988', mode: 'reps' },
  { number: 7, id: '8363', mode: 'reps' },
  { number: 8, id: '8360', mode: 'reps' },
  { number: 9, id: '8361', mode: 'reps' },
  { number: 10, id: '6757', mode: 'reps' },
  { number: 11, id: '4343', mode: 'reps' },
  { number: 12, name: () => t('Trapezius strengthening') },
  { number: 13, name: () => t('Prone scapular setting') },
  { number: 14, name: () => t('Prone scapular retraction and protraction') },
  { number: 15, id: '0345', mode: 'reps' },
  { number: 16, name: () => t('Supine shoulder internal and external rotation') },
  { number: 17, id: '0863', mode: 'reps' },
  { number: 18, name: () => t('Weighted side-lying shoulder internal rotation'), variantId: '7213' },
]
const byId = new Map(CATALOGUE.map(ex => [ex.id, ex]))
const visibleExercise = (item, S) => S.exMerged?.[item.id]?.into ? null : byId.get(item.id)
const routineIds = routine => new Set(routine.ex.map(ex => canonicalExId(ex?.id)))

function ShoulderExerciseGroup({ title, items, S, selected, toggle }) {
  return <section className="shoulder-group" aria-label={title}>
    <h4 className="sec">{title}</h4>
    <ol className="list" start={items[0].number}>
      {items.map(item => {
        const ex = visibleExercise(item, S)
        const variant = item.variantId && visibleExercise({ id: item.variantId }, S)
        const name = item.name?.() ?? exerciseNameFor(byId.get(item.id))
        return <li className={'item shoulder-row' + (ex && selected.has(item.id) ? ' is-selected' : '')} key={item.number}>
          <span className="shoulder-number">{fmtNum(item.number)}</span>
          {ex ? <>
            <button type="button" className="shoulder-detail" aria-haspopup="dialog" onClick={() => exerciseDetailSheet(ex)}>
              <Thumb ex={ex} />
              <span className="grow">
                <span className={`tt ${exerciseNameClass(ex)}`}>{exerciseNameFor(ex)}</span>
                {!item.usesStick && <span className="ss capitalize">{t(ex.eq)}</span>}
              </span>
            </button>
            <label className="shoulder-select">
              <input type="checkbox" aria-label={exerciseNameText(ex)} checked={selected.has(ex.id)} onChange={() => toggle(ex.id)} />
            </label>
          </> : <span className="grow shoulder-unavailable">
            <span className="tt">{name}</span>
            {variant
              ? <button type="button" className="shoulder-variant" aria-haspopup="dialog" onClick={() => exerciseDetailSheet(variant)}>{t('Bodyweight version in the library')}<Icon name="chevronRight" /></button>
              : <span className="ss">{t('Not in the exercise library')}</span>}
          </span>}
        </li>
      })}
    </ol>
  </section>
}

function ShoulderExercisesSheet({ close }) {
  const S = useStore(s => s.S)
  const [selected, setSelected] = useState(() => new Set())
  const [choosingRoutine, setChoosingRoutine] = useState(false)
  const step = useRef(null)
  const scroll = useRef(null)
  const action = useRef(null)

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
  const chosen = [...stretching, ...strengthening].filter(item => selected.has(item.id) && visibleExercise(item, S))

  const save = routineId => {
    const { update } = useStore.getState()
    let result
    update(state => {
      const routine = routineId == null
        ? { id: uid(), name: topicTitle(), emoji: DEFAULT_GLYPH, ex: [] }
        : state.routines.find(r => r.id === routineId)
      if (!routine) return
      const existing = routineIds(routine)
      const configs = chosen.filter(item => !existing.has(item.id) && visibleExercise(item, state)).map(({ id, mode }) => {
        const cfg = pickedExerciseConfig(id, mode, state)
        const reps = mode === 'reps' && !cfg.side ? { reps: cfg.reps * 2 } : {}
        return { id, ...cfg, ...reps, side: true, prog: 'off' }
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

  return <div className="shoulder-topic">
    <header className="shoulder-heading">
      <h3>{topicTitle()}</h3>
      <button type="button" className="iconbtn" aria-label={t('Close')} onClick={close}><Icon name="xmark" /></button>
    </header>
    {choosingRoutine ? <>
      <Button variant="ghost" size="sm" onClick={() => setChoosingRoutine(false)}>{t('Back')}</Button>
      <h4 className="sec" ref={step} tabIndex={-1}>{t('Add to my plan')}</h4>
      <div className="list">
        {S.routines.map(routine => {
          const ids = routineIds(routine)
          const count = chosen.filter(item => !ids.has(item.id)).length
          return <button type="button" key={routine.id} className="item shoulder-destination" disabled={!count} onClick={() => save(routine.id)}>
            <span className="lrow-i"><Icon name={glyphOf(routine.emoji)} /></span>
            <span className="grow"><span className="tt">{routine.name}</span><span className="ss">{count ? exCount(count) : t('already in')}</span></span>
            <Icon name="plus" className="chev" />
          </button>
        })}
        <button type="button" className="item shoulder-destination" disabled={!chosen.length} onClick={() => save()}>
          <span className="lrow-i"><Icon name="plusCircle" /></span>
          <span className="grow"><span className="tt">{t('New routine')}</span><span className="ss">{exCount(chosen.length)}</span></span>
          <Icon name="plus" className="chev" />
        </button>
      </div>
    </> : <>
      <div className="shoulder-intro">
        <div className="small muted">{t('Choose exercises with your doctor or physical therapist.')}</div>
        <Button variant="tinted" size="sm" onClick={() => openExternal(SOURCE)}>AAOS · OrthoInfo</Button>
      </div>
      <ShoulderExerciseGroup title={t('Stretching and mobility')} items={stretching} S={S} selected={selected} toggle={toggle} />
      <ShoulderExerciseGroup title={t('Strengthening')} items={strengthening} S={S} selected={selected} toggle={toggle} />
      <footer className="shoulder-actions">
        <span className="small muted" role="status">{t('{0} selected', fmtNum(chosen.length))}</span>
        <Button variant="primary" icon="plus" type="button" ref={action} disabled={!chosen.length} onClick={e => {
          scroll.current = e.currentTarget.closest('.sheet')?.scrollTop || 0
          setChoosingRoutine(true)
        }}>{t('Add to my plan')}</Button>
      </footer>
    </>}
  </div>
}

export default function ShoulderExercisesEntry() {
  return <button type="button" className="shoulder-entry" aria-haspopup="dialog"
    onClick={() => useUI.getState().openSheet(close => <ShoulderExercisesSheet close={close} />)}>
    <span className="shoulder-entry-icon"><Icon name="figureStrength" /></span>
    <span className="grow">
      <span className="tt">{topicTitle()}</span>
      <span className="ss">AAOS · OrthoInfo</span>
    </span>
    <Icon name="chevronRight" className="chev" />
  </button>
}

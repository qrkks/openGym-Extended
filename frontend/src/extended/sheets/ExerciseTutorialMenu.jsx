import { useEffect, useId, useRef, useState } from 'react'
import { useStore } from '../../store/useStore.js'
import { useUI } from '../../store/useUI.js'
import { uid } from '../../lib/format.ts'
import { t } from '../../lib/i18n.js'
import { useSheetKeyboard } from '../../lib/use-sheet-keyboard.js'
import { Button, TextField } from '../../components/ui.jsx'
import { chineseTutorialQuery, tutorialWebUrl, openAndroidTutorialSearch, parseTutorialShare, tutorialProvider, tutorialLinksOf, setTutorialLink } from '../../lib/exercise-tutorials.js'
import { platformNow } from '../../lib/platform-now.js'
import { openExternal } from '../../components/CustomMedia.jsx'

function ExerciseTutorialLinkEditor({ ex, saved, close }) {
  const id = useId()
  const field = useRef(null)
  const onFocus = useSheetKeyboard(field, true, { reveal: true })
  const [draft, setDraft] = useState(saved?.url || '')
  const [title, setTitle] = useState(saved?.title || '')
  const preserveTitle = useRef(!!saved?.title)
  const [error, setError] = useState('')
  const update = useStore(s => s.update)

  const changeLink = (value, suggestedTitle) => {
    setDraft(value)
    setError('')
    if (!preserveTitle.current) setTitle(suggestedTitle)
  }

  const commit = link => {
    const key = saved ? saved.id : uid()
    update(s => setTutorialLink(s, ex, key, link))
    close()
  }
  const showError = message => {
    setError(message)
    field.current?.focus()
  }

  return <form onSubmit={e => {
    e.preventDefault()
    const url = parseTutorialShare(draft)?.url
    if (!url) return showError(t('Paste a valid video link.'))
    if (tutorialLinksOf(useStore.getState().S, ex).some(link => link.id !== saved?.id && link.url === url)) {
      return showError(t('This tutorial link is already saved.'))
    }
    commit({ url, title })
  }}>
    <h3>{saved ? t('Edit tutorial link') : t('Add tutorial link')}</h3>
    <label className="small muted" htmlFor={id}>{t('Tutorial link')}</label>
    <TextField id={id} ref={field} type="text" inputMode="url" dir="ltr"
      autoCapitalize="off" autoCorrect="off" spellCheck={false} value={draft} onFocus={onFocus}
      aria-invalid={!!error || undefined} aria-describedby={error ? id + '-error' : undefined}
      onPaste={e => {
        const share = parseTutorialShare(e.clipboardData.getData('text/plain'))
        if (!share) return
        e.preventDefault()
        changeLink(share.url, share.title)
      }}
      onChange={e => {
        const value = e.target.value
        changeLink(value, parseTutorialShare(value)?.title || '')
      }} />
    {error && <div id={id + '-error'} className="small" role="alert" style={{ color: 'var(--red)' }}>
      {error}
    </div>}
    <label className="small muted" htmlFor={id + '-title'} style={{ display: 'block', marginTop: 10 }}>{t('Tutorial title (optional)')}</label>
    <TextField id={id + '-title'} type="text" maxLength={100} value={title} onFocus={onFocus}
      onChange={e => { preserveTitle.current = true; setTitle(e.target.value) }} />
    <Button type="submit" variant="primary" style={{ marginTop: 14 }}>{t('Save')}</Button>
    {saved && <Button type="button" variant="ghost" icon="trash" style={{ marginTop: 6 }} onClick={() => commit(null)}>{t('Remove')}</Button>}
  </form>
}

function tutorialLinkItem(link) {
  const host = new URL(link.url).hostname
  const provider = tutorialProvider(host)
  const platform = provider === 'bilibili' ? t('Bilibili') : provider === 'douyin' ? t('Douyin') : host
  return { label: link.title || platform, sub: link.title ? platform : <bdi dir="ltr" style={{ overflowWrap: 'anywhere' }}>{link.url}</bdi> }
}

function EditExerciseTutorials({ ex, close, MenuSheet }) {
  const links = tutorialLinksOf(useStore(s => s.S), ex)
  return <MenuSheet close={close} title={t('Manage tutorial links')} items={links.map(link => ({
    ...tutorialLinkItem(link), icon: 'pencil', chevron: true,
    onClick: () => useUI.getState().openSheet(close => <ExerciseTutorialLinkEditor ex={ex} saved={link} close={close} />),
  }))} />
}

export function ExerciseTutorialMenu({ ex, youtubeUrl, close, MenuSheet }) {
  const links = tutorialLinksOf(useStore(s => s.S), ex)
  const [names, setNames] = useState(null)
  useEffect(() => {
    let active = true
    import('../../exercise-names/zh.js').then(pack => {
      if (active) setNames(pack.default)
    }, () => {
      if (active) setNames({})
    })
    return () => { active = false }
  }, [])

  const open = provider => {
    const query = chineseTutorialQuery(ex, names)
    const openWeb = () => openExternal(tutorialWebUrl(provider, query))
    if (platformNow() !== 'android') {
      openWeb()
      return
    }
    openAndroidTutorialSearch(provider, query).then(opened => { if (!opened) openWeb() })
  }

  return <MenuSheet close={close} title={t('Video tutorials')} sections={[
    { title: t('Saved tutorials'), items: links.map(link => ({
      ...tutorialLinkItem(link), icon: 'play', onClick: () => openExternal(link.url),
    })) },
    { items: [
      { icon: 'link', label: t('Add tutorial link'),
        onClick: () => useUI.getState().openSheet(close => <ExerciseTutorialLinkEditor ex={ex} close={close} />) },
      !!links.length && { icon: 'pencil', label: t('Manage tutorial links'), chevron: true,
        onClick: () => useUI.getState().openSheet(close => <EditExerciseTutorials MenuSheet={MenuSheet} ex={ex} close={close} />) },
    ] },
    { title: t('Search for exercise tutorials'), items: [
      { icon: 'play', label: t('Bilibili'), disabled: names === null, onClick: () => open('bilibili') },
      { icon: 'play', label: t('Douyin'), disabled: names === null, onClick: () => open('douyin') },
      { icon: 'play', label: 'YouTube', onClick: () => openExternal(youtubeUrl) },
    ] },
  ]} />
}

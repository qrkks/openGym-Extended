import { useRef } from 'react'
import { useStore } from '../../store/useStore.js'
import { t } from '../../lib/i18n.js'
import Icon from '../../components/Icon.jsx'
import { openSelectSheet } from '../../components/ui.jsx'
import { coachPresets, LEGACY_COACH_PRESET } from '../../lib/coach-device.js'
import { getApiKey } from '../../lib/coach-secrets.js'
import { HTTP_PROVIDERS } from '../../../../api/coach/core/providers.js'

function modelOption(preset) {
  const provider = HTTP_PROVIDERS[preset.provider]
  let endpoint = provider?.label || preset.provider
  if (preset.baseUrl) {
    try { endpoint = new URL(preset.baseUrl).host } catch { /* use the provider name */ }
  }
  const model = preset.model || provider?.defaultModel
  return { value: preset.id, label: preset.name || model || endpoint,
    subtitle: [preset.name && model, endpoint].filter(Boolean).join(' · ') }
}

export function useCoachModel({ coachLocal, deviceCoach, status, busy, setBusy, toast }) {
  const { model: polledModel, activePresetId: polledPresetId, refresh, job } = status
  const switchingPreset = useRef(false)
  const presets = deviceCoach ? coachPresets(coachLocal) : []
  const canSwitchModel = presets.length > 1
  const activePresetId = coachLocal?.activePresetId
  const model = deviceCoach
    ? (polledPresetId === activePresetId ? polledModel : null) ?? coachLocal.model
    : polledModel

  const pickModel = () => openSelectSheet({
    title: t('Pick a model'),
    value: activePresetId,
    options: presets.map(preset => modelOption(preset.id === activePresetId ? { ...preset, model } : preset)),
    onChange: async id => {
      if (switchingPreset.current || id === activePresetId) return
      switchingPreset.current = true
      setBusy(true)
      try {
        const { coachLocal: current, setCoachLocal } = useStore.getState()
        const preset = coachPresets(current).find(p => p.id === id)
        const provider = HTTP_PROVIDERS[preset?.provider]
        if (current?.mode !== 'byok' || !provider) throw new Error(t('Could not save'))
        const { credentialId } = preset
        const needsKey = !provider.keyOptional || (credentialId && credentialId !== LEGACY_COACH_PRESET)
        if (needsKey && (!credentialId || !(await getApiKey(credentialId)))) {
          throw new Error(t('Enter your API key'))
        }
        if ((await refresh())?.job) throw new Error(t('The Coach is already thinking about your training.'))
        await setCoachLocal(device => {
          const saved = device.presets.find(p => p.id === id)
          if (device.mode !== 'byok' || !saved || saved.credentialId !== credentialId) {
            throw new Error(t('Could not save'))
          }
          return { activePresetId: id }
        }, { strict: true })
        await refresh()
      } catch (e) { toast(e?.message || t('Could not save')) }
      finally {
        switchingPreset.current = false
        setBusy(false)
      }
    }
  })

  const modelLabel = model ? <>{t('Model')} · <bdi>{model}</bdi></> : t('Pick a model')
  const indicator = canSwitchModel
    ? <button type="button" className="chat-st chat-model chat-model-picker" aria-haspopup="dialog"
        aria-label={model ? `${t('Pick a model')} · ${model}` : undefined} disabled={busy || !!job} onClick={pickModel}>
        <span>{modelLabel}</span><Icon name="chevronDown" />
      </button>
    : model && <div className="chat-st chat-model">{modelLabel}</div>
  return { indicator, switchingPreset }
}

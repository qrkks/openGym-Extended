import { useEffect, useState } from 'react'
import { uid } from '../../lib/format.ts'
import { t } from '../../lib/i18n.js'
import { getApiKey, setApiKey, clearApiKey } from '../../lib/coach-secrets.js'
import { coachPresets } from '../../lib/coach-device.js'
import { HTTP_PROVIDERS, baseUrlFor, validateBaseUrl, phoneMayCall, priceTier } from '../../../../api/coach/core/providers.js'
import { Section, Row, Button, TextField } from '../../components/ui.jsx'

const TIER = { free: () => t('free'), low: () => '$', mid: () => '$$', high: () => '$$$' }
const tierOf = (m, prices) => { const k = priceTier(m, prices && prices[m]); return k ? TIER[k]() : '' }
const endpointFor = (provider, baseUrl) => baseUrlFor(provider, { providerOptions: { [provider]: { baseUrl } } })
const presetLabel = p => p.name || p.model || HTTP_PROVIDERS[p.provider]?.label || p.provider

export const cleartextRefused = () => t('Plain http:// only works for an address on your home network, like 192.168.x.x, a .local name or a Tailscale 100.x address. Anything on the internet needs https://.')

export const hostOf = url => { try { return new URL(url).host } catch { return '' } }

// Provider discovery and sign-in stay in CoachSetup. This draft owns the exact
// endpoint/credential pairing and publishes a preset only after its key is stored.
export function useCoachPresets({
  coachLocal, setCoachLocal, busy, setBusy, cardFor, resetDiscovery, toast, onSaved, onTest,
}) {
  const presets = coachPresets(coachLocal)
  const initialPreset = presets.find(p => p.id === coachLocal?.activePresetId) || presets[0]
  const [presetId, setPresetId] = useState(initialPreset?.id || null)
  const [name, setName] = useState(initialPreset?.name || '')
  const [provider, setProvider] = useState(initialPreset?.provider || 'anthropic')
  const [baseUrl, setBaseUrl] = useState(initialPreset?.baseUrl || '')
  const [model, setModel] = useState(initialPreset?.model || '')
  const [key, setKey] = useState('')
  const [storedKeyId, setStoredKeyId] = useState(null)
  const [models, setModels] = useState(null)
  const [prices, setPrices] = useState(null)
  const [card, setCard] = useState(cardFor(initialPreset?.provider || 'anthropic'))

  const draft = presets.find(p => p.id === presetId)
  const draftKeyId = draft?.credentialId
  useEffect(() => {
    let current = true
    setStoredKeyId(null)
    if (draftKeyId) getApiKey(draftKeyId).then(k => {
      if (current && k) setStoredKeyId(draftKeyId)
    }).catch(() => {})
    return () => { current = false }
  }, [draftKeyId])

  const meta = HTTP_PROVIDERS[provider] || {}
  const selectedModel = model.trim()
  const endpoint = validateBaseUrl(meta.baseUrl || meta.regionalBases ? baseUrl : '')
  const host = hostOf(endpointFor(provider, baseUrl))
  // A saved credential belongs to this provider and exact base URL, including its path.
  const reusableKeyId = endpoint.ok && draft?.provider === provider &&
    endpointFor(provider, endpoint.value) === endpointFor(draft.provider, draft.baseUrl) ? draftKeyId : null
  const hasKey = !!reusableKeyId && reusableKeyId === storedKeyId
  const activePresetId = coachLocal?.mode === 'byok' ? initialPreset?.id : null
  const canUseSaved = draft && draft.id !== activePresetId && draft.provider === provider && endpoint.ok &&
    (draft.baseUrl || null) === endpoint.value && (draft.model || '') === selectedModel &&
    draft.name === name.trim() && !key.trim()

  // A discovery response must not overwrite a model ID typed by the user.
  const discoveredModels = (list, rates = null, preferred = null) => {
    setModels(list)
    setPrices(rates)
    if (preferred && list?.includes(preferred)) setModel(current => current.trim() ? current : preferred)
  }
  const reset = () => { discoveredModels(null); resetDiscovery() }
  const editPreset = p => {
    const nextProvider = p?.provider || 'anthropic'
    setPresetId(p?.id || null); setName(p?.name || ''); setProvider(nextProvider); setCard(cardFor(nextProvider))
    setBaseUrl(p?.baseUrl || ''); setModel(p?.model || ''); setKey(''); reset()
  }
  const pickProvider = (id, cardId) => {
    setCard(cardId)
    if (id === provider) return
    setProvider(id); setKey(''); reset()
    setBaseUrl(draft?.provider === id ? draft.baseUrl || '' : '')
    setModel(draft?.provider === id ? draft.model || '' : '')
  }

  const save = async (asNew = false) => {
    // The same check "List models" makes. The endpoint field stays editable after a successful
    // listing, and taking `.value` off an unchecked result turned a typo into `baseUrl: null` —
    // saved, "The Coach is on", and the phone pointed at nothing.
    const v = endpoint
    if (!v.ok) return toast(v.error)
    if (meta.baseUrl && !meta.defaultBase && !v.value) return toast(t('Enter the endpoint URL'))
    const chosen = selectedModel || meta.defaultModel
    if (!chosen) return toast(t('Pick a model'))
    // The endpoint can still be edited after the models were listed.
    if (v.value && !phoneMayCall(v.value)) return toast(cleartextRefused())
    setBusy(true)
    let newKeyId = null
    let committed = false
    try {
      const savedKey = !key.trim() && reusableKeyId ? await getApiKey(reusableKeyId) : null
      if (!meta.keyOptional && !key.trim() && !savedKey) return toast(t('Enter your API key'))
      const token = key.trim() || (asNew ? savedKey : null)
      // Write a new credential to its own slot before publishing the configuration that uses it.
      // If either write fails, the currently saved configuration can still use its old credential.
      if (token) {
        newKeyId = uid()
        await setApiKey(token, newKeyId)
      }
      const id = !asNew && draft ? draft.id : uid()
      const credentialId = newKeyId || (!asNew && reusableKeyId) || null
      const preset = { id, name: name.trim(), provider, model: chosen, baseUrl: v.value, credentialId }
      await setCoachLocal(current => ({ mode: 'byok', activePresetId: id,
        presets: draft && !asNew ? current.presets.map(p => p.id === id ? preset : p) : [...current.presets, preset] }), { strict: true })
      committed = true
      if (!asNew && draftKeyId && draftKeyId !== credentialId) await clearApiKey(draftKeyId)
      setKey('')
      toast(t('The Coach is on'))
      onSaved()
    } catch (e) {
      if (!committed && newKeyId) await clearApiKey(newKeyId).catch(() => {})
      toast(e?.message || t('Could not connect'))
    } finally { setBusy(false) }
  }

  const removePreset = async () => {
    if (!draft) return
    const { confirmSheet } = await import('../../sheets.jsx')
    confirmSheet({ title: t('Remove {0}?', presetLabel(draft)), confirmText: t('Remove'), danger: true, onConfirm: async () => {
      setBusy(true)
      try {
        await setCoachLocal(current => {
          const active = current.activePresetId === draft.id
          return { presets: current.presets.filter(p => p.id !== draft.id),
            activePresetId: active ? null : current.activePresetId,
            mode: active && current.mode === 'byok' ? 'off' : current.mode }
        }, { strict: true })
        if (draftKeyId) await clearApiKey(draftKeyId)
        editPreset(null)
      } catch (e) { toast(e.message || t('Could not connect')) }
      finally { setBusy(false) }
    } })
  }

  const savedConfigurations = !!presets.length && <Section title={t('Saved configurations')}>
    {presets.map(p => <Row key={p.id} icon="key" title={presetLabel(p)} value={p.id === activePresetId ? t('Current') : null}
      subtitle={[HTTP_PROVIDERS[p.provider]?.label, p.name && p.model, hostOf(p.baseUrl)].filter(Boolean).join(' · ')}
      accessory={p.id === presetId ? 'check' : 'chevron'} onClick={busy ? undefined : () => editPreset(p)} />)}
    <Row icon="plus" title={t('New configuration')} accessory="chevron" onClick={busy ? undefined : () => editPreset(null)} />
    {canUseSaved && <div style={{ padding: '8px 12px' }}>
      <Button variant="tinted" disabled={busy} onClick={() => save()}>{t('Use configuration')}</Button>
    </div>}
  </Section>

  const modelFields = <>
    <Section title={t('Model')}>
      <div style={{ display: 'grid', gap: 8, padding: '8px 12px' }}>
        {!!models?.length && <select className="input" aria-label={t('Pick a model')} value={selectedModel} disabled={busy} onChange={e => setModel(e.target.value)} style={{ width: '100%' }}>
          <option value="">{meta.defaultModel ? `(${meta.defaultModel})` : t('Pick a model')}</option>
          {selectedModel && !models.includes(selectedModel) && <option value={selectedModel}>{selectedModel}</option>}
          {models.map(m => { const tier = tierOf(m, prices); return <option key={m} value={m}>{tier ? `${m}  ·  ${tier}` : m}</option> })}
        </select>}
        <TextField aria-label={t('Model')} placeholder={t('Type it in')} value={model} disabled={busy}
          autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={e => setModel(e.target.value)} />
      </div>
    </Section>

    <Section title={t('Name (optional)')}>
      <div style={{ padding: '8px 12px' }}>
        <TextField aria-label={t('Name (optional)')} value={name} placeholder={selectedModel || meta.label} disabled={busy} onChange={e => setName(e.target.value)} />
      </div>
    </Section>
  </>

  const modelActions = <>
    <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
      {(models || selectedModel) && <Button variant="primary" icon="check" disabled={busy} onClick={() => save()}>{t('Save and use the Coach')}</Button>}
      {draft && selectedModel && <Button variant="tinted" disabled={busy} onClick={() => save(true)}>{t('Save as new')}</Button>}
      <Button variant={models || selectedModel ? 'plain' : 'primary'} icon={models || selectedModel ? undefined : 'sparkles'} disabled={busy} onClick={onTest}>{t('Test it')}</Button>
    </div>
    {draft && <Section>
      <Row icon="trash" title={t('Remove')} danger onClick={busy ? undefined : removePreset} />
    </Section>}
  </>

  return {
    provider, card, pickProvider, meta, baseUrl, setBaseUrl, endpoint, host,
    key, setKey, hasKey, reusableKeyId, models, discoveredModels,
    savedConfigurations, modelFields, modelActions,
  }
}

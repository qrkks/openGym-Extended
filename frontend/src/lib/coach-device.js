// Mobile build only: how the Coach runs on this phone, and the little it keeps between runs.
//
// Deliberately NOT part of S. S is the training log — it syncs to a paired server, travels in
// the JSON export, and is what "back up your data" means. Which provider this phone talks to,
// the pseudonym it uses, today's run count and a proposal waiting to be looked at are device
// facts, so they live in their own file next to the remote-pairing one. So is when it last ran a
// review (`reviewedAt`): the marker its automatic reviews are timed from (coach-local.js). So is the request
// shape an OpenAI-compatible gateway turned out to accept (`compat`, #804). The API key itself is
// not even here: see coach-secrets.js.
//
// This module is intentionally light. The setup screen imports it before the user has chosen
// anything, and the promise there is that nothing AI-shaped loads until they do.
import { readJsonFile, writeJsonFile } from './mobile.js'

const FILE = 'opengym-coach.json'

export const COACH_MODES = ['off', 'server', 'byok']
export const LEGACY_COACH_PRESET = 'legacy'

const DEFAULTS = { mode: 'off', presets: [], activePresetId: null, handle: null, daily: null, pending: null, reviewedAt: null, limits: null, compat: null }

/* The three dials the BYOK setup screen's "Advanced" exposes, with the same ranges the server's
   admin card clamps to (api/coach/config.js). That file is node-only — it reads ./data and
   encrypts credentials — so the phone restates the numbers here rather than importing it; the
   three defaults are what the phone already did before the dials existed. `daily` 0 means no
   limit, exactly as the instance cap does. */
export const COACH_LIMITS = {
  maxOutputTokens: { def: 16000, min: 1024, max: 65536 },
  daily: { def: 10, min: 0, max: 200 },
  maxMessageLen: { def: 1000, min: 200, max: 4000 }
}
export const clampCoachLimit = (key, value) => {
  const c = COACH_LIMITS[key]
  const n = Math.round(Number(value))
  return Number.isFinite(n) ? Math.max(c.min, Math.min(c.max, n)) : c.def
}
/** The effective dials, every one clamped and defaulted — the only shape the Coach reads. */
export const coachLimits = d => {
  const l = (d && d.limits) || {}
  const out = {}
  for (const key of Object.keys(COACH_LIMITS)) out[key] = clampCoachLimit(key, l[key] ?? COACH_LIMITS[key].def)
  return out
}

// The old single connection keeps its secure-storage slot. No key has to be read or moved
// to upgrade it, even if the app is launched with the Coach turned off.
export function coachPresets(d) {
  if (Array.isArray(d?.presets)) return d.presets
  if (!d?.provider) return []
  return [{ id: LEGACY_COACH_PRESET, name: '', provider: d.provider, model: d.model || null,
    baseUrl: d.baseUrl || null, credentialId: LEGACY_COACH_PRESET }]
}

function withActivePreset(d) {
  const preset = d.presets.find(p => p.id === d.activePresetId)
  return { ...d, activePresetId: preset?.id ?? null, provider: preset?.provider ?? null, model: preset?.model ?? null,
    baseUrl: preset?.baseUrl ?? null, credentialId: preset?.credentialId ?? null }
}

let cache = null
let queue = Promise.resolve()
export async function loadCoachDevice() {
  if (cache) return cache
  const saved = await readJsonFile(FILE)
  const presets = coachPresets(saved)
  cache ||= withActivePreset({ ...DEFAULTS, ...saved, presets,
    activePresetId: Array.isArray(saved?.presets) ? saved.activePresetId : presets[0]?.id })
  if (!COACH_MODES.includes(cache.mode)) cache.mode = 'off'
  return cache
}
export function saveCoachDevice(update, { strict = false } = {}) {
  const saved = queue.then(async () => {
    const cur = await loadCoachDevice()
    const patch = typeof update === 'function' ? update(cur) : update
    if (!patch) return cur
    const next = withActivePreset({ ...cur, ...patch })
    if (patch.limits) next.limits = coachLimits({ limits: { ...coachLimits(cur), ...patch.limits } })
    const { provider, model, baseUrl, credentialId, ...stored } = next
    await writeJsonFile(FILE, stored, { strict })
    cache = next
    return next
  })
  queue = saved.catch(() => {})
  return saved
}
/** The part of it a UI may show: never the pending proposal, never the handle. */
export const coachDeviceSettings = d => d ? { mode: d.mode, provider: d.provider, model: d.model, baseUrl: d.baseUrl,
  activePresetId: d.activePresetId, presets: d.presets, limits: coachLimits(d) } : null

export function rememberCoachModel(d, original, model) {
  const preset = d.presets.find(p => p.id === original.activePresetId)
  if (!preset || preset.provider !== original.provider || preset.baseUrl !== original.baseUrl ||
      preset.model !== original.model || preset.credentialId !== original.credentialId) return null
  return { presets: d.presets.map(p => p === preset ? { ...p, model } : p) }
}

// Test seam.
export function _resetCoachDevice() { cache = null }

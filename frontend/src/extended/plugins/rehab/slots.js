// Store purpose on this routine slot. A different use of the same catalogue
// exercise stays independent. A replacement cannot inherit the old guide.
export function isRehabSlot(cfg, id = cfg?.id) {
  const tag = cfg?.extended?.rehab
  return tag?.version === 1 && typeof id === 'string' && id !== '' && tag.exerciseId === id
}

export function asRehabSlot(cfg, programId) {
  const rehab = { version: 1, exerciseId: cfg.id, ...(programId ? { programId } : {}) }
  return { ...cfg, prog: 'off', extended: { ...cfg.extended, rehab } }
}

export function withoutRehab(cfg) {
  const { extended, ...rest } = cfg
  const { rehab, ...other } = extended || {}
  return Object.keys(other).length ? { ...rest, extended: other } : rest
}

export function saveRehabSlot(out, draft, id) {
  if (!draft.extended) return out
  const { rehab, ...rest } = draft.extended
  if (isRehabSlot(draft, id)) return { ...out, prog: 'off', extended: draft.extended }
  return Object.keys(rest).length ? { ...out, extended: rest } : out
}

// Export the purpose only. A shared plan never carries private plugin data.
export function sharedRehabSlot(cfg, newId = cfg.id) {
  return isRehabSlot(cfg) ? { extended: { rehab: { version: 1, exerciseId: newId } }, prog: 'off' } : {}
}

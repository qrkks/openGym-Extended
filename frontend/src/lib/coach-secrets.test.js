// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

// A stand-in for what @capacitor/core's registerPlugin() really returns: a Proxy that turns ANY
// property — `then` included — into a method wrapper whose native call fails asynchronously
// without ever invoking the callbacks it was handed. Resolving a promise with that object makes
// the promise wait for `then` to call back, which it never does (issues #42 / #58).
const calls = []
const backing = new Map()
const impl = {
  get: async k => (backing.has(k) ? backing.get(k) : null),
  set: async (k, v) => { backing.set(k, v) },
  remove: async k => backing.delete(k)
}
const SecureStorage = new Proxy({}, {
  get(_, prop) {
    if (prop === '$$typeof') return undefined
    if (prop === 'toJSON') return () => ({})
    return (...args) => {
      calls.push(String(prop))
      if (impl[prop]) return impl[prop](...args)
      return Promise.reject(new Error(`"SecureStorage.${String(prop)}()" is not implemented on android`))
    }
  }
})
vi.mock('@aparajita/capacitor-secure-storage', () => ({ SecureStorage }))
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }))

const secrets = await import('./coach-secrets.js')

const within = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`hung for ${ms} ms`)), ms))])

describe('coach-secrets against a Capacitor-style plugin proxy', () => {
  beforeEach(() => { calls.length = 0; backing.clear() })

  it('a round trip settles instead of waiting on the proxy\'s never-answering then()', async () => {
    await within(secrets.setApiKey('sk-live-1'), 1000)
    expect(await within(secrets.getApiKey(), 1000)).toBe('sk-live-1')
    await within(secrets.clearApiKey(), 1000)
    expect(await within(secrets.getApiKey(), 1000)).toBe(null)
    expect(calls).not.toContain('then')
  })

  it('goes through the platform store, not the in-memory fallback', async () => {
    await within(secrets.setApiKey('sk-live-2'), 1000)
    expect([...backing.keys()]).toEqual(['coach.apiKey'])
    expect(calls).toEqual(['set'])
  })

  it('isolates configuration credentials and keeps the migrated slot readable', async () => {
    await secrets.setApiKey('sk-legacy')
    await secrets.setApiKey('sk-a', 'preset-a')
    await secrets.setApiKey('sk-b', 'preset-b')
    await secrets.clearApiKey('preset-a')
    expect(await secrets.getApiKey('preset-a')).toBeNull()
    expect(await secrets.getApiKey('preset-b')).toBe('sk-b')
    expect(await secrets.getApiKey('legacy')).toBe('sk-legacy')
  })

  it('reports a failed native write for a saved configuration', async () => {
    const original = impl.set
    impl.set = async () => { throw new Error('keychain unavailable') }
    try {
      await expect(secrets.setApiKey('sk-a', 'preset-a')).rejects.toThrow('keychain unavailable')
      expect(await secrets.getApiKey('preset-a')).toBeNull()
    } finally { impl.set = original }
  })
})

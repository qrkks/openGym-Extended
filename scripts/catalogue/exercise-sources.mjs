import fs from 'node:fs'
import path from 'node:path'

export function readExerciseSources(dir, report = (file, message) => { throw new Error(file + ': ' + message) }) {
  const sources = new Map()
  const exercises = []
  const overridesFile = 'extended/exercise-overrides.json'
  const read = file => JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'))
  let overrides = {}
  if (fs.existsSync(path.join(dir, overridesFile))) {
    try { overrides = read(overridesFile) } catch (error) { report(overridesFile, error.message) }
    if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) {
      report(overridesFile, 'must be an object keyed by upstream exercise ID')
      overrides = {}
    }
  }
  const appliedOverrides = new Set()
  for (const folder of ['exercises', 'extended/exercises']) {
    const location = path.join(dir, folder)
    if (folder !== 'exercises' && !fs.existsSync(location)) continue
    for (const name of fs.readdirSync(location).sort()) {
      const file = folder + '/' + name
      if (!/^\d{4,5}\.json$/.test(name)) {
        report(file, 'file name must be the exercise id, e.g. 0001.json')
        continue
      }
      const id = name.slice(0, -5)
      let exercise
      try { exercise = read(file) } catch (error) { report(file, 'not valid JSON: ' + error.message); continue }
      if (exercise?.id !== id) { report(file, '"id" must be "' + id + '"'); continue }
      if (sources.has(id)) { report(file, 'exercise ID already exists in ' + sources.get(id)); continue }
      if (folder === 'exercises' && Object.hasOwn(overrides, id)) {
        const override = overrides[id]
        appliedOverrides.add(id)
        if (!override || typeof override !== 'object' || Array.isArray(override) || Object.hasOwn(override, 'id'))
          report(overridesFile, id + ' must override fields without changing the ID')
        else exercise = { ...exercise, ...override }
      }
      exercises.push(exercise)
      sources.set(id, file)
    }
  }
  for (const id of Object.keys(overrides)) {
    if (!appliedOverrides.has(id)) report(overridesFile, 'unknown upstream exercise ID ' + id)
  }
  return { exercises, sources }
}

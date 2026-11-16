import test from 'node:test'
import assert from 'node:assert/strict'
import { SAVE_VERSION, createSave, migrateSave } from '../src/rules/save.js'
import { deepFreeze } from './helpers.js'

test('createSave : sauvegarde v1 vide et valide', () => {
  const s = createSave()
  assert.equal(s.version, SAVE_VERSION)
  assert.equal(SAVE_VERSION, 1)
  assert.deepEqual(s.levels, {})
  assert.deepEqual(s.bosses, {})
  assert.deepEqual(s.addons, [])
  assert.equal(s.grail, false)
  assert.equal(s.seenIntro, false)
  assert.notEqual(createSave(), createSave(), 'chaque appel renvoie un nouvel objet')
})

test('migrateSave : entrées inutilisables -> sauvegarde vide v1', () => {
  for (const bad of [null, undefined, 'texte', 42, true, [], [1, 2], () => 1]) {
    assert.deepEqual(migrateSave(bad), createSave(), String(bad))
  }
})

test('migrateSave : objet partiel conservé et complété', () => {
  const s = migrateSave({ addons: ['eln'], levels: { 'w1-1': { cleared: true, coins: [1, 2] } } })
  assert.equal(s.version, 1)
  assert.deepEqual(s.addons, ['eln'])
  assert.deepEqual(s.levels['w1-1'], { cleared: true, coins: [1, 2], samples: [], bestTimeMs: null, chrono: false, noDamage: false })
  assert.deepEqual(s.bosses, {})
  assert.equal(s.grail, false)
})

test('migrateSave : champs corrompus nettoyés, le récupérable est gardé', () => {
  const s = migrateSave({
    version: 'abc',
    levels: {
      'w1-1': { cleared: 'oui', coins: [0, 0, 1, -1, 2.5, '3', null, 4, NaN], samples: 'x', bestTimeMs: -5, chrono: 1, noDamage: true },
      'w1-2': 'cassé',
      'w1-3': null,
      '__proto__': { cleared: true }
    },
    bosses: { w1: true, w2: 'true', w3: 1, __proto__: { x: true } },
    addons: ['eln', 'eln', 5, '', null, 'lsm'],
    grail: 'yes',
    seenIntro: 'x',
    updatedAt: 'pas une date'
  })
  assert.deepEqual(s.levels['w1-1'].coins, [0, 1, 4])
  assert.equal(s.levels['w1-1'].cleared, false)
  assert.deepEqual(s.levels['w1-1'].samples, [])
  assert.equal(s.levels['w1-1'].bestTimeMs, null)
  assert.equal(s.levels['w1-1'].chrono, false)
  assert.equal(s.levels['w1-1'].noDamage, true)
  assert.deepEqual(s.levels['w1-2'], { cleared: false, coins: [], samples: [], bestTimeMs: null, chrono: false, noDamage: false })
  assert.equal(Object.getPrototypeOf(s.levels), Object.prototype)
  assert.equal(s.levels.cleared, undefined)
  assert.deepEqual(s.bosses, { w1: true })
  assert.deepEqual(s.addons, ['eln', 'lsm'])
  assert.equal(s.grail, false)
  assert.equal(s.seenIntro, false)
  assert.equal('updatedAt' in s, false)
})

test('migrateSave : updatedAt et seenIntro valides conservés', () => {
  const s = migrateSave({ updatedAt: '2026-11-16T15:00:00.000Z', seenIntro: true, grail: true })
  assert.equal(s.updatedAt, '2026-11-16T15:00:00.000Z')
  assert.equal(s.seenIntro, true)
  assert.equal(s.grail, true)
})

test('migrateSave : version future inconnue -> pas de plantage, forme attendue conservée', () => {
  const future = {
    version: 99,
    levels: { 'w1-1': { cleared: true, coins: [3], samples: [1], bestTimeMs: 5000, chrono: true, noDamage: false, stars: 3 } },
    bosses: { w1: true },
    addons: ['eln'],
    grail: false,
    newThing: { a: 1 }
  }
  const s = migrateSave(future)
  assert.equal(s.version, 1)
  assert.equal(s.levels['w1-1'].cleared, true)
  assert.deepEqual(s.levels['w1-1'].coins, [3])
  assert.equal(s.levels['w1-1'].bestTimeMs, 5000)
  assert.equal('stars' in s.levels['w1-1'], false)
  assert.equal(s.bosses.w1, true)
  assert.deepEqual(s.addons, ['eln'])
})

test('migrateSave : ne mute pas l entrée, ne la partage pas, idempotent', () => {
  const raw = deepFreeze({ version: 1, levels: { 'w1-1': { cleared: true, coins: [1, 1, 2], samples: [0] } }, addons: ['eln'] })
  const s = migrateSave(raw)
  assert.notEqual(s.levels['w1-1'], raw.levels['w1-1'])
  assert.notEqual(s.levels['w1-1'].coins, raw.levels['w1-1'].coins)
  assert.notEqual(s.addons, raw.addons)
  assert.deepEqual(migrateSave(s), s)
})

test('migrateSave : sérialisable en JSON sans perte', () => {
  const s = migrateSave({ levels: { 'w1-1': { cleared: true, coins: [1], bestTimeMs: 100 } }, updatedAt: '2026-11-16T15:00:00.000Z' })
  assert.deepEqual(migrateSave(JSON.parse(JSON.stringify(s))), s)
})

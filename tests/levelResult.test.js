import test from 'node:test'
import assert from 'node:assert/strict'
import { createSave } from '../src/rules/save.js'
import { applyLevelResult, applyBossResult } from '../src/rules/levelResult.js'
import { levelRecord } from '../src/rules/progression.js'
import { worlds, fullSave, deepFreeze } from './helpers.js'

const base = { cleared: true, coins: [0, 1], samples: [0], timeMs: 50000, parTimeMs: 60000, damageTaken: false }

test('premier résultat : tout est enregistré, défis obtenus', () => {
  const s = applyLevelResult(createSave(), 'w1-1', base)
  assert.deepEqual(s.levels['w1-1'], { cleared: true, coins: [0, 1], samples: [0], bestTimeMs: 50000, chrono: true, noDamage: true })
})

test('ne mute pas la sauvegarde ni le résultat', () => {
  const save = deepFreeze(applyLevelResult(createSave(), 'w1-1', base))
  const res = deepFreeze({ ...base, coins: [5] })
  const next = applyLevelResult(save, 'w1-1', res)
  assert.notEqual(next, save)
  assert.deepEqual(save.levels['w1-1'].coins, [0, 1])
  assert.deepEqual(next.levels['w1-1'].coins, [0, 1, 5])
  applyBossResult(deepFreeze(createSave()), 'w1', deepFreeze(JSON.parse(JSON.stringify(worlds))))
})

test('union des ids sans doublon, ids invalides écartés', () => {
  let s = applyLevelResult(createSave(), 'w1-1', { cleared: false, coins: [3, 1, 3], samples: [2] })
  s = applyLevelResult(s, 'w1-1', { cleared: false, coins: [1, 2, 2.5, -1, '4', null, 7], samples: [2, 2, 0] })
  assert.deepEqual(s.levels['w1-1'].coins, [3, 1, 2, 7])
  assert.deepEqual(s.levels['w1-1'].samples, [2, 0])
})

test('cleared ne repasse jamais à false', () => {
  let s = applyLevelResult(createSave(), 'w1-1', base)
  s = applyLevelResult(s, 'w1-1', { cleared: false, coins: [], samples: [], timeMs: 1, parTimeMs: 1, damageTaken: true })
  assert.equal(s.levels['w1-1'].cleared, true)
  s = applyLevelResult(s, 'w1-1', undefined)
  s = applyLevelResult(s, 'w1-1', null)
  assert.equal(s.levels['w1-1'].cleared, true)
})

test('niveau abandonné : pièces gardées, mais ni temps ni défis', () => {
  const s = applyLevelResult(createSave(), 'w1-1', { cleared: false, coins: [4], samples: [1], timeMs: 100, parTimeMs: 99999, damageTaken: false })
  assert.deepEqual(s.levels['w1-1'], { cleared: false, coins: [4], samples: [1], bestTimeMs: null, chrono: false, noDamage: false })
})

test('bestTimeMs = minimum, seulement si le niveau est terminé', () => {
  let s = applyLevelResult(createSave(), 'w1-1', { ...base, timeMs: 70000 })
  assert.equal(s.levels['w1-1'].bestTimeMs, 70000)
  s = applyLevelResult(s, 'w1-1', { ...base, timeMs: 90000 })
  assert.equal(s.levels['w1-1'].bestTimeMs, 70000)
  s = applyLevelResult(s, 'w1-1', { ...base, timeMs: 65000 })
  assert.equal(s.levels['w1-1'].bestTimeMs, 65000)
  s = applyLevelResult(s, 'w1-1', { ...base, cleared: false, timeMs: 1000 })
  assert.equal(s.levels['w1-1'].bestTimeMs, 65000)
  for (const bad of [NaN, Infinity, -5, 0, '1000', undefined, null]) {
    s = applyLevelResult(s, 'w1-1', { ...base, timeMs: bad })
    assert.equal(s.levels['w1-1'].bestTimeMs, 65000, String(bad))
  }
})

test('chrono = terminé et temps <= temps cible (limite incluse)', () => {
  assert.equal(applyLevelResult(createSave(), 'w1-1', { ...base, timeMs: 60000 }).levels['w1-1'].chrono, true)
  assert.equal(applyLevelResult(createSave(), 'w1-1', { ...base, timeMs: 60001 }).levels['w1-1'].chrono, false)
  assert.equal(applyLevelResult(createSave(), 'w1-1', { ...base, cleared: false, timeMs: 10 }).levels['w1-1'].chrono, false)
  assert.equal(applyLevelResult(createSave(), 'w1-1', { ...base, parTimeMs: undefined }).levels['w1-1'].chrono, false)
  assert.equal(applyLevelResult(createSave(), 'w1-1', { ...base, timeMs: NaN }).levels['w1-1'].chrono, false)
})

test('noDamage = terminé et aucun cœur perdu', () => {
  assert.equal(applyLevelResult(createSave(), 'w1-1', base).levels['w1-1'].noDamage, true)
  assert.equal(applyLevelResult(createSave(), 'w1-1', { ...base, damageTaken: true }).levels['w1-1'].noDamage, false)
  assert.equal(applyLevelResult(createSave(), 'w1-1', { ...base, cleared: false }).levels['w1-1'].noDamage, false)
})

test('chrono et noDamage obtenus ne reviennent jamais à false', () => {
  let s = applyLevelResult(createSave(), 'w1-1', base)
  s = applyLevelResult(s, 'w1-1', { ...base, timeMs: 999999, damageTaken: true })
  assert.equal(s.levels['w1-1'].chrono, true)
  assert.equal(s.levels['w1-1'].noDamage, true)
  s = applyLevelResult(s, 'w1-1', { cleared: false })
  assert.equal(s.levels['w1-1'].chrono, true)
  assert.equal(s.levels['w1-1'].noDamage, true)
})

test('chrono et noDamage s obtiennent séparément, sur deux parties', () => {
  let s = applyLevelResult(createSave(), 'w1-1', { ...base, timeMs: 80000, damageTaken: false })
  assert.deepEqual([s.levels['w1-1'].chrono, s.levels['w1-1'].noDamage], [false, true])
  s = applyLevelResult(s, 'w1-1', { ...base, timeMs: 40000, damageTaken: true })
  assert.deepEqual([s.levels['w1-1'].chrono, s.levels['w1-1'].noDamage], [true, true])
})

test('arène et bonus : pas de défis, le bonus compte via cleared', () => {
  for (const id of ['w1-boss', 'w1-bonus', 'w7-boss', 'w7-bonus']) {
    const s = applyLevelResult(createSave(), id, base)
    assert.equal(s.levels[id].cleared, true, id)
    assert.equal(s.levels[id].chrono, false, id)
    assert.equal(s.levels[id].noDamage, false, id)
    assert.equal(s.levels[id].bestTimeMs, 50000, id)
  }
})

test('les autres niveaux de la sauvegarde sont conservés', () => {
  let s = applyLevelResult(createSave(), 'w1-1', base)
  s = applyLevelResult(s, 'w1-2', base)
  assert.deepEqual(Object.keys(s.levels).sort(), ['w1-1', 'w1-2'])
  assert.equal(s.version, 1)
})

test('résultat appliqué à une sauvegarde corrompue : pas de plantage', () => {
  for (const bad of [null, 'x', [], { levels: 'x' }, { levels: { 'w1-1': 3 } }]) {
    const s = applyLevelResult(bad, 'w1-1', base)
    assert.equal(s.levels['w1-1'].cleared, true)
  }
})

test('applyBossResult : bosses[worldId] + add-on du monde, une seule fois', () => {
  let s = applyBossResult(createSave(), 'w1', worlds)
  assert.deepEqual(s.bosses, { w1: true })
  assert.deepEqual(s.addons, ['eln'])
  assert.equal(s.grail, false)
  s = applyBossResult(s, 'w1', worlds)
  assert.deepEqual(s.addons, ['eln'])
  s = applyBossResult(s, 'w2', worlds)
  assert.deepEqual(s.addons, ['eln', 'photobank'])
  assert.deepEqual(s.bosses, { w1: true, w2: true })
})

test('applyBossResult : w7 donne le Graal et aucun add-on', () => {
  const s = applyBossResult(createSave(), 'w7', worlds)
  assert.equal(s.grail, true)
  assert.deepEqual(s.addons, [])
  assert.equal(s.bosses.w7, true)
  assert.equal(applyBossResult(s, 'w7', worlds).grail, true)
})

test('applyBossResult : monde inconnu = sans effet ; add-on déjà là non dupliqué', () => {
  assert.deepEqual(applyBossResult(createSave(), 'w42', worlds), createSave())
  const s = applyBossResult({ addons: ['eln'] }, 'w1', worlds)
  assert.deepEqual(s.addons, ['eln'])
})

test('une icône acquise le reste : plus tard, rien ne la retire', () => {
  let s = applyBossResult(createSave(), 'w3', worlds)
  s = applyLevelResult(s, 'w3-1', { cleared: false })
  s = applyBossResult(s, 'w1', worlds)
  assert.ok(s.addons.includes('logger'))
  assert.equal(s.bosses.w3, true)
})

test('tout rejouer avec applyLevelResult/applyBossResult donne exactement 100 %', async () => {
  const { completion } = await import('../src/rules/completion.js')
  const target = fullSave()
  let s = createSave()
  for (const [id, rec] of Object.entries(target.levels)) {
    s = applyLevelResult(s, id, { cleared: true, coins: rec.coins, samples: rec.samples, timeMs: 1000, parTimeMs: 2000, damageTaken: false })
  }
  for (const w of worlds.worlds) s = applyBossResult(s, w.id, worlds)
  assert.equal(completion(s, worlds).percent, 100)
  assert.equal(levelRecord(s, 'w2-2').chrono, true)
})

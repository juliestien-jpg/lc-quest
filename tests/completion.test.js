import test from 'node:test'
import assert from 'node:assert/strict'
import { createSave } from '../src/rules/save.js'
import { completion, catalogTotals } from '../src/rules/completion.js'
import { worlds, fullSave, range, deepFreeze } from './helpers.js'

test('totaux du catalogue : 2590 pièces, 63 échantillons, 7 objets, 49 défis', () => {
  const t = catalogTotals(worlds)
  assert.deepEqual(t, { coins: 2590, samples: 63, items: 7, challenges: 49 })
  assert.deepEqual(worlds.weights, { coins: 30, samples: 25, items: 25, challenges: 20 })
})

test('sauvegarde vide ou inutilisable -> 0 %', () => {
  for (const s of [createSave(), null, undefined, 'x', [], {}, { levels: 5 }]) {
    const c = completion(s, worlds)
    assert.equal(c.percent, 0)
    assert.equal(c.parts.coins.got, 0)
    assert.equal(c.parts.coins.total, 2590)
  }
})

test('tout fait -> exactement 100 %', () => {
  const c = completion(fullSave(), worlds)
  assert.equal(c.percent, 100)
  assert.deepEqual(c.parts, {
    coins: { got: 2590, total: 2590 },
    samples: { got: 63, total: 63 },
    items: { got: 7, total: 7 },
    challenges: { got: 49, total: 49 }
  })
})

test('100 % seulement si tout est fait : il manque une pièce -> 99', () => {
  const s = fullSave()
  s.levels['w3-2'].coins.pop()
  assert.equal(completion(s, worlds).percent, 99)
})

test('il manque un seul élément, quelle que soit la part -> jamais 100', () => {
  const breakers = {
    échantillon: (s) => s.levels['w7-3'].samples.pop(),
    Graal: (s) => { s.grail = false },
    addon: (s) => s.addons.pop(),
    chrono: (s) => { s.levels['w4-1'].chrono = false },
    noDamage: (s) => { s.levels['w5-2'].noDamage = false },
    bonus: (s) => { s.levels['w6-bonus'].cleared = false }
  }
  for (const [name, f] of Object.entries(breakers)) {
    const s = fullSave()
    f(s)
    assert.ok(completion(s, worlds).percent < 100, name)
  }
})

test('jamais plus de 100 : doublons, hors limites, non entiers, inconnus', () => {
  const s = fullSave()
  for (const id of Object.keys(s.levels)) {
    s.levels[id].coins = [...s.levels[id].coins, ...s.levels[id].coins, 100, 1000, -1, 1.5, '2', 20, 50, 5000]
    s.levels[id].samples = [...s.levels[id].samples, 3, 4, 99, -2, 0.5, 0, 1, 2]
  }
  s.levels['w99-1'] = { cleared: true, coins: range(500), samples: range(50), chrono: true, noDamage: true }
  s.addons = [...s.addons, 'eln', 'inconnu', 'autre', 'eln']
  const c = completion(s, worlds)
  assert.equal(c.percent, 100)
  assert.equal(c.parts.coins.got, 2590)
  assert.equal(c.parts.samples.got, 63)
  assert.equal(c.parts.items.got, 7)
  assert.equal(c.parts.challenges.got, 49)
})

test('quotas par type : arène 20, bonus 50, niveau 100', () => {
  const s = createSave()
  s.levels['w1-boss'] = { cleared: false, coins: range(200) }
  assert.equal(completion(s, worlds).parts.coins.got, 20)
  const b = createSave()
  b.levels['w1-bonus'] = { cleared: false, coins: range(200) }
  assert.equal(completion(b, worlds).parts.coins.got, 50)
  const l = createSave()
  l.levels['w1-1'] = { cleared: false, coins: range(200) }
  assert.equal(completion(l, worlds).parts.coins.got, 100)
})

test('échantillons : seulement id 0..2 et niveaux de type level', () => {
  const s = createSave()
  s.levels['w1-1'] = { samples: [0, 1, 2, 3, 4] }
  s.levels['w1-boss'] = { samples: [0, 1, 2] }
  s.levels['w1-bonus'] = { samples: [0, 1, 2] }
  assert.equal(completion(s, worlds).parts.samples.got, 3)
})

test('défis : chrono et noDamage ne comptent que si le niveau est terminé ; pas de défis pour arène', () => {
  const s = createSave()
  s.levels['w1-1'] = { cleared: false, chrono: true, noDamage: true }
  s.levels['w1-boss'] = { cleared: true, chrono: true, noDamage: true }
  assert.equal(completion(s, worlds).parts.challenges.got, 0)
  s.levels['w1-1'].cleared = true
  assert.equal(completion(s, worlds).parts.challenges.got, 2)
  s.levels['w1-bonus'] = { cleared: true, chrono: true, noDamage: true }
  assert.equal(completion(s, worlds).parts.challenges.got, 3, 'le bonus compte une fois via cleared')
})

test('objets : add-ons connus et Graal seulement', () => {
  const s = createSave()
  s.addons = ['eln', 'eln', 'inconnu']
  assert.equal(completion(s, worlds).parts.items.got, 1)
  s.grail = true
  assert.equal(completion(s, worlds).parts.items.got, 2)
})

test('pondération 30/25/25/20 : chaque part pleine seule', () => {
  const full = fullSave()
  const only = (keep) => {
    const s = createSave()
    if (keep === 'coins') for (const [k, v] of Object.entries(full.levels)) s.levels[k] = { cleared: false, coins: v.coins }
    if (keep === 'samples') for (const k of Object.keys(full.levels)) if (full.levels[k].samples.length) s.levels[k] = { samples: full.levels[k].samples }
    if (keep === 'items') { s.addons = [...full.addons]; s.grail = true }
    if (keep === 'challenges') for (const [k, v] of Object.entries(full.levels)) s.levels[k] = { cleared: true, chrono: v.chrono, noDamage: v.noDamage }
    return completion(s, worlds)
  }
  assert.equal(only('coins').percent, 30)
  assert.equal(only('samples').percent, 25)
  assert.equal(only('items').percent, 25)
  assert.equal(only('challenges').percent, 20)
})

test('arrondi vers le bas et monotone : un élément de plus ne fait jamais baisser le pourcentage', () => {
  const s = createSave()
  let last = 0
  for (const w of worlds.worlds) {
    for (const id of w.levels) {
      for (let i = 0; i < 100; i++) {
        s.levels[id] = { cleared: false, coins: range(i + 1) }
        const p = completion(s, worlds).percent
        assert.ok(p >= last && p <= 100)
        last = p
      }
    }
  }
  assert.equal(last, 24) // 30 * 2100/2590 = 24,3
})

test('arrondi bas : 1 pièce sur 2590 -> 0 %, arrondi bas ; 87 pièces -> 1 %', () => {
  const one = createSave()
  one.levels['w1-1'] = { coins: [0] }
  assert.equal(completion(one, worlds).percent, 0)
  const many = createSave()
  many.levels['w1-1'] = { coins: range(87) } // 30 * 87/2590 = 1,007
  assert.equal(completion(many, worlds).percent, 1)
  const just = createSave()
  just.levels['w1-1'] = { coins: range(86) } // 0,996
  assert.equal(completion(just, worlds).percent, 0)
})

test('percent est un entier ; complétion ne mute pas son entrée', () => {
  const s = deepFreeze(fullSave())
  const c = completion(s, worlds)
  assert.ok(Number.isInteger(c.percent))
  completion(deepFreeze({ levels: { 'w1-1': { coins: [1, 1, 2] } } }), worlds)
})

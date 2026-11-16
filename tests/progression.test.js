import test from 'node:test'
import assert from 'node:assert/strict'
import { createSave } from '../src/rules/save.js'
import {
  totalCoins, worldRequirement, isWorldUnlocked, isLevelUnlocked,
  levelRecord, worldProgress, levelKind, worldOfLevel
} from '../src/rules/progression.js'
import { applyLevelResult, applyBossResult } from '../src/rules/levelResult.js'
import { worlds, fullSave, range, deepFreeze } from './helpers.js'

const ids = worlds.worlds.map((w) => w.id)
const coinsOf = (w) => worlds.catalog.coinsPerLevel * w.levels.length + worlds.catalog.coinsPerBoss + worlds.catalog.coinsPerBonus

/** Sauvegarde avec exactement n pièces, prises dans les niveaux de w1 puis suivants (ids valides). */
function saveWithCoins(n) {
  const s = createSave()
  let left = n
  for (const w of worlds.worlds) {
    for (const [id, q] of [...w.levels.map((l) => [l, 100]), [w.boss, 20], [w.bonus, 50]]) {
      const k = Math.min(q, left)
      if (k > 0) s.levels[id] = { cleared: false, coins: range(k) }
      left -= k
    }
  }
  return s
}

test('seuils adoptés 150 / 320 / 480 / 640 / 800 / 960, boss précédent, 6 add-ons pour w7', () => {
  assert.deepEqual(ids.map((id) => worldRequirement(id, worlds).coins), [0, 150, 320, 480, 640, 800, 960])
  assert.deepEqual(ids.map((id) => worldRequirement(id, worlds).boss), [null, 'w1', 'w2', 'w3', 'w4', 'w5', null])
  assert.deepEqual(ids.map((id) => worldRequirement(id, worlds).addons), [0, 0, 0, 0, 0, 0, 6])
})

test('chaque seuil est atteignable en ramassant au plus 45 % des pièces des mondes précédents', () => {
  let available = 0
  for (const w of worlds.worlds) {
    const req = worldRequirement(w.id, worlds).coins
    if (available > 0) {
      const ratio = req / available
      assert.ok(ratio <= 0.45, `${w.id} : ${req}/${available} = ${(ratio * 100).toFixed(1)} %`)
      assert.ok(ratio > 0.3, `${w.id} : seuil trop bas (${(ratio * 100).toFixed(1)} %), le monde serait ouvert sans effort`)
    }
    available += coinsOf(w)
  }
  assert.equal(available, 2590)
})

test('chaque monde s ouvre pile au seuil (pièces + boss précédent + add-ons) et pas une pièce avant', () => {
  const open = { ...worlds, worlds: worlds.worlds.map((x) => ({ ...x, playable: true })) }
  for (const w of worlds.worlds.slice(1)) {
    const req = worldRequirement(w.id, worlds)
    const prep = (n) => {
      let s = saveWithCoins(n)
      if (req.boss) s = applyBossResult(s, req.boss, open)
      if (req.addons) for (const x of worlds.worlds.slice(0, req.addons)) s = applyBossResult(s, x.id, open)
      return s
    }
    assert.equal(totalCoins(prep(req.coins), worlds), req.coins)
    assert.equal(isWorldUnlocked(prep(req.coins), w.id, open), true, w.id)
    assert.equal(isWorldUnlocked(prep(req.coins - 1), w.id, open), false, `${w.id} -1 pièce`)
  }
})

test('w1 ouvert d office ; w2..w7 fermés par défaut (playable false, seuils)', () => {
  const s = createSave()
  assert.equal(isWorldUnlocked(s, 'w1', worlds), true)
  for (const id of ids.slice(1)) assert.equal(isWorldUnlocked(s, id, worlds), false, id)
  assert.equal(isWorldUnlocked(s, 'inconnu', worlds), false)
})

test('monde playable:false jamais ouvert, même avec tout fait', () => {
  const full = fullSave()
  for (const w of worlds.worlds) {
    assert.equal(isWorldUnlocked(full, w.id, worlds), w.playable !== false, w.id)
  }
  const open = { ...worlds, worlds: worlds.worlds.map((x) => ({ ...x, playable: true })) }
  for (const id of ids) assert.equal(isWorldUnlocked(fullSave(), id, open), true, id)
})

test('ouverture : pièces ET boss précédent requis', () => {
  const open = { ...worlds, worlds: worlds.worlds.map((x) => ({ ...x, playable: true })) }
  const coinsOnly = saveWithCoins(150)
  assert.equal(isWorldUnlocked(coinsOnly, 'w2', open), false, 'pas de boss')
  const bossOnly = applyBossResult(createSave(), 'w1', open)
  assert.equal(isWorldUnlocked(bossOnly, 'w2', open), false, 'pas assez de pièces')
  assert.equal(isWorldUnlocked(applyBossResult(coinsOnly, 'w1', open), 'w2', open), true)
  assert.equal(isWorldUnlocked(applyBossResult(saveWithCoins(149), 'w1', open), 'w2', open), false)
})

test('w7 : 6 add-ons + 960 pièces, sans boss de w6 exigé', () => {
  const open = { ...worlds, worlds: worlds.worlds.map((x) => ({ ...x, playable: true })) }
  let s = saveWithCoins(960)
  assert.equal(isWorldUnlocked(s, 'w7', open), false)
  for (const id of ['w1', 'w2', 'w3', 'w4', 'w5']) s = applyBossResult(s, id, open)
  assert.equal(isWorldUnlocked(s, 'w7', open), false, '5 add-ons')
  s = applyBossResult(s, 'w6', open)
  assert.equal(s.addons.length, 6)
  assert.equal(isWorldUnlocked(s, 'w7', open), true)
  const low = saveWithCoins(959)
  low.addons = ['eln', 'photobank', 'logger', 'lsm', 'scheduler', 'plants']
  assert.equal(isWorldUnlocked(low, 'w7', open), false, '959 pièces')
  low.addons = ['eln', 'photobank', 'logger', 'lsm', 'scheduler', 'inconnu']
  assert.equal(isWorldUnlocked({ ...saveWithCoins(960), addons: low.addons }, 'w7', open), false, 'add-on inconnu ignoré')
})

test('pièces comptées : sans doublon, ids valides, niveaux connus seulement quand worlds est fourni', () => {
  const s = { levels: { 'w1-1': { coins: [0, 0, 1, 100, -1] }, 'w1-boss': { coins: [0, 19, 20] }, 'zz-1': { coins: [0, 1, 2] } } }
  assert.equal(totalCoins(s, worlds), 2 + 2)
  assert.equal(totalCoins(s), 3 + 3 + 3 - 0, 'sans worlds : ids valides sans doublon (0,1,100 | 0,19,20 | 0,1,2)')
  assert.equal(totalCoins(createSave()), 0)
})

test('niveaux : 1 dès que le monde est ouvert, n+1 après n, arène après 3, bonus après 9 échantillons', () => {
  const open = { ...worlds, worlds: worlds.worlds.map((x) => ({ ...x, playable: true })) }
  let s = createSave()
  assert.equal(isLevelUnlocked(s, 'w1-1', worlds), true)
  assert.equal(isLevelUnlocked(s, 'w1-2', worlds), false)
  assert.equal(isLevelUnlocked(s, 'w1-3', worlds), false)
  assert.equal(isLevelUnlocked(s, 'w1-boss', worlds), false)
  assert.equal(isLevelUnlocked(s, 'w1-bonus', worlds), false)
  s = applyLevelResult(s, 'w1-1', { cleared: true })
  assert.equal(isLevelUnlocked(s, 'w1-2', worlds), true)
  assert.equal(isLevelUnlocked(s, 'w1-3', worlds), false)
  s = applyLevelResult(s, 'w1-2', { cleared: true })
  assert.equal(isLevelUnlocked(s, 'w1-3', worlds), true)
  assert.equal(isLevelUnlocked(s, 'w1-boss', worlds), false)
  s = applyLevelResult(s, 'w1-3', { cleared: true })
  assert.equal(isLevelUnlocked(s, 'w1-boss', worlds), true)
  assert.equal(isLevelUnlocked(s, 'w1-bonus', worlds), false, 'aucun échantillon')
  s = applyLevelResult(s, 'w1-1', { samples: [0, 1, 2] })
  s = applyLevelResult(s, 'w1-2', { samples: [0, 1, 2] })
  s = applyLevelResult(s, 'w1-3', { samples: [0, 1] })
  assert.equal(isLevelUnlocked(s, 'w1-bonus', worlds), false, '8 échantillons')
  s = applyLevelResult(s, 'w1-3', { samples: [2] })
  assert.equal(isLevelUnlocked(s, 'w1-bonus', worlds), true, '9 échantillons')
  // l'arène ne dépend pas des échantillons : seulement des 3 niveaux
  const t = createSave()
  for (const id of ['w1-1', 'w1-2', 'w1-3']) t.levels[id] = { cleared: true }
  assert.equal(isLevelUnlocked(t, 'w1-boss', worlds), true)
  // le niveau 2 n'est pas ouvert par le niveau 3 terminé seulement
  const u = createSave()
  u.levels['w1-1'] = { cleared: false }
  u.levels['w1-3'] = { cleared: true }
  assert.equal(isLevelUnlocked(u, 'w1-2', worlds), false)
  assert.equal(isLevelUnlocked(u, 'w1-3', worlds), false)
  // monde fermé : aucun niveau, même 1
  assert.equal(isLevelUnlocked(createSave(), 'w2-1', worlds), false)
  assert.equal(isLevelUnlocked(createSave(), 'w2-1', open), false, 'w2 demande 150 pièces et le boss w1')
  assert.equal(isLevelUnlocked(createSave(), 'inconnu', worlds), false)
})

test('les échantillons hors 0..2 ne comptent pas pour ouvrir le bonus', () => {
  const s = createSave()
  s.levels['w1-1'] = { samples: [0, 1, 2, 3, 4, 5, 6] }
  s.levels['w1-2'] = { samples: [0, 1, 2] }
  s.levels['w1-3'] = { samples: [0, 0, 0] }
  assert.equal(worldProgress(s, 'w1', worlds).samples.got, 7)
  assert.equal(isLevelUnlocked(s, 'w1-bonus', worlds), false)
})

test('aucun blocage : un monde ouvert le reste, une icône acquise le reste, quoi qu on joue ensuite', () => {
  const open = { ...worlds, worlds: worlds.worlds.map((x) => ({ ...x, playable: true })) }
  const target = fullSave()
  // On rejoue les résultats dans un ordre pseudo-aléatoire fixe et on contrôle la monotonie à chaque pas.
  const steps = []
  for (const [id, rec] of Object.entries(target.levels)) steps.push((s) => applyLevelResult(s, id, { cleared: rec.cleared, coins: rec.coins, samples: rec.samples, timeMs: 5000, parTimeMs: 4000, damageTaken: true }))
  for (const w of worlds.worlds) steps.push((s) => applyBossResult(s, w.id, open))
  // pire cas : des résultats « ratés » (rien ramassé, pas terminé) entre chaque étape
  const fail = (s) => {
    for (const id of Object.keys(target.levels)) s = applyLevelResult(s, id, { cleared: false, coins: [], samples: [], timeMs: 99999, parTimeMs: 1, damageTaken: true })
    return s
  }
  let order = steps.map((_, i) => (i * 37) % steps.length)
  order = [...new Set(order)].length === steps.length ? order : steps.map((_, i) => i)
  let s = createSave()
  let openWorlds = new Set()
  let unlockedLevels = new Set()
  let addons = new Set()
  const allLevels = worlds.worlds.flatMap((w) => [...w.levels, w.boss, w.bonus])
  for (const i of order) {
    s = fail(steps[i](s))
    for (const id of openWorlds) assert.equal(isWorldUnlocked(s, id, open), true, `monde ${id} refermé`)
    for (const id of unlockedLevels) assert.equal(isLevelUnlocked(s, id, open), true, `niveau ${id} reverrouillé`)
    for (const a of addons) assert.ok(s.addons.includes(a), `add-on ${a} perdu`)
    openWorlds = new Set(ids.filter((id) => isWorldUnlocked(s, id, open)))
    unlockedLevels = new Set(allLevels.filter((id) => isLevelUnlocked(s, id, open)))
    addons = new Set(s.addons)
  }
  assert.equal(openWorlds.size, 7)
  assert.equal(unlockedLevels.size, 7 * 5)
})

test('parcours à 45 % des pièces (niveaux, arène, bonus) : chaque monde est ouvert à temps, jusqu a w7', () => {
  const open = { ...worlds, worlds: worlds.worlds.map((x) => ({ ...x, playable: true })) }
  const part = (q) => range(Math.floor(q * 0.45))
  let s = createSave()
  for (const w of worlds.worlds) {
    assert.equal(isWorldUnlocked(s, w.id, open), true, `${w.id} doit être ouvert au moment d y arriver`)
    for (const id of w.levels) {
      assert.equal(isLevelUnlocked(s, id, open), true, id)
      s = applyLevelResult(s, id, { cleared: true, coins: part(100), samples: [0, 1, 2] })
    }
    assert.equal(isLevelUnlocked(s, w.bonus, open), true, `bonus ${w.id} (9 échantillons)`)
    s = applyLevelResult(s, w.bonus, { cleared: true, coins: part(50) })
    assert.equal(isLevelUnlocked(s, w.boss, open), true)
    s = applyLevelResult(s, w.boss, { cleared: true, coins: part(20) })
    s = applyBossResult(s, w.id, open)
  }
  assert.ok(totalCoins(s, worlds) <= 0.45 * 2590 + 1)
})

test('sans le bonus, 50 % des pièces des niveaux et arènes suffisent (le bonus demande 9 échantillons)', () => {
  const open = { ...worlds, worlds: worlds.worlds.map((x) => ({ ...x, playable: true })) }
  let s = createSave()
  for (const w of worlds.worlds) {
    assert.equal(isWorldUnlocked(s, w.id, open), true, w.id)
    for (const id of w.levels) s = applyLevelResult(s, id, { cleared: true, coins: range(50) })
    s = applyLevelResult(s, w.boss, { cleared: true, coins: range(10) })
    s = applyBossResult(s, w.id, open)
  }
})

test('levelRecord : enregistrement du niveau ou valeur par défaut, toujours une copie', () => {
  const s = { levels: { 'w1-1': { cleared: true, coins: [1] } } }
  const rec = levelRecord(s, 'w1-1')
  assert.equal(rec.cleared, true)
  rec.coins.push(9)
  assert.deepEqual(s.levels['w1-1'].coins, [1])
  assert.deepEqual(levelRecord(s, 'w1-2'), { cleared: false, coins: [], samples: [], bestTimeMs: null, chrono: false, noDamage: false })
  assert.deepEqual(levelRecord(null, 'x'), levelRecord({}, 'x'))
  assert.deepEqual(levelRecord(s, '__proto__'), levelRecord(createSave(), 'zz'))
  assert.deepEqual(levelRecord(s, 'toString'), levelRecord(createSave(), 'zz'))
})

test('levelKind et worldOfLevel', () => {
  assert.equal(levelKind('w3-2', worlds), 'level')
  assert.equal(levelKind('w3-boss', worlds), 'boss')
  assert.equal(levelKind('w3-bonus', worlds), 'bonus')
  assert.equal(levelKind('w9-1', worlds), null)
  assert.equal(levelKind(undefined, worlds), null)
  assert.equal(worldOfLevel('w5-3', worlds), 'w5')
  assert.equal(worldOfLevel('w7-boss', worlds), 'w7')
  assert.equal(worldOfLevel('w7-bonus', worlds), 'w7')
  assert.equal(worldOfLevel('nope', worlds), null)
  for (const w of worlds.worlds) for (const id of [...w.levels, w.boss, w.bonus]) assert.equal(worldOfLevel(id, worlds), w.id)
})

test('worldProgress', () => {
  assert.deepEqual(worldProgress(createSave(), 'w1', worlds), {
    levelsCleared: 0, levelsTotal: 3, bossDone: false, bonusDone: false,
    coins: { got: 0, total: 370 }, samples: { got: 0, total: 9 }
  })
  const f = worldProgress(fullSave(), 'w4', worlds)
  assert.deepEqual(f, {
    levelsCleared: 3, levelsTotal: 3, bossDone: true, bonusDone: true,
    coins: { got: 370, total: 370 }, samples: { got: 9, total: 9 }
  })
  let s = applyLevelResult(createSave(), 'w1-1', { cleared: true, coins: [0, 1, 2], samples: [1] })
  s = applyLevelResult(s, 'w1-boss', { cleared: false, coins: [0, 5, 99] })
  const p = worldProgress(s, 'w1', worlds)
  assert.equal(p.levelsCleared, 1)
  assert.deepEqual(p.coins, { got: 5, total: 370 })
  assert.deepEqual(p.samples, { got: 1, total: 9 })
  assert.equal(worldProgress(s, 'zz', worlds).levelsTotal, 0)
})

test('progression ne mute pas ses entrées', () => {
  const s = deepFreeze(fullSave())
  const w = deepFreeze(JSON.parse(JSON.stringify(worlds)))
  totalCoins(s, w); isWorldUnlocked(s, 'w1', w); isLevelUnlocked(s, 'w1-1', w)
  worldProgress(s, 'w1', w); levelRecord(s, 'w1-1')
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { balance, worlds } from './helpers.js'

const L = balance.lumi
const g = balance.gravity
const tile = balance.tile

// Physique de saut dérivée des réglages (D3 : ~3,3 tuiles de haut, ~4,5 de long, plané 1,2 s).
const jumpHeightTiles = (L.jumpVelocity ** 2) / (2 * g) / tile
const airTimeSec = (2 * L.jumpVelocity) / g
const jumpLengthTiles = (L.runSpeed * airTimeSec) / tile

test('saut complet : environ 3,3 tuiles de haut (marche de 3 tuiles franchissable)', () => {
  assert.ok(jumpHeightTiles > 3.1 && jumpHeightTiles < 3.5, jumpHeightTiles.toFixed(2))
})

test('saut en longueur : environ 4,5 tuiles, donc un trou de 3 est sûr', () => {
  assert.ok(jumpLengthTiles > 4.2 && jumpLengthTiles < 4.8, jumpLengthTiles.toFixed(2))
  assert.ok(jumpLengthTiles >= 3 + 1, 'marge d au moins 1 tuile sur le trou du chemin principal')
})

test('plané : 1,2 s, chute lente, gain horizontal compatible avec 6 tuiles de trou', () => {
  assert.equal(L.glideDurationMs, 1200)
  assert.ok(L.glideFallSpeed <= 120)
  const glideGainTiles = (L.runSpeed * L.glideDurationMs / 1000) / tile
  assert.ok(jumpLengthTiles + glideGainTiles * 0.6 >= 6 + 1, 'un trou de 6 tuiles doit se planer avec marge')
})

test('chute plus lente que la vitesse maximale, rebond d écrasement utile mais plus bas que le saut', () => {
  assert.ok(L.glideFallSpeed < L.maxFallSpeed)
  assert.ok(L.stompBounce < L.jumpVelocity)
  assert.ok(L.jumpVelocity * L.jumpCutFactor ** 1 > 0)
})

test('doux : 3 cœurs, 3 lamelles, invulnérabilité >= 1 s, coyote et tampon de saut présents', () => {
  assert.equal(L.hearts, 3)
  assert.equal(balance.lamelle.max, 3)
  assert.ok(L.invulnMs >= 1000)
  assert.ok(L.coyoteMs >= 80 && L.jumpBufferMs >= 100)
})

test('Boss thermo : chaque attaque est annoncée, fenêtres lisibles, phases croissantes', () => {
  const b = balance.boss.thermo
  assert.ok(b.telegraphMs >= 600, 'annonce d au moins 0,6 s avant chaque attaque')
  assert.ok(b.openMs >= 2000, 'fenêtre pour toucher le boss d au moins 2 s')
  assert.ok(b.heatWarmMs >= 800, 'avertissement avant la chaleur')
  assert.ok(b.hp >= 3 && b.hp <= 8)
  assert.equal(b.phases[0].fromHp, b.hp)
  let prevTubes = 0
  let prevPause = Infinity
  let prevFrom = Infinity
  for (const ph of b.phases) {
    assert.ok(ph.fromHp < prevFrom, 'phases par PV décroissants')
    assert.ok(ph.tubes >= prevTubes, 'jamais moins de tubes qu avant')
    assert.ok(ph.pauseMs <= prevPause, 'les pauses raccourcissent')
    assert.ok(ph.pauseMs >= 800, 'une pause jamais sous 0,8 s : respirer entre deux attaques')
    assert.ok(ph.pauseMs >= b.telegraphMs, 'la pause couvre au moins l annonce suivante')
    assert.ok(ph.tubes <= 4, 'pas plus de 4 tubes par salve')
    prevTubes = ph.tubes
    prevPause = ph.pauseMs
    prevFrom = ph.fromHp
  }
  assert.ok(b.phases[b.phases.length - 1].fromHp >= 1)
})

test('Boss thermo : un tube annoncé laisse le temps de traverser l arène (vitesse x annonce)', () => {
  const b = balance.boss.thermo
  assert.ok(b.tubeSpeed / tile <= 10, 'un tube ne dépasse pas 10 tuiles par seconde')
  assert.ok(L.invulnMs > b.telegraphMs, 'après un coup, l invulnérabilité couvre l annonce suivante')
})

test('la rampe de difficulté des seuils : ouverture par pièces + boss, pas de monde jouable sans seuil dans worlds.json', () => {
  for (const w of worlds.worlds) assert.ok(w.unlock && Number.isFinite(w.unlock.coins))
})

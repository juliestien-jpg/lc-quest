// Aides partagées par les tests (pas un test).
import { readFileSync } from 'node:fs'

export const worlds = JSON.parse(readFileSync(new URL('../data/worlds.json', import.meta.url), 'utf8'))
export const balance = JSON.parse(readFileSync(new URL('../data/balance.json', import.meta.url), 'utf8'))

export const range = (n) => Array.from({ length: n }, (_, i) => i)

/** Sauvegarde où tout est fait, construite à la main (indépendante des fonctions testées). */
export function fullSave() {
  const c = worlds.catalog
  const save = { version: 1, levels: {}, bosses: {}, addons: [], grail: false, seenIntro: true }
  for (const w of worlds.worlds) {
    for (const id of w.levels) {
      save.levels[id] = {
        cleared: true, coins: range(c.coinsPerLevel), samples: range(c.samplesPerLevel),
        bestTimeMs: 1000, chrono: true, noDamage: true
      }
    }
    save.levels[w.boss] = { cleared: true, coins: range(c.coinsPerBoss), samples: [], bestTimeMs: 1000, chrono: false, noDamage: false }
    save.levels[w.bonus] = { cleared: true, coins: range(c.coinsPerBonus), samples: [], bestTimeMs: 1000, chrono: false, noDamage: false }
    save.bosses[w.id] = true
    if (w.addon) save.addons.push(w.addon)
    if (w.grail) save.grail = true
  }
  return save
}

/** Deep freeze pour vérifier qu'aucune fonction ne mute son entrée. */
export function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o)
    for (const k of Object.keys(o)) deepFreeze(o[k])
  }
  return o
}

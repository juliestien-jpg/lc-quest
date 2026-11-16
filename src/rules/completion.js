// Complétion (D6). Fonction pure, totaux tirés du catalogue de worlds.json.
import { migrateSave } from './save.js'
import { levelRecord, coinQuota, ownedAddons } from './progression.js'

/** Totaux du catalogue (aussi utiles aux tests et à l'écran de complétion). */
export function catalogTotals(worlds) {
  const c = worlds.catalog
  const t = { coins: 0, samples: 0, items: 0, challenges: 0 }
  let grail = false
  for (const w of worlds.worlds) {
    t.coins += w.levels.length * c.coinsPerLevel + c.coinsPerBoss + c.coinsPerBonus
    t.samples += w.levels.length * c.samplesPerLevel
    t.challenges += w.levels.length * c.challengesPerLevel + 1
    if (w.addon) t.items++
    if (w.grail) grail = true
  }
  if (grail) t.items++
  return t
}

export function completion(save, worlds) {
  const s = migrateSave(save)
  const total = catalogTotals(worlds)
  const got = { coins: 0, samples: 0, items: 0, challenges: 0 }
  for (const w of worlds.worlds) {
    const entries = [...w.levels.map((id) => [id, 'level']), [w.boss, 'boss'], [w.bonus, 'bonus']]
    for (const [id, kind] of entries) {
      const rec = levelRecord(s, id)
      const q = coinQuota(kind, worlds)
      got.coins += rec.coins.filter((i) => i < q).length
      if (kind === 'level') {
        got.samples += rec.samples.filter((i) => i < worlds.catalog.samplesPerLevel).length
        if (rec.chrono && rec.cleared) got.challenges++
        if (rec.noDamage && rec.cleared) got.challenges++
      } else if (kind === 'bonus' && rec.cleared) {
        got.challenges++
      }
    }
  }
  got.items = ownedAddons(s, worlds).length + (s.grail && worlds.worlds.some((w) => w.grail) ? 1 : 0)
  const parts = {}
  for (const k of Object.keys(got)) parts[k] = { got: Math.min(got[k], total[k]), total: total[k] }
  return { percent: percentOf(parts, worlds.weights), parts }
}

/** Calcul exact en BigInt (pas d'erreur de flottants), arrondi vers le bas. */
function percentOf(parts, weights) {
  const keys = Object.keys(parts).filter((k) => parts[k].total > 0 && (weights[k] || 0) > 0)
  if (keys.length === 0) return 0
  let den = 1n
  for (const k of keys) den *= BigInt(parts[k].total)
  let num = 0n
  let wsum = 0n
  for (const k of keys) {
    const w = BigInt(Math.round(weights[k] * 1000))
    wsum += w
    num += w * BigInt(parts[k].got) * (den / BigInt(parts[k].total))
  }
  const pct = Number((100n * num) / (wsum * den))
  return Math.max(0, Math.min(100, pct))
}

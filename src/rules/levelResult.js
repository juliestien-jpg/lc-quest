// Résultat d'un niveau ou d'un boss (D6). Fonctions pures : retournent une nouvelle sauvegarde.
import { migrateSave, sanitizeLevelRecord, isId } from './save.js'

const isNum = (v) => typeof v === 'number' && Number.isFinite(v)
const union = (a, b) => {
  const seen = new Set(a)
  const out = [...a]
  for (const v of b) if (isId(v) && !seen.has(v)) { seen.add(v); out.push(v) }
  return out
}

/**
 * result = { cleared, coins, samples, timeMs, parTimeMs, damageTaken }
 * Les arènes (-boss) et les bonus (-bonus) n'ont pas de défis chrono / sans dégât.
 * Les pièces et échantillons ramassés sont gardés même si le niveau n'est pas terminé.
 */
export function applyLevelResult(save, levelId, result) {
  const next = migrateSave(save)
  const r = result && typeof result === 'object' ? result : {}
  const prev = next.levels[levelId] || sanitizeLevelRecord(null)
  const cleared = r.cleared === true
  const rec = {
    cleared: prev.cleared || cleared,
    coins: union(prev.coins, Array.isArray(r.coins) ? r.coins : []),
    samples: union(prev.samples, Array.isArray(r.samples) ? r.samples : []),
    bestTimeMs: prev.bestTimeMs,
    chrono: prev.chrono,
    noDamage: prev.noDamage
  }
  if (cleared && isNum(r.timeMs) && r.timeMs > 0) {
    const t = Math.round(r.timeMs)
    rec.bestTimeMs = rec.bestTimeMs === null ? t : Math.min(rec.bestTimeMs, t)
  }
  const plain = !/-(boss|bonus)$/.test(String(levelId))
  if (plain && cleared) {
    if (isNum(r.timeMs) && isNum(r.parTimeMs) && r.timeMs <= r.parTimeMs) rec.chrono = true
    if (!r.damageTaken) rec.noDamage = true
  }
  next.levels[levelId] = rec
  return next
}

/** Boss vaincu : bosses[worldId], add-on du monde (une seule fois), ou Graal pour w7. */
export function applyBossResult(save, worldId, worlds) {
  const next = migrateSave(save)
  const list = worlds && Array.isArray(worlds.worlds) ? worlds.worlds : []
  const w = list.find((x) => x.id === worldId)
  if (!w) return next
  next.bosses[worldId] = true
  if (w.addon && !next.addons.includes(w.addon)) next.addons.push(w.addon)
  if (w.grail) next.grail = true
  return next
}

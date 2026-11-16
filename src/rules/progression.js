// Ouverture des mondes et des niveaux (D6). Fonctions pures.
import { migrateSave, emptyLevelRecord, sanitizeLevelRecord } from './save.js'

const clone = (rec) => ({ ...rec, coins: [...rec.coins], samples: [...rec.samples] })
const worldList = (worlds) => (worlds && Array.isArray(worlds.worlds) ? worlds.worlds : [])
const findWorld = (worldId, worlds) => worldList(worlds).find((w) => w.id === worldId) || null

/** Enregistrement du niveau, ou enregistrement vide par défaut (toujours une copie). */
export function levelRecord(save, levelId) {
  const has = save && save.levels && Object.prototype.hasOwnProperty.call(save.levels, levelId)
  return has ? clone(sanitizeLevelRecord(save.levels[levelId])) : emptyLevelRecord()
}

/** Id du monde contenant ce niveau (normal, arène ou bonus), sinon null. */
export function worldOfLevel(levelId, worlds) {
  for (const w of worldList(worlds)) {
    if (w.levels.includes(levelId) || w.boss === levelId || w.bonus === levelId) return w.id
  }
  return null
}

/** 'level' | 'boss' | 'bonus' | null */
export function levelKind(levelId, worlds) {
  for (const w of worldList(worlds)) {
    if (w.levels.includes(levelId)) return 'level'
    if (w.boss === levelId) return 'boss'
    if (w.bonus === levelId) return 'bonus'
  }
  return null
}

/** Quota de pièces d'un niveau selon son type. */
export function coinQuota(kind, worlds) {
  const c = worlds.catalog
  if (kind === 'level') return c.coinsPerLevel
  if (kind === 'boss') return c.coinsPerBoss
  if (kind === 'bonus') return c.coinsPerBonus
  return 0
}

const validCoins = (rec, kind, worlds) => rec.coins.filter((id) => id < coinQuota(kind, worlds))
const validSamples = (rec, kind, worlds) =>
  kind === 'level' ? rec.samples.filter((id) => id < worlds.catalog.samplesPerLevel) : []

/**
 * Pièces comptées. Sans `worlds`, tous les ids valides (entiers >= 0, sans doublon) sont comptés ;
 * avec `worlds`, seuls les niveaux connus et les ids sous le quota le sont.
 */
export function totalCoins(save, worlds) {
  const s = migrateSave(save)
  let n = 0
  for (const k of Object.keys(s.levels)) {
    if (!worlds) { n += s.levels[k].coins.length; continue }
    const kind = levelKind(k, worlds)
    if (kind) n += validCoins(s.levels[k], kind, worlds).length
  }
  return n
}

/** Add-ons connus possédés (sans doublon). */
export function ownedAddons(save, worlds) {
  const s = migrateSave(save)
  const known = new Set(worldList(worlds).map((w) => w.addon).filter(Boolean))
  return s.addons.filter((a) => known.has(a))
}

export function worldRequirement(worldId, worlds) {
  const w = findWorld(worldId, worlds)
  if (!w) return { coins: Infinity, boss: null, addons: Infinity }
  return { coins: w.unlock.coins, boss: w.unlock.boss, addons: w.unlock.addons }
}

export function isWorldUnlocked(save, worldId, worlds) {
  const w = findWorld(worldId, worlds)
  if (!w || w.playable === false) return false
  const s = migrateSave(save)
  const req = w.unlock
  if (totalCoins(s, worlds) < req.coins) return false
  if (req.boss && s.bosses[req.boss] !== true) return false
  if (ownedAddons(s, worlds).length < req.addons) return false
  return true
}

export function isLevelUnlocked(save, levelId, worlds) {
  const wid = worldOfLevel(levelId, worlds)
  if (!wid || !isWorldUnlocked(save, wid, worlds)) return false
  const w = findWorld(wid, worlds)
  const s = migrateSave(save)
  const cleared = (id) => levelRecord(s, id).cleared
  const idx = w.levels.indexOf(levelId)
  if (idx === 0) return true
  if (idx > 0) return cleared(w.levels[idx - 1])
  if (levelId === w.boss) return w.levels.every(cleared)
  if (levelId === w.bonus) {
    return worldProgress(s, wid, worlds).samples.got >= worlds.catalog.samplesPerLevel * w.levels.length
  }
  return false
}

export function worldProgress(save, worldId, worlds) {
  const out = {
    levelsCleared: 0, levelsTotal: 0, bossDone: false, bonusDone: false,
    coins: { got: 0, total: 0 }, samples: { got: 0, total: 0 }
  }
  const w = findWorld(worldId, worlds)
  if (!w) return out
  const s = migrateSave(save)
  out.levelsTotal = w.levels.length
  out.bossDone = s.bosses[worldId] === true
  out.bonusDone = levelRecord(s, w.bonus).cleared
  const entries = [...w.levels.map((id) => [id, 'level']), [w.boss, 'boss'], [w.bonus, 'bonus']]
  for (const [id, kind] of entries) {
    const rec = levelRecord(s, id)
    if (kind === 'level') {
      if (rec.cleared) out.levelsCleared++
      out.samples.total += worlds.catalog.samplesPerLevel
      out.samples.got += validSamples(rec, kind, worlds).length
    }
    out.coins.total += coinQuota(kind, worlds)
    out.coins.got += validCoins(rec, kind, worlds).length
  }
  return out
}

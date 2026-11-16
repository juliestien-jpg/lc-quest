// Sauvegarde v1 (D6). Fonctions pures : aucune horloge, aucun stockage, aucune mutation des entrées.
export const SAVE_VERSION = 1

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

/** Entier >= 0 utilisable comme id de pièce ou d'échantillon. */
export function isId(v) {
  return Number.isInteger(v) && v >= 0
}

function uniqueIds(arr) {
  if (!Array.isArray(arr)) return []
  const out = []
  const seen = new Set()
  for (const v of arr) {
    if (isId(v) && !seen.has(v)) { seen.add(v); out.push(v) }
  }
  return out
}

export function emptyLevelRecord() {
  return { cleared: false, coins: [], samples: [], bestTimeMs: null, chrono: false, noDamage: false }
}

/** Enregistrement de niveau valide à partir de n'importe quoi (copie, jamais l'entrée). */
export function sanitizeLevelRecord(raw) {
  const rec = emptyLevelRecord()
  if (!isObj(raw)) return rec
  rec.cleared = raw.cleared === true
  rec.coins = uniqueIds(raw.coins)
  rec.samples = uniqueIds(raw.samples)
  const t = raw.bestTimeMs
  rec.bestTimeMs = typeof t === 'number' && Number.isFinite(t) && t > 0 ? Math.round(t) : null
  rec.chrono = raw.chrono === true
  rec.noDamage = raw.noDamage === true
  return rec
}

export function createSave() {
  return {
    version: SAVE_VERSION,
    levels: {},
    bosses: {},
    addons: [],
    grail: false,
    seenIntro: false
  }
}

/**
 * Tout objet inconnu, null, chaîne, tableau, sauvegarde partielle ou d'une version future
 * donne une sauvegarde v1 valide, en gardant ce qui a la forme attendue.
 * Les niveaux et add-ons inconnus sont conservés (ils sont ignorés par la complétion).
 * Une version future est ramenée à 1 : à l'appelant de ne pas écraser une sauvegarde plus récente s'il le souhaite.
 */
export function migrateSave(raw) {
  const save = createSave()
  if (!isObj(raw)) return save
  if (isObj(raw.levels)) {
    for (const key of Object.keys(raw.levels)) {
      if (BAD_KEYS.has(key)) continue
      save.levels[key] = sanitizeLevelRecord(raw.levels[key])
    }
  }
  if (isObj(raw.bosses)) {
    for (const key of Object.keys(raw.bosses)) {
      if (BAD_KEYS.has(key)) continue
      if (raw.bosses[key] === true) save.bosses[key] = true
    }
  }
  if (Array.isArray(raw.addons)) {
    const seen = new Set()
    for (const a of raw.addons) {
      if (typeof a === 'string' && a !== '' && !seen.has(a)) { seen.add(a); save.addons.push(a) }
    }
  }
  save.grail = raw.grail === true
  save.seenIntro = raw.seenIntro === true
  if (typeof raw.updatedAt === 'string' && Number.isFinite(Date.parse(raw.updatedAt))) {
    save.updatedAt = raw.updatedAt
  }
  return save
}

// État partagé entre les scènes : données chargées, réglages, emplacement et sauvegarde en cours.
import { migrateSave, createSave } from '../rules/save.js';
import { readSlot, writeSlot, deleteSlot, loadSettings, saveSettings, SLOT_COUNT } from './storage.js';
import { setLang } from './i18n.js';
import { sound } from './sound.js';

export const G = {
  worlds: null, // data/worlds.json
  balance: null, // data/balance.json
  art: null, // module src/art/index.js (ou null si indisponible)
  settings: loadSettings(),
  slot: 1,
  save: null,
  saveFailed: false,
};

export function applySettings() {
  setLang(G.settings.lang);
  sound.setMuted(G.settings.muted);
  sound.setVolumes(G.settings.music, G.settings.sfx);
}

export function updateSettings(patch) {
  G.settings = { ...G.settings, ...patch };
  saveSettings(G.settings);
  applySettings();
}

/** Résumé des 3 emplacements pour l'écran titre. */
export function slotSummaries() {
  const out = [];
  for (let n = 1; n <= SLOT_COUNT; n++) {
    const raw = readSlot(n);
    out.push({ n, empty: !raw, save: raw ? migrateSave(raw) : null });
  }
  return out;
}

export function openSlot(n) {
  G.slot = n;
  const raw = readSlot(n);
  G.save = raw ? migrateSave(raw) : createSave();
  updateSettings({ lastSlot: n });
  if (!raw) persist();
}

export function eraseSlot(n) {
  deleteSlot(n);
}

export function setSave(next) {
  G.save = next;
  persist();
}

export function persist() {
  const stamped = writeSlot(G.slot, G.save);
  G.saveFailed = !stamped;
  if (stamped) G.save = stamped;
  return !!stamped;
}

export function worldById(id) {
  return G.worlds.worlds.find((w) => w.id === id) || null;
}

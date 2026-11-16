// Façade audio : charge src/core/audio.js (contrat D5) sans jamais bloquer le jeu.
// Si le module manque ou échoue, le jeu reste simplement muet.
const desired = { muted: false, music: 0.5, sfx: 0.8, micro: false, track: null };
let mod = null;
let unlocked = false;

const ready = import('./audio.js')
  .then((m) => {
    mod = m;
    safe(() => mod.setMuted(desired.muted));
    safe(() => mod.setVolumes({ music: desired.music, sfx: desired.sfx }));
    if (unlocked) {
      safe(() => mod.unlock());
      if (desired.track) safe(() => mod.playMusic(desired.track));
    }
  })
  .catch((err) => console.warn('[audio] module indisponible, jeu muet', err));

function safe(fn) {
  try {
    return fn();
  } catch (err) {
    console.warn('[audio]', err);
    return undefined;
  }
}

export const sound = {
  ready,
  unlock() {
    unlocked = true;
    if (mod) safe(() => mod.unlock());
  },
  sfx(name) {
    if (mod) safe(() => mod.playSfx(name));
  },
  music(track) {
    desired.track = track;
    if (mod && unlocked) safe(() => mod.playMusic(track));
  },
  stopMusic(fadeMs = 600) {
    desired.track = null;
    if (mod) safe(() => mod.stopMusic(fadeMs));
  },
  micro(on) {
    desired.micro = on;
    if (mod) safe(() => mod.setMicroMode(on));
  },
  setMuted(on) {
    desired.muted = on;
    if (mod) safe(() => mod.setMuted(on));
  },
  isMuted() {
    return desired.muted;
  },
  setVolumes(music, sfx) {
    desired.music = music;
    desired.sfx = sfx;
    if (mod) safe(() => mod.setVolumes({ music, sfx }));
  },
};

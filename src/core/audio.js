// LabCollector Quest - audio (contrat D5).
// Tout est synthétisé avec Web Audio : aucun fichier audio, aucune bibliothèque.
// Le module ne garde que de l'état en mémoire ; le jeu appelle setMuted/setVolumes
// au démarrage avec les réglages sauvegardés. Aucune logique de jeu ici.
//
// Chaîne : voix -> (session musique -> filtre oculaire -> bus musique) / bus effets
//          -> master (muet) -> compresseur -> sortie.

const MUSIC_HEADROOM = 0.6
const SFX_HEADROOM = 0.9
const MAX_VOICES = 90
const LOOKAHEAD = 0.25 // s planifiées à l'avance
const TICK_MS = 40

let ctx = null
let master = null
let musicBus = null
let sfxBus = null
let musicFilter = null
let reverbWet = null
let noiseBuf = null
let activeVoices = 0
let hiddenPaused = false
let unlocked = false
let timer = null
let current = null // session musicale courante
let pendingTrack = null // piste demandée avant unlock()
let microOn = false

let muted = false
let volMusic = 0.5
let volSfx = 0.8

const clamp01 = (v) => (typeof v === 'number' && isFinite(v) ? Math.min(1, Math.max(0, v)) : null)
const rand = (a, b) => a + Math.random() * (b - a)
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12)

// ---------------------------------------------------------------- initialisation

function init() {
  if (ctx) return true
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
  if (!AC) return false
  try {
    ctx = new AC({ latencyHint: 'interactive' })
  } catch (e) {
    ctx = null
    return false
  }
  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -16
  comp.knee.value = 14
  comp.ratio.value = 5
  comp.attack.value = 0.005
  comp.release.value = 0.22
  comp.connect(ctx.destination)

  master = ctx.createGain()
  master.gain.value = muted ? 0 : 1
  master.connect(comp)

  sfxBus = ctx.createGain()
  sfxBus.gain.value = volSfx * SFX_HEADROOM
  sfxBus.connect(master)

  musicBus = ctx.createGain()
  musicBus.gain.value = volMusic * MUSIC_HEADROOM
  musicBus.connect(master)

  // Filtre « oculaire » : ouvert en vue normale, assourdi + réverbéré en vue microscope.
  musicFilter = ctx.createBiquadFilter()
  musicFilter.type = 'lowpass'
  musicFilter.frequency.value = 18000
  musicFilter.Q.value = 0.6
  musicFilter.connect(musicBus)

  const conv = ctx.createConvolver()
  conv.buffer = makeImpulse(1.5)
  reverbWet = ctx.createGain()
  reverbWet.gain.value = 0
  musicFilter.connect(conv)
  conv.connect(reverbWet)
  reverbWet.connect(musicBus)

  noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate)
  const d = noiseBuf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1

  applyMicro(true)
  return true
}

function makeImpulse(seconds) {
  const len = Math.floor(ctx.sampleRate * seconds)
  const buf = ctx.createBuffer(2, len, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c)
    let lp = 0
    for (let i = 0; i < len; i++) {
      const x = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3)
      lp += (x - lp) * 0.35 // adoucit les aigus de la queue
      d[i] = lp
    }
  }
  return buf
}

function ready() {
  return !!ctx && unlocked && !hiddenPaused && ctx.state !== 'closed'
}

function applyMicro(instant) {
  if (!ctx) return
  const t = ctx.currentTime
  const tc = instant ? 0.001 : 0.18
  musicFilter.frequency.setTargetAtTime(microOn ? 780 : 18000, t, tc)
  musicFilter.Q.setTargetAtTime(microOn ? 1.1 : 0.6, t, tc)
  reverbWet.gain.setTargetAtTime(microOn ? 0.55 : 0, t, tc)
}

// ---------------------------------------------------------------- briques sonores

// Habille une source (oscillateur ou bruit) : filtre, enveloppe, modulation, nettoyage.
function voice(o) {
  if (!ctx || activeVoices > MAX_VOICES) return
  const t = Math.max(o.t, ctx.currentTime)
  const dur = o.dur
  const nodes = [o.src]
  let last = o.src
  if (o.filter) {
    const f = ctx.createBiquadFilter()
    f.type = o.filter.type || 'lowpass'
    f.frequency.setValueAtTime(o.filter.f0, t)
    if (o.filter.f1) f.frequency.exponentialRampToValueAtTime(o.filter.f1, t + (o.filter.t || dur))
    f.Q.value = o.filter.q || 0.7
    last.connect(f)
    last = f
    nodes.push(f)
  }
  const g = ctx.createGain()
  const a = o.a || 0.004
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(o.peak, t + a)
  if (o.hold) {
    const rel = Math.min(o.rel || 0.1, dur * 0.5)
    g.gain.setValueAtTime(o.peak, t + dur - rel)
  }
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  last.connect(g)
  last = g
  nodes.push(g)
  if (o.am) {
    const am = ctx.createGain()
    am.gain.value = 1 - o.am.depth
    const lfo = ctx.createOscillator()
    lfo.frequency.value = o.am.rate
    const lg = ctx.createGain()
    lg.gain.value = o.am.depth
    lfo.connect(lg)
    lg.connect(am.gain)
    lfo.start(t)
    lfo.stop(t + dur + 0.06)
    last.connect(am)
    last = am
    nodes.push(am, lfo, lg)
  }
  last.connect(o.dest)
  if (o.extra) nodes.push(...o.extra)
  const end = t + dur + 0.05
  activeVoices++
  o.src.onended = () => {
    activeVoices--
    for (const n of nodes) {
      try { n.disconnect() } catch (e) { /* déjà détaché */ }
    }
  }
  if (o.src.buffer) o.src.start(t, o.offset || 0)
  else o.src.start(t)
  o.src.stop(end)
}

function tone(o) {
  if (!ctx) return
  const osc = ctx.createOscillator()
  osc.type = o.type || 'sine'
  const t = Math.max(o.t, ctx.currentTime)
  osc.frequency.setValueAtTime(o.f0, t)
  if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + (o.glide || o.dur))
  if (o.detune) osc.detune.value = o.detune
  let extra
  if (o.vib) {
    const vib = ctx.createOscillator()
    vib.frequency.value = o.vib.rate
    const vg = ctx.createGain()
    vg.gain.value = o.vib.cents
    vib.connect(vg)
    vg.connect(osc.detune)
    vib.start(t)
    vib.stop(t + o.dur + 0.06)
    extra = [vib, vg]
  }
  voice({ ...o, src: osc, extra })
}

function noise(o) {
  if (!ctx) return
  const src = ctx.createBufferSource()
  src.buffer = noiseBuf
  voice({ ...o, src, offset: rand(0, 0.5) })
}

function bell(f, t, peak, dur, dest) {
  tone({ f0: f, t, dur, peak, a: 0.003, dest })
  tone({ f0: f * 2.76, t, dur: dur * 0.45, peak: peak * 0.22, a: 0.002, dest })
  tone({ f0: f * 5.4, t, dur: dur * 0.2, peak: peak * 0.07, a: 0.002, dest })
}

// ---------------------------------------------------------------- voix musicales

const VOICES = {
  marimba(f, t, dur, vel, out) {
    tone({ f0: f, t, dur: Math.min(0.5, 0.18 + dur * 0.5), peak: 0.34 * vel, a: 0.003, dest: out })
    tone({ f0: f * 4, t, dur: 0.07, peak: 0.1 * vel, a: 0.002, dest: out })
    tone({ f0: f * 10, t, dur: 0.02, peak: 0.025 * vel, a: 0.001, dest: out })
  },
  pluck(f, t, dur, vel, out) {
    tone({ f0: f, type: 'triangle', t, dur: 0.28, peak: 0.2 * vel, a: 0.004, filter: { f0: 3200, f1: 700, t: 0.22 }, dest: out })
  },
  buzz(f, t, dur, vel, out) {
    const d = Math.min(0.3, 0.1 + dur * 0.6)
    tone({ f0: f, type: 'sawtooth', t, dur: d, peak: 0.1 * vel, a: 0.006, filter: { f0: 1500, f1: 450, t: 0.18, q: 1 }, dest: out })
    tone({ f0: f, t, dur: d, peak: 0.12 * vel, a: 0.006, dest: out })
  },
  flute(f, t, dur, vel, out) {
    tone({ f0: f, t, dur, peak: 0.2 * vel, a: 0.05, hold: true, rel: 0.14, vib: { rate: 5.2, cents: 9 }, dest: out })
    tone({ f0: f * 2, t, dur, peak: 0.03 * vel, a: 0.06, hold: true, rel: 0.14, dest: out })
  },
  bass(f, t, dur, vel, out) {
    const d = Math.max(0.12, dur * 0.9)
    tone({ f0: f, t, dur: d, peak: 0.34 * vel, a: 0.01, hold: true, rel: 0.06, dest: out })
    tone({ f0: f * 2, type: 'triangle', t, dur: d, peak: 0.06 * vel, a: 0.01, filter: { f0: 700, f1: 300, t: d }, dest: out })
  },
  bell(f, t, dur, vel, out) {
    bell(f, t, 0.17 * vel, Math.max(0.5, dur), out)
  },
  glass(f, t, dur, vel, out) { // note de verre : sinus doux, deux harmoniques courtes, léger battement
    tone({ f0: f, t, dur: Math.min(1.2, 0.55 + dur * 0.35), peak: 0.22 * vel, a: 0.004, dest: out })
    tone({ f0: f * 1.004, t, dur: 0.4, peak: 0.05 * vel, a: 0.004, dest: out })
    tone({ f0: f * 2.76, t, dur: 0.16, peak: 0.04 * vel, a: 0.002, dest: out })
    tone({ f0: f * 5.4, t, dur: 0.05, peak: 0.01 * vel, a: 0.001, dest: out })
  },
  felt(f, t, dur, vel, out) { // petit clavier feutré
    tone({ f0: f, t, dur: 0.4, peak: 0.16 * vel, a: 0.01, filter: { f0: 1500, f1: 600, t: 0.3 }, dest: out })
    tone({ f0: f * 2, t, dur: 0.12, peak: 0.03 * vel, a: 0.006, dest: out })
  },
  pad(f, t, dur, vel, out) {
    for (const dt of [-7, 7]) {
      tone({ f0: f, type: 'triangle', t, dur, peak: 0.07 * vel, a: Math.min(0.35, dur * 0.4), hold: true, rel: Math.min(0.5, dur * 0.4), detune: dt, filter: { f0: 900, q: 0.5 }, dest: out })
    }
  },
}

function hum(f, t, dur, out) {
  tone({ f0: f, type: 'triangle', t, dur, peak: 0.07, a: 0.25, hold: true, rel: 0.3, filter: { f0: 280, q: 0.6 }, am: { rate: 5.5, depth: 0.35 }, dest: out })
}

// batterie douce
const DRUMS = {
  k(t, v, out) {
    tone({ f0: 115, f1: 50, glide: 0.1, t, dur: 0.22, peak: 0.42 * v, a: 0.004, dest: out })
  },
  s(t, v, out) {
    noise({ t, dur: 0.12, peak: 0.16 * v, a: 0.003, filter: { type: 'bandpass', f0: 1900, q: 0.8 }, dest: out })
    tone({ f0: 200, f1: 150, t, dur: 0.08, peak: 0.12 * v, a: 0.002, dest: out })
  },
  h(t, v, out) {
    noise({ t, dur: 0.04, peak: 0.07 * v, a: 0.002, filter: { type: 'bandpass', f0: 7500, q: 0.9 }, dest: out })
  },
  t(t, v, out) {
    tone({ f0: 920, t, dur: 0.05, peak: 0.12 * v, a: 0.001, dest: out })
    noise({ t, dur: 0.02, peak: 0.05 * v, a: 0.001, filter: { type: 'bandpass', f0: 2600, q: 1 }, dest: out })
  },
  sh(t, v, out) {
    noise({ t, dur: 0.07, peak: 0.07 * v, a: 0.015, filter: { type: 'bandpass', f0: 5200, q: 0.7 }, dest: out })
  },
  c(t, v, out) { // déclic d'obturateur, court et sec
    noise({ t, dur: 0.022, peak: 0.1 * v, a: 0.001, filter: { type: 'bandpass', f0: 3400, q: 1.1 }, dest: out })
    tone({ f0: 1250, t, dur: 0.03, peak: 0.05 * v, a: 0.001, dest: out })
  },
  d(t, v, out) { // double déclic : ouverture puis fermeture
    DRUMS.c(t, v, out)
    noise({ t: t + 0.055, dur: 0.03, peak: 0.07 * v, a: 0.001, filter: { type: 'bandpass', f0: 2300, q: 1 }, dest: out })
    tone({ f0: 820, t: t + 0.055, dur: 0.04, peak: 0.05 * v, a: 0.001, dest: out })
  },
}

// ---------------------------------------------------------------- compositions
// Notation : "pas:note:longueur" (pas = double-croche dans la mesure, 16 par mesure).
// Basse : degré r (fondamentale), 3, 5, 7, o (octave). Accompagnement : "pas:indice[:longueur]".

const TRACKS = {
  // Joyeux, accueillant. Do majeur, marimba et petite basse. 16 mesures.
  title: {
    bpm: 104, loop: true, swing: 0,
    lead: 'marimba', leadVel: 1, bassVoice: 'bass', compVoice: 'pluck', compVel: 0.55, pad: 'pad',
    bass: '0:r:4 6:5:2 8:o:3 12:5:3',
    comp: '2:1 5:2 8:1 10:2 13:0',
    drums: { k: 'x.....o.x.......', h: '..x...x...x...x.', sh: 'o.o.o.o.o.o.o.o.' },
    sections: [
      {
        chords: ['C', 'Em7', 'Fmaj7', 'G', 'Am', 'F', 'Dm7', 'G'],
        melody: [
          '0:e5:3 4:g5:2 6:a5:2 8:g5:4',
          '0:e5:2 2:g5:2 4:b5:4 8:a5:2 10:g5:2 12:e5:4',
          '0:f5:3 4:a5:2 6:c6:2 8:a5:4 12:g5:2 14:f5:2',
          '0:d5:4 4:g5:4 8:b5:2 10:a5:2 12:g5:4',
          '0:c6:3 4:b5:1 5:a5:3 8:e5:4 12:a5:4',
          '0:a5:2 2:c6:2 4:a5:2 6:f5:2 8:g5:4 12:a5:4',
          '0:d6:3 4:c6:2 6:a5:2 8:f5:4 12:a5:2 14:g5:2',
          '0:g5:6 8:b5:2 10:d6:2 12:g5:4',
        ],
      },
      {
        chords: ['F', 'G', 'Em', 'Am', 'F', 'C', 'Dm7', 'G'],
        drums: { k: 'x...x...x...x...', h: 'x.x.x.x.x.x.x.x.', sh: 'o.o.o.o.o.o.o.o.', t: '....x.......x...' },
        melody: [
          '0:c6:4 4:a5:2 6:c6:2 8:f6:4 12:e6:2 14:d6:2',
          '0:d6:3 4:b5:2 6:d6:2 8:g6:4 12:d6:4',
          '0:e6:4 4:b5:2 6:g5:2 8:b5:4 12:e6:4',
          '0:c6:2 2:e6:2 4:a6:4 8:e6:2 10:c6:2 12:a5:4',
          '0:a5:2 2:c6:2 4:f6:4 8:e6:2 10:d6:2 12:c6:4',
          '0:e6:3 4:d6:1 5:c6:3 8:g5:4 12:c6:4',
          '0:d6:2 2:f6:2 4:a6:4 8:g6:2 10:f6:2 12:e6:4',
          '0:d6:4 4:b5:2 6:g5:2 8:d5:4 12:g5:4',
        ],
      },
    ],
  },

  // Léger, promenade. Sol majeur, flûte, basse pizzicato, léger swing. 16 mesures.
  map: {
    bpm: 92, loop: true, swing: 0.14,
    lead: 'flute', leadVel: 0.9, bassVoice: 'bass', compVoice: 'pluck', compVel: 0.5, pad: 'pad',
    bass: '0:r:2 4:5:2 8:3:2 12:5:2',
    comp: '2:2 6:1 10:2 14:1',
    drums: { t: 'x...o...x...o...', sh: '..o...o...o...o.', h: '....x.......x...' },
    sections: [
      {
        chords: ['G', 'Em', 'C', 'D', 'G', 'Bm', 'Am', 'D'],
        melody: [
          '0:b5:4 4:d6:2 6:b5:2 8:g5:4 12:a5:4',
          '0:g5:3 4:e5:1 5:g5:3 8:b5:4 12:a5:2 14:g5:2',
          '0:e5:4 4:g5:2 6:c6:2 8:b5:4 12:g5:4',
          '0:a5:3 4:f#5:1 5:a5:3 8:d6:6 14:c#6:2',
          '0:b5:2 2:d6:2 4:g6:4 8:d6:4 12:b5:4',
          '0:d6:3 4:b5:1 5:f#5:3 8:b5:4 12:d6:4',
          '0:c6:2 2:b5:2 4:a5:4 8:e5:2 10:a5:2 12:c6:4',
          '0:a5:4 4:f#5:4 8:a5:2 10:c6:2 12:d6:4',
        ],
      },
      {
        chords: ['C', 'D', 'Bm', 'Em', 'Am', 'C', 'D', 'G'],
        melody: [
          '0:g6:4 4:e6:2 6:c6:2 8:e6:4 12:g5:4',
          '0:f#6:3 4:d6:1 5:a5:3 8:d6:8',
          '0:d6:2 2:f#6:2 4:b6:4 8:a6:2 10:f#6:2 12:d6:4',
          '0:e6:3 4:g6:1 5:b5:3 8:g5:4 12:b5:4',
          '0:c6:4 4:e6:4 8:a6:4 12:e6:4',
          '0:g6:2 2:e6:2 4:c6:4 8:g5:2 10:e5:2 12:g5:4',
          '0:a5:2 2:c6:2 4:d6:4 8:f#6:4 12:a6:4',
          '0:g6:8 8:d6:4 12:b5:4',
        ],
      },
    ],
  },

  // Biologie moléculaire : ronronnement de labo, marimba, bulles de pipette. 32 mesures.
  w1: {
    bpm: 118, loop: true, swing: 0.08, hum: true,
    lead: 'marimba', leadVel: 1, bassVoice: 'bass', compVoice: 'pluck', compVel: 0.5,
    bass: '0:r:3 4:r:1 6:5:2 8:r:3 12:5:1 14:o:2',
    comp: '1:2 3:1 6:2 9:1 11:2 14:1',
    drums: { k: 'x.......x.......', t: '..x...x...x...x.', h: 'o.o.o.o.o.o.o.o.', sh: '.o.o.o.o.o.o.o.o' },
    order: [0, 1, 2, 1], // A, A', B, A' : 32 mesures
    sections: [
      {
        chords: ['Dm7', 'G7', 'Dm7', 'Am7', 'Dm7', 'G', 'Cmaj7', 'Am7'],
        comp: '3:2 9:1 14:2',
        drums: { k: 'x.......x.......', t: '....x.......x...', h: 'o.o.o.o.o.o.o.o.' },
        melody: [
          '0:a5:2 3:d6:2 6:c6:2 8:a5:4 12:f5:2 14:g5:2',
          '0:b5:3 4:g5:1 5:b5:3 8:d6:4 12:c6:2 14:b5:2',
          '0:a5:2 3:d6:2 6:f6:2 8:e6:4 12:d6:2 14:c6:2',
          '0:e6:4 4:c6:2 6:a5:2 8:b5:2 10:c6:2 12:a5:4',
          '0:d6:2 3:f6:2 6:a6:2 8:g6:2 10:f6:2 12:e6:2 14:d6:2',
          '0:d6:2 2:e6:2 4:g6:4 8:b5:4 12:d6:4',
          '0:e6:3 4:g6:1 5:e6:3 8:c6:2 10:b5:2 12:g5:4',
          '0:a5:4 4:c6:2 6:e6:2 8:e6:2 10:d6:2 12:a5:4',
        ],
      },
      {
        chords: ['Dm7', 'G7', 'Dm7', 'Am7', 'Dm7', 'G', 'Cmaj7', 'Am7'],
        melody: [
          '0:a5:2 3:d6:2 6:c6:2 8:a5:2 10:c6:2 12:d6:4',
          '0:b5:2 2:d6:2 4:g6:4 8:f6:2 10:d6:2 12:b5:4',
          '0:f6:3 4:e6:1 5:d6:3 8:a5:4 12:d6:4',
          '0:c6:2 2:e6:2 4:a6:4 8:g6:2 10:e6:2 12:c6:4',
          '0:d6:2 3:a6:2 6:g6:2 8:f6:4 12:d6:4',
          '0:g6:3 4:f6:1 5:e6:3 8:d6:2 10:b5:2 12:d6:4',
          '0:c6:2 2:e6:2 4:g6:4 8:b6:4 12:g6:4',
          '0:a6:6 8:e6:2 10:c6:2 12:a5:4',
        ],
      },
      {
        chords: ['Fmaj7', 'Em7', 'Dm7', 'G', 'Fmaj7', 'Em7', 'Am7', 'A7'],
        drums: { k: 'x...x...x...x...', t: '..x...x...x...x.', h: 'o.o.o.o.o.o.o.o.', sh: '.o.o.o.o.o.o.o.o' },
        melody: [
          '0:c6:4 4:a5:2 6:c6:2 8:f6:4 12:e6:4',
          '0:g6:2 2:e6:2 4:b5:4 8:e6:4 12:g6:4',
          '0:f6:2 2:d6:2 4:a5:4 8:d6:2 10:f6:2 12:a6:4',
          '0:g6:3 4:f6:1 5:d6:3 8:b5:4 12:d6:4',
          '0:a6:2 2:g6:2 4:f6:4 8:c6:4 12:e6:4',
          '0:b5:2 2:e6:2 4:g6:2 6:b6:2 8:g6:4 12:e6:4',
          '0:c6:2 2:e6:2 4:a6:4 8:g6:2 10:e6:2 12:c6:4',
          '0:c#6:2 2:e6:2 4:g6:4 8:a6:4 12:e6:2 14:c#6:2',
        ],
      },
    ],
  },

  // Salle d'imagerie et chambre noire : mystérieux et feutré. Ré dorien, notes de verre,
  // déclics d'obturateur en percussion, basse douce. 32 mesures (A, B, pont, B).
  w2: {
    bpm: 96, loop: true, swing: 0.05,
    lead: 'glass', leadVel: 0.85, bassVoice: 'bass', compVoice: 'felt', compVel: 0.5, pad: 'pad',
    bass: '0:r:6 8:5:3 12:r:3',
    comp: '3:1 7:2 11:1 15:3',
    drums: { k: 'o.......o.......', d: '....x.......x...', c: '..o...o...o...o.', sh: '.o.o.o.o.o.o.o.o' },
    order: [0, 1, 2, 1],
    sections: [
      {
        chords: ['Dm7', 'Bbmaj7', 'Fmaj7', 'Am7', 'Dm7', 'G', 'Cmaj7', 'Am7'],
        drums: { k: 'o.......o.......', d: '....x.......x...', c: '..o...o.........' },
        melody: [
          '2:a5:3 6:d6:2 8:f6:4 14:e6:2',
          '0:d6:4 6:c6:2 8:bb5:3 12:d6:4',
          '2:c6:3 6:f6:2 8:a5:4 14:g5:2',
          '0:a5:2 3:c6:2 6:e6:4 12:d6:2 14:c6:2',
          '2:f6:3 6:e6:2 8:d6:4 12:a5:4',
          '0:b5:2 3:d6:3 8:g6:4 12:f6:2 14:e6:2',
          '0:e6:4 6:d6:2 8:b5:3 12:g5:4',
          '2:a5:2 4:c6:2 6:e6:4 12:d6:4',
        ],
      },
      {
        chords: ['Fmaj7', 'Em7', 'Dm7', 'G', 'Bbmaj7', 'Am7', 'Gsus', 'A7'],
        melody: [
          '0:a5:2 2:c6:2 4:f6:4 10:e6:2 12:c6:4',
          '2:g5:2 4:b5:2 6:e6:4 12:g6:4',
          '0:f6:3 4:d6:2 6:a5:2 8:d6:6',
          '2:b5:2 4:d6:2 6:g6:4 12:f6:2 14:d6:2',
          '0:d6:4 4:f6:2 6:a6:4 12:g6:2 14:f6:2',
          '0:e6:3 4:c6:2 6:a5:2 8:c6:4 14:e6:2',
          '0:d6:2 2:g6:2 4:c6:4 10:d6:2 12:g5:4',
          '0:c#6:2 2:e6:2 4:a6:4 8:g6:2 10:e6:2 12:c#6:4',
        ],
      },
      {
        chords: ['Gmaj7', 'Em7', 'Cmaj7', 'Am7', 'Bbmaj7', 'Gm7', 'Gsus', 'A7'],
        drums: { k: 'o.......o.......', c: 'x.......o.......', sh: '.o.o.o.o.o.o.o.o' },
        comp: '1:2 5:1 9:2 13:1',
        melody: [
          '0:b5:6 8:d6:2 10:f#6:2 12:g6:4',
          '0:e6:4 6:g6:2 8:b6:4 14:a6:2',
          '0:g6:3 4:e6:2 8:b5:4 12:c6:4',
          '2:e6:2 4:c6:2 6:a5:6 14:b5:2',
          '0:d6:4 6:f6:2 8:a6:6',
          '0:g6:3 4:bb5:2 6:d6:2 8:f6:4 12:d6:4',
          '2:d6:2 4:g6:4 10:c6:2 12:d6:4',
          '0:e6:2 3:c#6:2 6:a5:4 12:g5:2 14:e5:2',
        ],
      },
    ],
  },

  // Boss : plus tendu et rapide, sans agressivité. Mi mineur, 16 mesures.
  boss: {
    bpm: 150, loop: true, swing: 0,
    lead: 'buzz', leadVel: 1, bassVoice: 'bass', compVoice: 'pluck', compVel: 0.6,
    bass: '0:r:2 2:r:2 4:r:2 6:r:2 8:r:2 10:r:2 12:5:2 14:r:2',
    comp: '2:0 6:1 10:0 14:2',
    drums: { k: 'x...x...x...x...', s: '....o.......o...', h: 'x.o.x.o.x.o.x.o.' },
    sections: [
      {
        chords: ['Em', 'Em', 'C', 'B7', 'Em', 'Am', 'C', 'B7'],
        melody: [
          '0:e5:2 2:g5:2 4:b5:2 6:g5:2 8:e5:2 10:g5:2 12:b5:4',
          '0:e6:2 2:d6:2 4:b5:2 6:g5:2 8:a5:4 12:g5:4',
          '0:c6:2 2:b5:2 4:g5:2 6:e5:2 8:g5:4 12:c6:4',
          '0:d#6:2 2:f#6:2 4:b5:4 8:a5:2 10:f#5:2 12:d#5:4',
          '0:e5:2 2:g5:2 4:b5:2 6:e6:2 8:d6:2 10:b5:2 12:g5:4',
          '0:a5:2 2:c6:2 4:e6:4 8:c6:2 10:a5:2 12:e5:4',
          '0:g5:2 2:c6:2 4:e6:2 6:g6:2 8:e6:4 12:c6:4',
          '0:d#6:2 2:c6:2 4:b5:2 6:a5:2 8:f#5:2 10:a5:2 12:b5:4',
        ],
      },
      {
        chords: ['Am', 'Em', 'C', 'D', 'Am', 'B7', 'Em', 'B7'],
        drums: { k: 'x..xx..xx..xx..x', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
        melody: [
          '0:e6:2 2:c6:2 4:a5:2 6:c6:2 8:e6:4 12:a6:4',
          '0:g6:2 2:e6:2 4:b5:2 6:e6:2 8:g6:4 12:f#6:2 14:e6:2',
          '0:e6:2 2:g6:2 4:e6:2 6:c6:2 8:g5:4 12:c6:4',
          '0:f#6:2 2:a6:2 4:f#6:2 6:d6:2 8:a5:4 12:d6:4',
          '0:c6:2 2:e6:2 4:a6:4 8:g6:2 10:e6:2 12:c6:4',
          '0:d#6:2 2:f#6:2 4:a6:4 8:f#6:2 10:d#6:2 12:b5:4',
          '0:e6:2 2:b5:2 4:g5:2 6:b5:2 8:e6:4 12:g6:4',
          '0:f#6:2 2:d#6:2 4:b5:2 6:a5:2 8:f#5:2 10:a5:2 12:b5:2 14:d#6:2',
        ],
      },
    ],
  },

  // Jingle de victoire, environ 4 s plus la résonance, non bouclé.
  victory: {
    bpm: 120, loop: false, swing: 0, fadeIn: 0.05,
    lead: 'bell', leadVel: 1, bassVoice: 'bass', compVoice: 'bell', compVel: 0.5,
    bass: '0:r:6 8:5:4',
    comp: '0:0:2 4:1:2 8:0:8 8:1:8 8:2:8',
    drums: { sh: 'o.o.o.o.o.o.x...' },
    sections: [
      {
        chords: ['F', 'C'],
        melody: [
          '0:a5:2 2:c6:2 4:f6:4 8:e6:2 10:d6:2 12:c6:4',
          '0:d6:2 2:e6:2 4:g6:2 6:e6:2 8:c6:8 8:g6:8',
        ],
      },
    ],
  },
}

// ---------------------------------------------------------------- séquenceur

const NOTE_PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
const CHORD_TONES = {
  '': [0, 4, 7], m: [0, 3, 7], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11],
  7: [0, 4, 7, 10], sus: [0, 5, 7], dim: [0, 3, 6],
}

function noteMidi(name) {
  const m = /^([a-g])(#|b)?(\d)$/.exec(name)
  if (!m) return null
  return 12 * (+m[3] + 1) + NOTE_PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0)
}

function parseChord(txt) {
  const m = /^([A-G])(#|b)?(.*)$/.exec(txt)
  const pc = (NOTE_PC[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12
  return { pc, tones: CHORD_TONES[m[3]] || CHORD_TONES[''] }
}

function parseEvents(str) {
  if (!str) return []
  return str.trim().split(/\s+/).map((tok) => {
    const p = tok.split(':')
    return { step: +p[0], x: p[1], len: p[2] ? +p[2] : null }
  })
}

function prepare(tr) {
  if (tr.bars) return
  const order = tr.order || tr.sections.map((_, i) => i)
  tr.bars = []
  for (const si of order) {
    const sec = tr.sections[si]
    sec.chords.forEach((c, i) => {
      const b = {
        chord: parseChord(c),
        drums: sec.drums || tr.drums,
        steps: Array.from({ length: 16 }, () => ({ mel: [], bass: [], comp: [] })),
      }
      for (const e of parseEvents(sec.melody[i])) b.steps[e.step].mel.push(e)
      for (const e of parseEvents(sec.bass || tr.bass)) b.steps[e.step].bass.push(e)
      for (const e of parseEvents(sec.comp || tr.comp)) b.steps[e.step].comp.push(e)
      tr.bars.push(b)
    })
  }
}

function scheduleStep(s) {
  const tr = s.tr
  const bar = tr.bars[s.bar]
  const st = s.step
  const sd = s.stepDur
  const t = s.nextT + (tr.swing && st % 2 ? tr.swing * sd : 0)
  const out = s.out
  const cell = bar.steps[st]
  const j = () => rand(-0.003, 0.003)

  if (st === 0 && tr.hum) hum(mtof(bar.chord.pc + 48), t, 16 * sd, out)
  if (st === 0 && tr.pad) {
    const ch = bar.chord
    ch.tones.slice(0, 3).forEach((iv) => VOICES[tr.pad](mtof(ch.pc + 60 + iv), t, 16 * sd * 0.98, 0.7, out))
  }

  for (const e of cell.mel) {
    const m = noteMidi(e.x)
    if (m != null) VOICES[tr.lead](mtof(m), t + j(), (e.len || 2) * sd * 0.95, tr.leadVel * rand(0.9, 1.05), out)
  }
  for (const e of cell.bass) {
    const ch = bar.chord
    let iv = 0
    if (e.x === '5') iv = 7
    else if (e.x === 'o') iv = 12
    else if (e.x === '3') iv = ch.tones[1]
    else if (e.x === '7') iv = ch.tones[3] != null ? ch.tones[3] : 10
    VOICES[tr.bassVoice](mtof(ch.pc + 36 + iv), t, (e.len || 2) * sd, 0.9, out)
  }
  for (const e of cell.comp) {
    const ch = bar.chord
    const idx = +e.x
    const iv = ch.tones[idx % ch.tones.length] + 12 * Math.floor(idx / ch.tones.length)
    VOICES[tr.compVoice](mtof(ch.pc + 60 + iv), t + j(), (e.len || 2) * sd, tr.compVel * rand(0.85, 1.05), out)
  }
  const dr = bar.drums
  for (const k in dr) {
    const c = dr[k][st]
    if (c === 'x' || c === 'o') DRUMS[k](t, (c === 'x' ? 1 : 0.5) * rand(0.88, 1.05), out)
  }

  s.nextT += sd
  s.step++
  if (s.step >= 16) {
    s.step = 0
    s.bar++
    if (s.bar >= tr.bars.length) {
      if (tr.loop) s.bar = 0
      else {
        s.finished = true
        s.endT = s.nextT + 1.6
      }
    }
  }
}

function tick() {
  if (!ctx || hiddenPaused) return
  const s = current
  if (!s) return stopTimer()
  const now = ctx.currentTime
  try {
    while (!s.finished && s.nextT < now + LOOKAHEAD) scheduleStep(s)
  } catch (e) {
    s.finished = true
    s.endT = now
  }
  if (s.finished && now > s.endT) {
    releaseSession(s)
    current = null
    stopTimer()
  }
}

function startTimer() {
  if (!timer) timer = setInterval(tick, TICK_MS)
}
function stopTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function fadeOut(s, ms) {
  if (!s || s.gone) return
  s.gone = true
  const t = ctx.currentTime
  const g = s.out.gain
  g.cancelScheduledValues(t)
  g.setValueAtTime(g.value, t)
  g.linearRampToValueAtTime(0, t + Math.max(0.02, ms / 1000))
  setTimeout(() => releaseSession(s), ms + 2500)
}

function releaseSession(s) {
  if (s.released) return
  s.released = true
  s.finished = true
  setTimeout(() => {
    try { s.out.disconnect() } catch (e) { /* ok */ }
  }, 300)
}

function beginTrack(id, fadeMs) {
  const tr = TRACKS[id]
  prepare(tr)
  const old = current
  if (old) {
    old.finished = true
    fadeOut(old, fadeMs)
  }
  const out = ctx.createGain()
  const now = ctx.currentTime
  const fin = (old ? fadeMs : Math.min(fadeMs, 250)) / 1000
  out.gain.setValueAtTime(0, now)
  out.gain.linearRampToValueAtTime(1, now + (tr.fadeIn || fin))
  out.connect(musicFilter)
  current = {
    id, tr, out, bar: 0, step: 0, stepDur: 60 / tr.bpm / 4,
    nextT: now + 0.08, finished: false, endT: 0, gone: false, released: false,
  }
  startTimer()
}

// ---------------------------------------------------------------- bruitages

let lastCoin = -1
const lastPlay = {}

const SFX = {
  jump(t, o) {
    tone({ f0: 330, f1: 640, t, dur: 0.15, peak: 0.2, a: 0.006, filter: { f0: 2600 }, dest: o })
    tone({ f0: 660, f1: 1280, type: 'triangle', t, dur: 0.1, peak: 0.04, dest: o })
  },
  glide(t, o) { // souffle d'hélice
    noise({ t, dur: 0.5, peak: 0.16, a: 0.1, filter: { type: 'bandpass', f0: 650, f1: 950, q: 1.6 }, am: { rate: 22, depth: 0.5 }, dest: o })
    tone({ f0: 180, t, dur: 0.45, peak: 0.04, a: 0.1, am: { rate: 22, depth: 0.5 }, dest: o })
  },
  land(t, o) {
    tone({ f0: 150, f1: 70, t, dur: 0.13, peak: 0.24, a: 0.004, dest: o })
    noise({ t, dur: 0.06, peak: 0.08, filter: { f0: 700 }, dest: o })
  },
  throw(t, o) {
    noise({ t, dur: 0.17, peak: 0.15, a: 0.025, filter: { type: 'bandpass', f0: 2500, f1: 700, q: 1.2 }, dest: o })
    tone({ f0: 1100, f1: 800, t, dur: 0.08, peak: 0.05, dest: o })
  },
  hit(t, o) {
    bell(1800, t, 0.1, 0.16, o)
    tone({ f0: 2650, t, dur: 0.1, peak: 0.04, dest: o })
    tone({ f0: 210, f1: 120, t, dur: 0.1, peak: 0.18, dest: o })
  },
  stomp(t, o) {
    tone({ f0: 260, f1: 90, t, dur: 0.15, peak: 0.3, a: 0.003, dest: o })
    noise({ t, dur: 0.05, peak: 0.1, filter: { type: 'bandpass', f0: 1200, q: 0.8 }, dest: o })
  },
  coin(t, o) { // cristallin, hauteur légèrement différente à chaque appel
    let k
    do k = Math.floor(Math.random() * 4); while (k === lastCoin)
    lastCoin = k
    const f = 1175 * Math.pow(2, ([0, 2, 4, 7][k] + rand(-0.12, 0.12)) / 12)
    tone({ f0: f, t, dur: 0.15, peak: 0.16, a: 0.002, dest: o })
    tone({ f0: f * 2.76, t, dur: 0.06, peak: 0.035, a: 0.001, dest: o })
    tone({ f0: f * 1.5, t: t + 0.055, dur: 0.22, peak: 0.15, a: 0.002, dest: o })
    tone({ f0: f * 1.5 * 2.76, t: t + 0.055, dur: 0.07, peak: 0.03, a: 0.001, dest: o })
  },
  sample(t, o) { // échantillon rare : arpège de cloches et scintillement
    const f = 988
    ;[1, 1.25, 1.5, 2].forEach((r, i) => bell(f * r, t + i * 0.075, 0.13, 0.55 + i * 0.1, o))
    noise({ t: t + 0.1, dur: 0.5, peak: 0.025, a: 0.1, filter: { type: 'bandpass', f0: 6500, q: 1.5 }, dest: o })
  },
  addon(t, o) { // icône d'add-on : petite fanfare scintillante
    ;[523, 784, 1047, 1319].forEach((f, i) => bell(f, t + i * 0.1, 0.14, 0.7, o))
    ;[1047, 1319, 1568].forEach((f) => bell(f, t + 0.5, 0.1, 1.2, o))
    ;[262, 330, 392].forEach((f) => tone({ f0: f, type: 'triangle', t: t + 0.4, dur: 1.2, peak: 0.07, a: 0.2, hold: true, rel: 0.5, filter: { f0: 900 }, dest: o }))
  },
  zoomIn(t, o) {
    tone({ f0: 200, f1: 900, t, dur: 0.42, peak: 0.17, a: 0.04, filter: { f0: 600, f1: 3500 }, vib: { rate: 6, cents: 14 }, dest: o })
    tone({ f0: 400, f1: 1800, type: 'triangle', t, dur: 0.4, peak: 0.04, a: 0.04, dest: o })
    noise({ t, dur: 0.35, peak: 0.05, a: 0.05, filter: { type: 'bandpass', f0: 1500, f1: 4000, q: 1.2 }, dest: o })
    tone({ f0: 1400, t: t + 0.39, dur: 0.05, peak: 0.1, a: 0.001, dest: o })
  },
  zoomOut(t, o) {
    tone({ f0: 900, f1: 200, t, dur: 0.38, peak: 0.16, a: 0.03, filter: { f0: 3500, f1: 500 }, vib: { rate: 6, cents: 14 }, dest: o })
    tone({ f0: 1800, f1: 400, type: 'triangle', t, dur: 0.36, peak: 0.04, a: 0.03, dest: o })
    noise({ t, dur: 0.3, peak: 0.045, a: 0.03, filter: { type: 'bandpass', f0: 4000, f1: 1500, q: 1.2 }, dest: o })
    tone({ f0: 620, t: t + 0.34, dur: 0.05, peak: 0.1, a: 0.001, dest: o })
  },
  hurt(t, o) { // doux, jamais strident
    tone({ f0: 420, f1: 205, type: 'triangle', t, dur: 0.3, peak: 0.22, a: 0.01, filter: { f0: 1100 }, dest: o })
    tone({ f0: 110, f1: 70, t, dur: 0.16, peak: 0.16, dest: o })
  },
  heal(t, o) {
    bell(659, t, 0.12, 0.5, o)
    bell(880, t + 0.09, 0.12, 0.6, o)
  },
  checkpoint(t, o) {
    bell(784, t, 0.13, 0.5, o)
    bell(1175, t + 0.11, 0.13, 0.8, o)
  },
  break(t, o) {
    noise({ t, dur: 0.18, peak: 0.18, a: 0.002, filter: { type: 'bandpass', f0: 2500, q: 0.8 }, dest: o })
    ;[2200, 3100, 2700].forEach((f, i) => tone({ f0: f, t: t + i * 0.04, dur: 0.12, peak: 0.05, dest: o }))
    tone({ f0: 170, f1: 80, t, dur: 0.12, peak: 0.16, dest: o })
  },
  bossHit(t, o) {
    tone({ f0: 160, f1: 60, t, dur: 0.26, peak: 0.3, a: 0.003, dest: o })
    noise({ t, dur: 0.12, peak: 0.12, filter: { type: 'bandpass', f0: 900, q: 0.8 }, dest: o })
    bell(1400, t, 0.08, 0.25, o)
  },
  bossRoar(t, o) { // comique : « bwaaah » rond et un petit boing
    tone({ f0: 130, f1: 215, type: 'sawtooth', t, dur: 0.22, peak: 0.12, a: 0.05, filter: { f0: 450, f1: 1300, t: 0.3 }, vib: { rate: 7, cents: 40 }, dest: o })
    tone({ f0: 215, f1: 85, type: 'sawtooth', t: t + 0.2, dur: 0.6, peak: 0.12, a: 0.01, hold: true, rel: 0.3, filter: { f0: 1300, f1: 400, t: 0.6 }, vib: { rate: 7, cents: 40 }, dest: o })
    tone({ f0: 300, f1: 700, t: t + 0.85, dur: 0.18, peak: 0.1, a: 0.01, vib: { rate: 12, cents: 30 }, dest: o })
  },
  bossAttack(t, o) {
    noise({ t, dur: 0.45, peak: 0.18, a: 0.25, filter: { type: 'bandpass', f0: 400, f1: 1800, q: 1 }, dest: o })
    tone({ f0: 110, f1: 165, t, dur: 0.4, peak: 0.12, a: 0.2, dest: o })
  },
  levelClear(t, o) {
    ;[523, 659, 784, 1047].forEach((f, i) => bell(f, t + i * 0.1, 0.14, 0.5, o))
    ;[523, 659, 784, 1047].forEach((f) => bell(f, t + 0.45, 0.09, 1.1, o))
  },
  worldOpen(t, o) {
    noise({ t, dur: 0.04, peak: 0.12, filter: { type: 'bandpass', f0: 3000, q: 1 }, dest: o })
    tone({ f0: 180, f1: 90, t, dur: 0.18, peak: 0.2, dest: o })
    ;[523, 587, 659, 784, 880, 1047, 1175, 1319].forEach((f, i) => bell(f, t + 0.15 + i * 0.09, 0.1, 0.7, o))
    ;[262, 330, 392].forEach((f) => tone({ f0: f, type: 'triangle', t: t + 0.3, dur: 1.3, peak: 0.06, a: 0.4, hold: true, rel: 0.5, filter: { f0: 800 }, dest: o }))
  },
  uiMove(t, o) {
    tone({ f0: 1000, t, dur: 0.05, peak: 0.08, a: 0.001, dest: o })
  },
  uiSelect(t, o) {
    tone({ f0: 700, t, dur: 0.07, peak: 0.1, a: 0.001, dest: o })
    tone({ f0: 1050, t: t + 0.05, dur: 0.12, peak: 0.1, a: 0.001, dest: o })
  },
  uiBack(t, o) {
    tone({ f0: 700, t, dur: 0.07, peak: 0.09, a: 0.001, dest: o })
    tone({ f0: 480, t: t + 0.05, dur: 0.12, peak: 0.09, a: 0.001, dest: o })
  },
  beamWarn(t, o) { // montée de lumière, ~0,8 s, qui s'arrête net quand le rayon part
    tone({ f0: 380, f1: 1700, t, dur: 0.8, peak: 0.13, a: 0.7, hold: true, rel: 0.08, filter: { f0: 1200, f1: 4000, t: 0.8 }, dest: o })
    tone({ f0: 760, f1: 3400, type: 'triangle', t, dur: 0.8, peak: 0.035, a: 0.7, hold: true, rel: 0.08, dest: o })
    noise({ t, dur: 0.8, peak: 0.03, a: 0.7, filter: { type: 'bandpass', f0: 2500, f1: 7000, q: 1.4, t: 0.8 }, dest: o })
  },
  beamFire(t, o) { // colonne de lumière : attaque nette mais ronde, brillance qui s'éteint
    tone({ f0: 1320, f1: 880, t, dur: 0.42, peak: 0.13, a: 0.005, dest: o })
    tone({ f0: 660, f1: 440, type: 'triangle', t, dur: 0.4, peak: 0.06, a: 0.005, filter: { f0: 2200 }, dest: o })
    tone({ f0: 2640, t, dur: 0.16, peak: 0.03, a: 0.003, dest: o })
    noise({ t, dur: 0.38, peak: 0.1, a: 0.008, filter: { type: 'bandpass', f0: 3000, f1: 1100, q: 0.9 }, dest: o })
    tone({ f0: 130, f1: 70, t, dur: 0.14, peak: 0.1, a: 0.004, dest: o })
  },
  focus(t, o) { // deux voix désaccordées qui convergent (netteté), puis clic de bague
    tone({ f0: 500, f1: 1200, t, dur: 0.36, peak: 0.1, a: 0.03, filter: { f0: 3000 }, dest: o })
    tone({ f0: 570, f1: 1200, t, dur: 0.36, peak: 0.09, a: 0.03, filter: { f0: 3000 }, dest: o })
    tone({ f0: 1000, f1: 2400, type: 'triangle', t, dur: 0.34, peak: 0.025, a: 0.03, dest: o })
    const c = t + 0.37
    noise({ t: c, dur: 0.025, peak: 0.12, a: 0.001, filter: { type: 'bandpass', f0: 3500, q: 1.2 }, dest: o })
    tone({ f0: 1800, t: c, dur: 0.035, peak: 0.09, a: 0.001, dest: o })
    tone({ f0: 900, t: c + 0.03, dur: 0.05, peak: 0.07, a: 0.001, dest: o })
    bell(2400, c + 0.01, 0.05, 0.25, o)
  },
  darkIn(t, o) { // souffle grave et court, comme une porte épaisse qui se referme
    noise({ t, dur: 0.5, peak: 0.2, a: 0.11, filter: { f0: 520, f1: 140, t: 0.5, q: 0.6 }, dest: o })
    tone({ f0: 95, f1: 55, t, dur: 0.5, peak: 0.13, a: 0.08, dest: o })
    tone({ f0: 190, f1: 120, type: 'triangle', t, dur: 0.35, peak: 0.03, a: 0.08, filter: { f0: 500 }, dest: o })
  },
  pause(t, o) {
    bell(659, t, 0.1, 0.35, o)
    bell(494, t + 0.1, 0.1, 0.5, o)
  },
}

// ---------------------------------------------------------------- API publique

export function unlock() {
  try {
    if (!init()) return false
    if (ctx.state !== 'running' && !hiddenPaused) {
      const p = ctx.resume()
      if (p && p.catch) p.catch(() => {})
    }
    unlocked = true
    if (pendingTrack) {
      const id = pendingTrack
      pendingTrack = null
      playMusic(id)
    }
    return true
  } catch (e) {
    return false
  }
}

export function isUnlocked() {
  return unlocked && !!ctx
}

export function playSfx(name) {
  try {
    if (!ready() || muted) return
    const fn = SFX[name]
    if (!fn) return
    const now = ctx.currentTime
    const min = name === 'coin' || name.startsWith('ui') ? 0.035 : 0.025
    if (lastPlay[name] != null && now - lastPlay[name] < min) return
    lastPlay[name] = now
    fn(now + 0.005, sfxBus)
  } catch (e) { /* silence */ }
}

export function playMusic(trackId) {
  try {
    if (!TRACKS[trackId]) return
    if (!ready()) {
      pendingTrack = trackId // démarrera au prochain unlock()
      return
    }
    if (current && current.id === trackId && !current.finished) return
    pendingTrack = null
    beginTrack(trackId, 600)
  } catch (e) { /* silence */ }
}

export function stopMusic(fadeMs = 600) {
  try {
    pendingTrack = null
    if (!ctx || !current) return
    const s = current
    current = null
    s.finished = true
    fadeOut(s, Math.max(20, +fadeMs || 0))
    stopTimer()
  } catch (e) { /* silence */ }
}

export function setMicroMode(on) {
  microOn = !!on
  try { applyMicro(false) } catch (e) { /* silence */ }
}

export function setMuted(bool) {
  muted = !!bool
  try {
    if (ctx) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.03)
  } catch (e) { /* silence */ }
}

export function isMuted() {
  return muted
}

export function setVolumes({ music, sfx } = {}) {
  const m = clamp01(music)
  const s = clamp01(sfx)
  if (m != null) volMusic = m
  if (s != null) volSfx = s
  try {
    if (ctx) {
      musicBus.gain.setTargetAtTime(volMusic * MUSIC_HEADROOM, ctx.currentTime, 0.03)
      sfxBus.gain.setTargetAtTime(volSfx * SFX_HEADROOM, ctx.currentTime, 0.03)
    }
  } catch (e) { /* silence */ }
}

// Pause quand l'onglet est caché, reprise ensuite.
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('visibilitychange', () => {
    try {
      if (!ctx || !unlocked) return
      if (document.hidden) {
        if (ctx.state === 'running') {
          hiddenPaused = true
          const p = ctx.suspend()
          if (p && p.catch) p.catch(() => {})
        }
      } else if (hiddenPaused) {
        hiddenPaused = false
        const p = ctx.resume()
        if (p && p.catch) p.catch(() => {})
      }
    } catch (e) { /* silence */ }
  })
}

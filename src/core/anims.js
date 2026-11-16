// Animations par frames nommées. Les textures des mondes sont créées à la demande (et peuvent remplacer
// un rectangle de secours) : une animation qui pointe sur une ancienne texture est recréée.
import { ENEMY_KEYS } from '../entities/enemies.js';

function defs() {
  const list = [];
  for (const t of ['lumi', 'lumi-gold']) {
    list.push([`${t}-idle`, t, ['idle-0', 'idle-1'], 2]);
    list.push([`${t}-run`, t, ['run-0', 'run-1', 'run-2', 'run-3'], 11]);
    list.push([`${t}-glide`, t, ['glide-0', 'glide-1', 'glide-2'], 16]);
  }
  list.push(['coin-spin', 'coin', ['coin-0', 'coin-1', 'coin-2', 'coin-3', 'coin-4', 'coin-5'], 10]);
  list.push(['sample-glow', 'sample', ['sample-0', 'sample-1'], 3]);
  list.push(['zone-glow', 'zone', ['zone-0', 'zone-1'], 3]);
  for (const k of ENEMY_KEYS.walker) list.push([`${k}-walk`, k, ['walk-0', 'walk-1'], 5]);
  for (const k of ENEMY_KEYS.floater) list.push([`${k}-float`, k, ['float-0', 'float-1'], 3]);
  list.push(['conveyor-run', 'conveyor', ['run-0', 'run-1', 'run-2'], 10]);
  list.push(['vent-blow', 'vent', ['vent-0', 'vent-1'], 6]);
  list.push(['water-surface', 'water', ['surface-0', 'surface-1'], 3]);
  return list;
}

export function refreshAnims(scene) {
  const a = scene.anims;
  for (const [key, tex, frames, frameRate] of defs()) {
    if (!scene.textures.exists(tex)) continue;
    const texture = scene.textures.get(tex);
    if (!frames.every((f) => texture.has(f))) continue;
    const existing = a.get(key);
    if (existing) {
      if (existing.frames[0]?.frame?.texture === texture) continue;
      a.remove(key);
    }
    a.create({ key, frames: frames.map((frame) => ({ key: tex, frame })), frameRate, repeat: -1 });
  }
}

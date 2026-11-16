// Ennemis du monde 1 (docs/decisions.md, D2 et D3).
// Marcheur : Amorce (couche normale) / Bactérie (couche micro).
// Flotteur : Bulle de tampon / Virus. Rouleur : Plasmide (étourdi par une lamelle).
import { DEPTH, TILE } from '../config.js';
import { sound } from '../core/sound.js';

// Les sprites ennemis sont dessinés tournés vers la gauche ; on retourne quand ils vont à droite.
const DRAWN_FACING = -1;

// Apparence des ennemis selon le thème (docs/decisions.md, D11). Même comportement partout.
const SKINS = {
  w1: { walker: 'amorce', floater: 'bulle', roller: 'plasmide' },
  w2: { walker: 'poussiere', floater: 'reflet', roller: 'lentille' },
  w3: { walker: 'givron', floater: 'flocon', roller: 'tube-orphelin' },
  w4: { walker: 'bouchon', floater: 'codebarre', roller: 'rack' },
  w5: { walker: 'doublon', floater: 'notif', roller: 'horloge' },
  w6: { walker: 'puceron', floater: 'poisson', roller: 'escargot' },
  w7: { walker: 'tableur', floater: 'postit', roller: 'classeur' },
  micro: { walker: 'bacterie', floater: 'virus', roller: 'plasmide' },
};

/** Toutes les clés de texture d'ennemis, par type (pour les animations et les textures de secours). */
export const ENEMY_KEYS = {
  walker: [...new Set(Object.values(SKINS).map((s) => s.walker))],
  floater: [...new Set(Object.values(SKINS).map((s) => s.floater))],
  roller: [...new Set(Object.values(SKINS).map((s) => s.roller))],
};

function skin(theme, layer, kind) {
  const set = layer === 'micro' ? SKINS.micro : SKINS[theme] || SKINS.w1;
  return set[kind];
}

class Enemy {
  constructor(scene, sprite, layer, kind) {
    this.scene = scene;
    this.sprite = sprite;
    this.layer = layer;
    this.kind = kind;
    this.alive = true;
    this.stunned = false;
    sprite.enemy = this;
    sprite.setDepth(DEPTH.enemies);
  }

  get x() {
    return this.sprite.x;
  }

  setActive(on) {
    if (!this.alive) return;
    this.sprite.body.enable = on;
  }

  hitByLamelle() {
    this.defeat();
  }

  defeat() {
    if (!this.alive) return;
    this.alive = false;
    const s = this.sprite;
    s.body.enable = false;
    s.anims?.stop();
    this.scene.confetti(s.x, s.y - (s.originY === 1 ? 28 : 0));
    sound.sfx('hit');
    this.scene.tweens.add({ targets: s, scaleX: 1.3, scaleY: 0.2, alpha: 0, duration: 220, onComplete: () => s.destroy() });
  }
}

export class Walker extends Enemy {
  constructor(scene, x, y, layer, cfg, theme) {
    const key = skin(theme, layer, 'walker');
    const s = scene.physics.add.sprite(x, y, key, 'walk-0').setOrigin(0.5, 1);
    s.body.setSize(52, 40).setOffset(10, 16);
    super(scene, s, layer, 'walker');
    this.key = key;
    this.speed = cfg.speed;
    this.dir = -1;
    s.play(`${key}-walk`);
  }

  update() {
    if (!this.alive) return;
    const b = this.sprite.body;
    if (!b.enable) return;
    if (b.blocked.left) this.dir = 1;
    else if (b.blocked.right) this.dir = -1;
    else if (b.blocked.down && !this.scene.isGroundAt(this.layer, this.sprite.x + this.dir * 30, this.sprite.y + 8)) this.dir *= -1;
    b.setVelocityX(this.dir * this.speed);
    this.sprite.setFlipX(this.dir !== DRAWN_FACING);
  }
}

export class Floater extends Enemy {
  constructor(scene, x, y, layer, cfg, theme) {
    const key = skin(theme, layer, 'floater');
    const s = scene.physics.add.sprite(x, y, key, 'float-0');
    s.body.setAllowGravity(false);
    s.body.setCircle(24, 8, 8);
    super(scene, s, layer, 'floater');
    this.key = key;
    this.baseY = y;
    this.amp = cfg.amplitudeTiles * TILE;
    this.period = cfg.periodSec * 1000;
    this.phase = (x / TILE) * 0.7;
    s.play(`${key}-float`);
  }

  update(now) {
    if (!this.alive) return;
    this.sprite.y = this.baseY + Math.sin(this.phase + (now / this.period) * Math.PI * 2) * this.amp;
  }

  defeat() {
    if (this.alive) this.sprite.setFrame('pop');
    super.defeat();
  }
}

export class Roller extends Enemy {
  constructor(scene, x, y, layer, cfg, theme) {
    const key = skin(theme, layer, 'roller');
    const s = scene.physics.add.sprite(x, y, key, 'roll');
    s.body.setCircle(30, 6, 6);
    super(scene, s, layer, 'roller');
    this.key = key;
    this.speed = cfg.speed;
    this.stunMs = cfg.stunMs;
    this.dir = -1;
    this.stunnedUntil = 0;
  }

  update(now, delta) {
    if (!this.alive) return;
    const s = this.sprite;
    const b = s.body;
    if (!b.enable) return;
    if (this.stunned) {
      if (now >= this.stunnedUntil) {
        this.stunned = false;
        b.setImmovable(false);
        s.setFrame('roll');
        s.clearTint();
      } else {
        b.setVelocityX(0);
        return;
      }
    }
    if (b.blocked.left) this.dir = 1;
    else if (b.blocked.right) this.dir = -1;
    else if (b.blocked.down && !this.scene.isGroundAt(this.layer, s.x + this.dir * 34, s.y + 40)) this.dir *= -1;
    b.setVelocityX(this.dir * this.speed);
    s.rotation += ((this.dir * this.speed) / 30) * (delta / 1000);
  }

  hitByLamelle(now) {
    if (!this.alive) return;
    this.stunned = true;
    this.stunnedUntil = now + this.stunMs;
    const b = this.sprite.body;
    b.setVelocityX(0);
    b.setImmovable(true);
    this.sprite.setFrame('stun');
    this.sprite.setRotation(0);
    sound.sfx('hit');
  }
}

/** Les Reflets brillent : ils restent visibles dans les chambres noires. */
export function glowsInDark(enemy) {
  return ['reflet', 'flocon', 'notif', 'poisson'].includes(enemy.key);
}

export function createEnemy(scene, char, x, y, layer, balance, theme = 'w1') {
  const e = balance.enemies;
  if (char === 'a') return new Walker(scene, x, y, layer, e.amorce, theme);
  if (char === 'b') return new Floater(scene, x, y, layer, e.bulle, theme);
  if (char === 'p') return new Roller(scene, x, y, layer, e.plasmide, theme);
  return null;
}

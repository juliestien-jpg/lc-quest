// Moteur de boss générique (docs/decisions.md, D12), réglé par data/balance.json → boss.<type>.
// Cycle : pause → annonce → attaque (selon la phase) → vulnérable → pause…
// Boss au sol (move "ground") : vulnérable en haut (frame open) ; boss volant (move "air") : descend, vulnérable en bas.
// Attaques : volley (salve en cloche), wave (vague au sol à sauter), beams (colonnes de lumière annoncées),
// rain (projectiles qui tombent du plafond, annoncés), spawn (ennemis), dash (charge d'un mur à l'autre).
import { DEPTH, TILE } from '../config.js';
import { sound } from '../core/sound.js';

const FRAME_H = 288;
const MOVE_MS = 500;

export class Boss {
  constructor(scene, x, y, cfg, type) {
    this.scene = scene;
    this.cfg = cfg;
    this.type = type;
    this.hp = cfg.hp;
    this.maxHp = cfg.hp;
    this.phases = [...cfg.phases].sort((a, b) => b.fromHp - a.fromHp);
    this.flying = cfg.move === 'air';
    const s = scene.physics.add.sprite(x, y, type, 'idle').setOrigin(0.5, this.flying ? 0.5 : 1).setDepth(DEPTH.enemies);
    s.body.setAllowGravity(false);
    s.body.setImmovable(true);
    s.body.pushable = false;
    if (this.flying) {
      s.body.setSize(220, 230).setOffset(50, 40);
      s.body.checkCollision.down = false;
      s.body.checkCollision.left = false;
      s.body.checkCollision.right = false;
    } else {
      s.body.setSize(250, 230).setOffset(35, 58);
    }
    this.sprite = s;
    this.homeY = y;
    this.floorY = this.flying ? scene.H - TILE : y;
    this.centerX = scene.W / 2;
    this.range = Math.max(0, scene.W / 2 - 300);
    this.patrolT = Math.asin(Phaser.Math.Clamp((x - this.centerX) / (this.range || 1), -1, 1));
    this.baseX = x;
    this.moving = this.flying;
    this.vulnerable = false;
    this.dashing = false;
    this.state = 'intro';
    this.stateUntil = 1800;
    this.attack = 0;
    this.defeated = false;
    this.started = false;
    this.hintShown = false;
    this.beams = [];
    this.waves = [];
  }

  get phase() {
    let current = this.phases[0];
    for (const p of this.phases) if (this.hp <= p.fromHp) current = p;
    return current;
  }

  get top() {
    const s = this.sprite;
    return this.flying ? s.y - FRAME_H / 2 : s.y - FRAME_H;
  }

  setState(state, now, duration) {
    this.state = state;
    this.stateUntil = now + duration;
  }

  update(now, delta) {
    const s = this.sprite;
    if (!this.started) {
      this.started = true;
      sound.sfx('bossRoar');
      this.scene.cameras.main.shake(400, 0.005);
      this.scene.events.emit('boss-intro');
    }
    if (this.moving && !this.defeated) {
      this.patrolT += (delta / 1000) * (this.cfg.patrolSpeed || 0.6);
      s.x = this.centerX + Math.sin(this.patrolT) * this.range;
      s.y = this.homeY + Math.sin(this.patrolT * 2.3) * 10;
    }
    if (this.state === 'telegraph' && !this.dashing) s.x = (this.moving ? s.x : this.baseX) + Math.sin(now / 25) * 3;
    if (this.vulnerable) {
      if (Math.floor(now / 200) % 2 === 0) s.setTint(0xfff3b0);
      else s.clearTint();
    }
    this.updateBeams(now);
    this.updateWaves(now, delta);
    if (now < this.stateUntil) return;
    if (!this.vulnerable) s.clearTint();

    switch (this.state) {
      case 'intro':
      case 'close':
      case 'rise':
        s.setFrame('idle');
        if (this.flying) this.moving = true;
        this.setState('pause', now, this.phase.pauseMs);
        break;
      case 'pause':
        s.setFrame('charge');
        this.baseX = s.x;
        this.setState('telegraph', now, this.cfg.telegraphMs);
        break;
      case 'telegraph': {
        const list = this.phase.attacks;
        const name = list[this.attack % list.length];
        this.attack += 1;
        this.setState('attack', now, this.runAttack(name, now));
        break;
      }
      case 'attack':
        this.openUp(now);
        break;
      case 'open':
      case 'hurt':
        this.closeUp(now);
        break;
      case 'ko':
        this.state = 'dead';
        this.scene.onBossDefeated();
        break;
      default:
    }
  }

  // ---------------------------------------------------------------- attaques

  runAttack(name, now) {
    const fn = {
      volley: () => this.volley(),
      wave: () => this.wave(),
      beams: () => this.fireBeams(now),
      rain: () => this.rain(now),
      spawn: () => this.spawn(),
      dash: () => this.dash(),
    }[name];
    if (!fn) return 600;
    sound.sfx('bossAttack');
    return fn();
  }

  projectileKey() {
    return this.scene.textures.exists(`${this.type}-proj`) ? `${this.type}-proj` : 'thermo-tube';
  }

  volley() {
    const s = this.sprite;
    const n = this.phase.count || 2;
    const lumi = this.scene.lumi;
    const g = this.scene.physics.world.gravity.y;
    for (let i = 0; i < n; i++) {
      this.scene.time.delayedCall(i * 200, () => {
        if (this.defeated) return;
        const x0 = s.x;
        const y0 = this.top + 40;
        const spread = (i - (n - 1) / 2) * 90;
        const tx = Phaser.Math.Clamp(lumi.x + spread, 80, this.scene.W - 80);
        const ty = lumi.y - 20;
        const T = Phaser.Math.Clamp(Math.abs(tx - x0) / (this.cfg.projectileSpeed || 520), 0.7, 1.5);
        this.scene.spawnTube(x0, y0, (tx - x0) / T, (ty - y0 - 0.5 * g * T * T) / T, this.projectileKey());
      });
    }
    return n * 200 + 700;
  }

  wave() {
    const s = this.sprite;
    const dir = this.scene.lumi.x < s.x ? -1 : 1;
    const key = this.scene.textures.exists(`${this.type}-wave`) ? `${this.type}-wave` : 'fx';
    const sprite = this.scene.add.sprite(s.x + dir * 120, this.floorY, key).setOrigin(0.5, 1).setDepth(DEPTH.fx - 2);
    if (dir < 0) sprite.setFlipX(true);
    this.waves.push({ sprite, dir });
    sound.sfx('wave');
    this.scene.cameras.main.shake(160, 0.003);
    return Math.round(((this.scene.W / (this.cfg.waveSpeed || 420)) * 1000) / 2) + 400;
  }

  updateWaves(now, delta) {
    const lumi = this.scene.lumi;
    const speed = this.cfg.waveSpeed || 420;
    this.waves = this.waves.filter((w) => {
      w.sprite.x += w.dir * speed * (delta / 1000);
      const lb = lumi.body;
      if (Math.abs(lumi.x - w.sprite.x) < 40 && lb.bottom > this.floorY - 44) this.scene.damageLumi(w.sprite.x);
      if (w.sprite.x < TILE || w.sprite.x > this.scene.W - TILE) {
        w.sprite.destroy();
        return false;
      }
      return true;
    });
  }

  addBeam(x, now, { warnMs, fireMs, damage = true, tint }) {
    const beam = this.scene.add.sprite(x, 0, 'beam', 'warn').setOrigin(0.5, 0).setScale(1, this.scene.H / 720).setDepth(DEPTH.fx - 2);
    if (tint) beam.setTint(tint);
    this.beams.push({ sprite: beam, x, fireAt: now + warnMs, endAt: now + warnMs + fireMs, fired: false, damage });
  }

  fireBeams(now) {
    const n = this.phase.count || 1;
    const offsets = [0, -3, 3, -6, 6].slice(0, n);
    sound.sfx('beamWarn');
    const warnMs = this.cfg.beamWarnMs || 850;
    const fireMs = this.cfg.beamFireMs || 600;
    for (const k of offsets) {
      const x = Phaser.Math.Clamp(this.scene.lumi.x + k * TILE, TILE * 1.5, this.scene.W - TILE * 1.5);
      this.addBeam(x, now, { warnMs, fireMs, tint: this.cfg.beamTint });
    }
    return warnMs + fireMs + 200;
  }

  rain(now) {
    const n = (this.phase.count || 2) + 1;
    const warnMs = this.cfg.beamWarnMs || 850;
    const lumiX = this.scene.lumi.x;
    for (let i = 0; i < n; i++) {
      const x = Phaser.Math.Clamp(lumiX + (i - (n - 1) / 2) * 2.5 * TILE + Phaser.Math.Between(-20, 20), TILE * 1.5, this.scene.W - TILE * 1.5);
      // Marque d'annonce seule (pas de colonne qui blesse), puis chute du projectile.
      this.addBeam(x, now, { warnMs, fireMs: 1, damage: false, tint: this.cfg.beamTint });
      this.scene.time.delayedCall(warnMs + i * 90, () => {
        if (!this.defeated) this.scene.spawnTube(x, -20, 0, 120, this.projectileKey());
      });
    }
    sound.sfx('beamWarn');
    return warnMs + n * 90 + 900;
  }

  updateBeams(now) {
    const lumi = this.scene.lumi;
    this.beams = this.beams.filter((b) => {
      if (!b.fired && now >= b.fireAt) {
        b.fired = true;
        if (b.damage) {
          b.sprite.setFrame('fire');
          sound.sfx('beamFire');
          this.scene.cameras.main.shake(120, 0.003);
        }
      }
      if (b.damage && b.fired && now < b.endAt && Math.abs(lumi.x - b.x) < 36) this.scene.damageLumi(b.x);
      if (now >= b.endAt) {
        b.sprite.destroy();
        return false;
      }
      return true;
    });
  }

  spawn() {
    const s = this.sprite;
    const alive = this.scene.L.normal.enemies.filter((e) => e.alive).length;
    const n = Math.max(0, Math.min(this.phase.count || 2, 3 - alive));
    const ch = this.cfg.spawnChar || 'a';
    for (let i = 0; i < n; i++) {
      this.scene.time.delayedCall(i * 260, () => {
        if (this.defeated) return;
        const x = Phaser.Math.Clamp(s.x + (i - (n - 1) / 2) * 90 + (this.flying ? 0 : (this.scene.lumi.x < s.x ? -170 : 170)), TILE * 2, this.scene.W - TILE * 2);
        this.scene.spawnEnemy(ch, x, this.flying ? s.y + FRAME_H / 2 + 10 : this.top + 40);
      });
    }
    return n * 260 + 600;
  }

  dash() {
    const s = this.sprite;
    const margin = 190;
    const target = s.x < this.scene.W / 2 ? this.scene.W - margin : margin;
    const ms = this.cfg.dashMs || 1100;
    this.dashing = true;
    sound.sfx('dash');
    this.scene.cameras.main.shake(ms, 0.002);
    this.scene.tweens.add({
      targets: s,
      x: target,
      duration: ms,
      ease: 'Quad.inOut',
      onComplete: () => {
        this.dashing = false;
        this.baseX = s.x;
      },
    });
    return ms + 300;
  }

  // ---------------------------------------------------------------- vulnérabilité

  openUp(now) {
    const s = this.sprite;
    const showHint = () => {
      sound.sfx(this.flying ? 'focus' : 'bossAttack');
      if (!this.hintShown) {
        this.hintShown = true;
        this.scene.events.emit('boss-open');
      }
    };
    if (this.flying) {
      this.moving = false;
      s.setFrame('idle');
      this.scene.tweens.add({
        targets: s,
        y: this.homeY + (this.cfg.focusDropTiles || 3) * TILE,
        duration: MOVE_MS,
        ease: 'Sine.inOut',
        onComplete: () => {
          if (this.defeated || this.state !== 'open') return;
          this.vulnerable = true;
          s.setFrame('open');
          showHint();
        },
      });
      this.setState('open', now, MOVE_MS + this.cfg.openMs);
    } else {
      this.vulnerable = true;
      s.setFrame('open');
      showHint();
      this.setState('open', now, this.cfg.openMs);
    }
  }

  closeUp(now) {
    const s = this.sprite;
    this.vulnerable = false;
    s.setFrame('idle').clearTint();
    if (this.flying) {
      this.scene.tweens.add({ targets: s, y: this.homeY, duration: MOVE_MS, ease: 'Sine.inOut' });
      this.setState('rise', now, MOVE_MS + 20);
    } else {
      this.setState('close', now, 200);
    }
  }

  /** Lamelle touchant le boss : renvoie true si elle doit se briser. */
  hitByLamelle(lamelle, now) {
    if (this.defeated) return true;
    const s = this.sprite;
    const inZone = this.flying ? lamelle.y >= s.y - 20 : lamelle.y <= this.top + 120;
    if (this.vulnerable && inZone) this.hit(now);
    return true;
  }

  /** Lumi réapparaît : on annule la charge, les rayons et les vagues, et le boss reprend calmement. */
  onLumiRespawn(now) {
    if (this.defeated) return;
    const s = this.sprite;
    if (this.dashing) {
      this.scene.tweens.killTweensOf(s);
      this.dashing = false;
      this.baseX = s.x;
    }
    this.beams.forEach((b) => b.sprite.destroy());
    this.waves.forEach((w) => w.sprite.destroy());
    this.beams = [];
    this.waves = [];
    if (!this.vulnerable && this.state !== 'intro') {
      s.setFrame('idle').clearTint();
      this.setState('pause', now, this.phase.pauseMs);
    }
  }

  onLumiCollide(lumi, now) {
    if (this.defeated || this.scene.respawning) return;
    const lb = lumi.sprite.body;
    const onTop = lb.bottom <= this.sprite.body.top + 6;
    if (!onTop) {
      if (this.dashing) this.scene.damageLumi(this.sprite.x);
      return;
    }
    if (this.vulnerable) {
      this.hit(now);
      lumi.bounce(true);
    } else {
      lb.setVelocity(lumi.x < this.sprite.x ? -320 : 320, -520);
      this.scene.cameras.main.shake(120, 0.003);
    }
  }

  hit(now) {
    if (!this.vulnerable) return;
    const s = this.sprite;
    this.vulnerable = false;
    this.hp -= 1;
    sound.sfx('bossHit');
    this.scene.confetti(s.x, this.flying ? s.y + 60 : this.top + 40, 16);
    this.scene.cameras.main.shake(180, 0.008);
    s.setFrame('hurt').setTint(0xff9a9a);
    this.scene.tweens.add({ targets: s, scaleX: 1.08, scaleY: 0.92, duration: 90, yoyo: true });
    if (this.hp <= 0) {
      this.defeated = true;
      this.beams.forEach((b) => b.sprite.destroy());
      this.waves.forEach((w) => w.sprite.destroy());
      this.beams = [];
      this.waves = [];
      s.setFrame('ko').clearTint();
      sound.sfx('bossRoar');
      this.scene.tweens.killTweensOf(s);
      if (this.flying) this.scene.tweens.add({ targets: s, y: this.scene.H - TILE - FRAME_H / 2 + 20, angle: 10, duration: 900, ease: 'Bounce.out' });
      for (let i = 0; i < 5; i++) this.scene.time.delayedCall(i * 220, () => this.scene.steam(s.x + (i - 2) * 50, this.top + 30));
      this.setState('ko', now, 1400);
      return;
    }
    this.setState('hurt', now, 450);
  }
}

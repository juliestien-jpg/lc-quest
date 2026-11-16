// Boss du monde 2 : l'Objectif flou (docs/decisions.md, D11).
// Il patrouille en l'air, puis : annonce → attaque (rayons de lumière verticaux ou moutons de poussière)
// → descend faire sa mise au point : il est alors net et vulnérable (lamelle dans la lentille, ou saut dessus).
import { DEPTH, TILE } from '../config.js';
import { sound } from '../core/sound.js';

const FRAME_H = 288;
const LENS_TOP = -20; // la zone vulnérable va du centre - 20 px jusqu'au bas du sprite
const MOVE_MS = 500;

export class Objectif {
  constructor(scene, x, y, cfg) {
    this.scene = scene;
    this.cfg = cfg;
    this.hp = cfg.hp;
    this.maxHp = cfg.hp;
    this.phases = [...cfg.phases].sort((a, b) => b.fromHp - a.fromHp);
    const s = scene.physics.add.sprite(x, y, 'objectif', 'idle').setDepth(DEPTH.enemies);
    s.body.setAllowGravity(false);
    s.body.setImmovable(true);
    s.body.pushable = false;
    s.body.setSize(220, 230).setOffset(50, 40);
    // On ne peut que se poser dessus : pas de poussée par les côtés ni par en dessous (évite d'écraser Lumi au sol).
    s.body.checkCollision.down = false;
    s.body.checkCollision.left = false;
    s.body.checkCollision.right = false;
    this.sprite = s;
    this.homeY = y;
    this.centerX = scene.W / 2;
    this.range = Math.max(0, scene.W / 2 - 300);
    this.patrolT = Math.asin(Phaser.Math.Clamp((x - this.centerX) / (this.range || 1), -1, 1));
    this.moving = true;
    this.vulnerable = false;
    this.state = 'intro';
    this.stateUntil = 1800;
    this.attack = 0;
    this.defeated = false;
    this.started = false;
    this.hintShown = false;
    this.beams = [];
  }

  get phase() {
    let current = this.phases[0];
    for (const p of this.phases) if (this.hp <= p.fromHp) current = p;
    return current;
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
      this.patrolT += (delta / 1000) * this.cfg.patrolSpeed;
      s.x = this.centerX + Math.sin(this.patrolT) * this.range;
      s.y = this.homeY + Math.sin(this.patrolT * 2.3) * 10;
    }
    if (this.state === 'telegraph') s.x += Math.sin(now / 25) * 3;
    if (this.vulnerable) {
      if (Math.floor(now / 200) % 2 === 0) s.setTint(0xfff3b0);
      else s.clearTint();
    }
    this.updateBeams(now);
    if (now < this.stateUntil) return;

    switch (this.state) {
      case 'intro':
      case 'rise':
        s.setFrame('idle').clearTint();
        this.moving = true;
        this.setState('pause', now, this.phase.pauseMs);
        break;
      case 'pause':
        s.setFrame('charge');
        this.setState('telegraph', now, this.cfg.telegraphMs);
        break;
      case 'telegraph':
        if (this.attack % 2 === 0) this.fireBeams(now);
        else this.dropDust(now);
        this.attack += 1;
        break;
      case 'beams':
      case 'dust':
        this.descend(now);
        break;
      case 'focus':
      case 'hurt':
        this.rise(now);
        break;
      case 'ko':
        this.state = 'dead';
        this.scene.onBossDefeated();
        break;
      default:
    }
  }

  // ---------------------------------------------------------------- attaques

  fireBeams(now) {
    const n = this.phase.beams;
    const lumiX = this.scene.lumi.x;
    const offsets = [0, -3, 3, -6, 6].slice(0, n);
    sound.sfx('beamWarn');
    for (const k of offsets) {
      const x = Phaser.Math.Clamp(lumiX + k * TILE, TILE * 1.5, this.scene.W - TILE * 1.5);
      const beam = this.scene.add
        .sprite(x, 0, 'beam', 'warn')
        .setOrigin(0.5, 0)
        .setScale(1, this.scene.H / 720)
        .setDepth(DEPTH.fx - 2);
      this.beams.push({ sprite: beam, x, fireAt: now + this.cfg.beamWarnMs, endAt: now + this.cfg.beamWarnMs + this.cfg.beamFireMs, fired: false });
    }
    this.sprite.setFrame('charge');
    this.setState('beams', now, this.cfg.beamWarnMs + this.cfg.beamFireMs + 200);
  }

  updateBeams(now) {
    const lumi = this.scene.lumi;
    this.beams = this.beams.filter((b) => {
      if (!b.fired && now >= b.fireAt) {
        b.fired = true;
        b.sprite.setFrame('fire');
        sound.sfx('beamFire');
        this.scene.cameras.main.shake(120, 0.003);
      }
      if (b.fired && now < b.endAt && Math.abs(lumi.x - b.x) < 36) this.scene.damageLumi(b.x);
      if (now >= b.endAt) {
        b.sprite.destroy();
        return false;
      }
      return true;
    });
  }

  clearBeams() {
    this.beams.forEach((b) => b.sprite.destroy());
    this.beams = [];
  }

  dropDust(now) {
    const s = this.sprite;
    const alive = this.scene.L.normal.enemies.filter((e) => e.alive).length;
    const n = Math.max(0, Math.min(this.phase.dust, 3 - alive));
    sound.sfx('bossAttack');
    for (let i = 0; i < n; i++) {
      this.scene.time.delayedCall(i * 260, () => {
        if (!this.defeated) this.scene.spawnEnemy('a', s.x + (i - (n - 1) / 2) * 70, s.y + FRAME_H / 2 + 10);
      });
    }
    this.setState('dust', now, n * 260 + 600);
  }

  // ---------------------------------------------------------------- mise au point

  descend(now) {
    const s = this.sprite;
    this.moving = false;
    s.setFrame('idle');
    this.scene.tweens.add({
      targets: s,
      y: this.homeY + this.cfg.focusDropTiles * TILE,
      duration: MOVE_MS,
      ease: 'Sine.inOut',
      onComplete: () => {
        if (this.defeated || this.state !== 'focus') return;
        this.vulnerable = true;
        s.setFrame('focus');
        sound.sfx('focus');
        if (!this.hintShown) {
          this.hintShown = true;
          this.scene.events.emit('boss-open');
        }
      },
    });
    this.setState('focus', now, MOVE_MS + this.cfg.openMs);
  }

  rise(now) {
    const s = this.sprite;
    this.vulnerable = false;
    s.setFrame('idle').clearTint();
    this.scene.tweens.add({ targets: s, y: this.homeY, duration: MOVE_MS, ease: 'Sine.inOut' });
    this.setState('rise', now, MOVE_MS + 20);
  }

  // ---------------------------------------------------------------- coups reçus

  /** Lamelle touchant le boss : renvoie true si elle doit se briser. */
  hitByLamelle(lamelle, now) {
    if (this.defeated) return true;
    const s = this.sprite;
    // La lamelle touche le corps du boss : il suffit qu'elle arrive à hauteur de la lentille
    // (un test horizontal la ferait se briser sur le bord avant d'atteindre le centre).
    if (this.vulnerable && lamelle.y >= s.y + LENS_TOP) this.hit(now);
    return true;
  }

  onLumiCollide(lumi, now) {
    if (this.defeated) return;
    const lb = lumi.sprite.body;
    if (lb.bottom > this.sprite.body.top + 6) return;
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
    this.scene.confetti(s.x, s.y + 60, 16);
    this.scene.cameras.main.shake(180, 0.008);
    s.setFrame('hurt').setTint(0xff9a9a);
    this.scene.tweens.add({ targets: s, scaleX: 1.08, scaleY: 0.92, duration: 90, yoyo: true });
    if (this.hp <= 0) {
      this.defeated = true;
      this.clearBeams();
      s.setFrame('ko').clearTint();
      sound.sfx('bossRoar');
      this.scene.tweens.killTweensOf(s);
      this.scene.tweens.add({ targets: s, y: this.scene.H - TILE - FRAME_H / 2 + 20, angle: 12, duration: 900, ease: 'Bounce.out' });
      for (let i = 0; i < 5; i++) this.scene.time.delayedCall(i * 220, () => this.scene.steam(s.x + (i - 2) * 50, s.y - 60));
      this.setState('ko', now, 1400);
      return;
    }
    this.setState('hurt', now, 450);
  }
}

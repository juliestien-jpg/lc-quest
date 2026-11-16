// Boss du monde 1 : le Thermocycleur fou.
// Cycle : pause → annonce → attaque (salve de tubes ou chauffe du sol) → couvercle ouvert (vulnérable).
// On le touche en lançant une lamelle dans le couvercle ouvert, ou en sautant dessus quand il est ouvert.
import { DEPTH } from '../config.js';
import { sound } from '../core/sound.js';

const LID_DEPTH = 110; // hauteur (px) sous le haut du sprite où le couvercle est vulnérable

export class Thermo {
  constructor(scene, x, y, cfg) {
    this.scene = scene;
    this.cfg = cfg;
    this.hp = cfg.hp;
    this.maxHp = cfg.hp;
    this.phases = [...cfg.phases].sort((a, b) => b.fromHp - a.fromHp);
    const s = scene.physics.add.sprite(x, y, 'thermo', 'idle').setOrigin(0.5, 1).setDepth(DEPTH.enemies);
    s.body.setAllowGravity(false);
    s.body.setImmovable(true);
    s.body.pushable = false;
    s.body.setSize(250, 230).setOffset(35, 58);
    this.sprite = s;
    this.baseX = x;
    this.state = 'intro';
    this.stateUntil = 1800;
    this.attack = 0;
    this.defeated = false;
    this.started = false;
  }

  get phase() {
    let current = this.phases[0];
    for (const p of this.phases) if (this.hp <= p.fromHp) current = p;
    return current;
  }

  get top() {
    return this.sprite.y - this.sprite.displayHeight;
  }

  setState(state, now, duration) {
    this.state = state;
    this.stateUntil = now + duration;
  }

  update(now) {
    const s = this.sprite;
    if (!this.started) {
      this.started = true;
      sound.sfx('bossRoar');
      this.scene.cameras.main.shake(400, 0.006);
      this.scene.events.emit('boss-intro');
    }
    if (this.state === 'telegraph') s.x = this.baseX + Math.sin(now / 25) * 3;
    else s.x = this.baseX;
    if (now < this.stateUntil) {
      if (this.state === 'open') {
        if (Math.floor(now / 200) % 2 === 0) s.setTint(0xfff3b0);
        else s.clearTint();
      }
      return;
    }
    s.clearTint();
    switch (this.state) {
      case 'intro':
      case 'close':
        s.setFrame('idle');
        this.setState('pause', now, this.phase.pauseMs);
        break;
      case 'pause':
        s.setFrame('heat');
        this.setState('telegraph', now, this.cfg.telegraphMs);
        break;
      case 'telegraph':
        if (this.attack % 2 === 0) this.volley(now);
        else this.heat(now);
        this.attack += 1;
        break;
      case 'volley':
      case 'heat':
        this.scene.setHotplates('cold');
        s.setFrame('open');
        sound.sfx('bossAttack');
        if (!this.hintShown) {
          this.hintShown = true;
          this.scene.events.emit('boss-open');
        }
        this.setState('open', now, this.cfg.openMs);
        break;
      case 'open':
        s.setFrame('idle');
        s.clearTint();
        this.setState('close', now, 200);
        break;
      case 'hurt':
        s.setFrame('cold');
        this.scene.steam(s.x - 60, this.top + 40);
        this.scene.steam(s.x + 60, this.top + 40);
        this.setState('close', now, 700);
        break;
      case 'ko':
        this.state = 'dead';
        this.scene.onBossDefeated();
        break;
      default:
    }
  }

  volley(now) {
    const s = this.sprite;
    const n = this.phase.tubes;
    const lumi = this.scene.lumi;
    const g = this.scene.physics.world.gravity.y;
    sound.sfx('bossAttack');
    for (let i = 0; i < n; i++) {
      this.scene.time.delayedCall(i * 200, () => {
        if (this.defeated) return;
        const x0 = s.x - 40;
        const y0 = this.top + 30;
        const spread = (i - (n - 1) / 2) * 90;
        const tx = Phaser.Math.Clamp(lumi.x + spread, 80, this.scene.W - 80);
        const ty = lumi.y - 20;
        const T = Phaser.Math.Clamp(Math.abs(tx - x0) / this.cfg.tubeSpeed, 0.7, 1.5);
        const vx = (tx - x0) / T;
        const vy = (ty - y0 - 0.5 * g * T * T) / T;
        this.scene.spawnTube(x0, y0, vx, vy);
      });
    }
    if (this.phase.spawnBulle && this.scene.L.normal.enemies.filter((e) => e.alive).length < 2) {
      this.scene.time.delayedCall(n * 200, () => {
        if (!this.defeated) this.scene.spawnEnemy('b', s.x - 260, this.top - 40);
      });
    }
    this.setState('volley', now, n * 200 + 700);
  }

  heat(now) {
    this.sprite.setFrame('heat');
    this.scene.setHotplates('warm');
    this.scene.time.delayedCall(this.cfg.heatWarmMs, () => {
      if (this.defeated) return;
      this.scene.setHotplates('hot');
      sound.sfx('bossAttack');
      this.scene.cameras.main.shake(200, 0.004);
    });
    this.setState('heat', now, this.cfg.heatWarmMs + this.cfg.heatHotMs);
  }

  /** Lamelle touchant le boss : renvoie true si elle doit se briser. */
  hitByLamelle(lamelle, now) {
    if (this.defeated) return true;
    if (this.state === 'open' && lamelle.y < this.top + LID_DEPTH) this.hit(now);
    return true;
  }

  onLumiCollide(lumi, now) {
    if (this.defeated) return;
    const lb = lumi.sprite.body;
    const onTop = lb.bottom <= this.sprite.body.top + 6;
    if (!onTop) return;
    if (this.state === 'open') {
      this.hit(now);
      lumi.bounce(true);
    } else {
      // Pas de camping sur le couvercle fermé : on est éjecté.
      lb.setVelocity(lumi.x < this.sprite.x ? -320 : 320, -520);
      this.scene.cameras.main.shake(120, 0.003);
    }
  }

  hit(now) {
    if (this.state !== 'open') return;
    this.hp -= 1;
    sound.sfx('bossHit');
    this.scene.confetti(this.sprite.x, this.top + 40, 16);
    this.scene.cameras.main.shake(180, 0.008);
    this.sprite.setFrame('hurt').setTint(0xff9a9a);
    this.scene.tweens.add({ targets: this.sprite, scaleX: 1.08, scaleY: 0.92, duration: 90, yoyo: true });
    if (this.hp <= 0) {
      this.defeated = true;
      this.sprite.setFrame('ko').clearTint();
      sound.sfx('bossRoar');
      for (let i = 0; i < 5; i++) this.scene.time.delayedCall(i * 220, () => this.scene.steam(this.sprite.x + (i - 2) * 50, this.top + 30));
      this.setState('ko', now, 1300);
      return;
    }
    this.setState('hurt', now, 450);
  }
}

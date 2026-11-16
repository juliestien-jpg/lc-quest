// Lumi, le microscope vert : déplacements, saut, saut plané, lamelles, dégâts.
// Toutes les valeurs viennent de data/balance.json (docs/decisions.md, D3).
import { DEPTH } from '../config.js';
import { sound } from '../core/sound.js';

const FRAME = 128;
const FOOT_MARGIN = 8;

function approach(value, target, step) {
  if (value < target) return Math.min(value + step, target);
  if (value > target) return Math.max(value - step, target);
  return value;
}

export class Lumi {
  constructor(scene, x, y, balance) {
    this.scene = scene;
    this.cfg = balance.lumi;
    this.lam = balance.lamelle;
    const s = scene.physics.add.sprite(x, y, 'lumi', 'idle-0');
    s.setOrigin(0.5, 1).setDepth(DEPTH.player);
    const { width: bw, height: bh } = this.cfg.body;
    s.body.setSize(bw, bh);
    s.body.setOffset((FRAME - bw) / 2, FRAME - FOOT_MARGIN - bh);
    s.body.setMaxVelocityY(this.cfg.maxFallSpeed);
    s.body.setCollideWorldBounds(true);
    s.lumi = this;
    this.sprite = s;

    this.facing = 1;
    this.hearts = this.cfg.hearts;
    this.ammo = this.lam.max;
    this.rechargeT = 0;
    this.cooldownT = 0;
    this.lastGround = 0;
    this.lastJumpPress = -1e9;
    this.jumping = false;
    this.gliding = false;
    this.glideUsed = false;
    this.glideT = 0;
    this.invulnUntil = 0;
    this.hurtUntil = 0;
    this.throwUntil = 0;
    this.frozen = false;
    this.wasOnFloor = true;
    this.fallSpeed = 0;
    this.pose = null;
  }

  get x() {
    return this.sprite.x;
  }

  get y() {
    return this.sprite.y;
  }

  get body() {
    return this.sprite.body;
  }

  onFloor() {
    const b = this.sprite.body;
    return b.blocked.down || b.touching.down;
  }

  /** `now` = horloge du niveau en ms (s'arrête pendant la pause). */
  update(now, delta, controls) {
    const s = this.sprite;
    const b = s.body;
    if (this.frozen) return;
    const dt = delta / 1000;
    const onFloor = this.onFloor();
    const hurt = now < this.hurtUntil;

    if (onFloor) {
      if (!this.wasOnFloor) this.land();
      this.lastGround = now;
      this.glideUsed = false;
      this.gliding = false;
      this.glideT = 0;
      this.jumping = false;
    }
    this.wasOnFloor = onFloor;
    this.fallSpeed = b.velocity.y;

    // Course
    if (!hurt) {
      const axis = controls.axis;
      const target = axis * this.cfg.runSpeed;
      let accel = this.cfg.accelAir;
      if (onFloor) accel = axis === 0 || Math.sign(axis) !== Math.sign(b.velocity.x) ? this.cfg.decelGround : this.cfg.accelGround;
      b.setVelocityX(approach(b.velocity.x, target, accel * dt));
      if (axis !== 0) this.facing = axis;
    }

    // Saut (tampon d'appui + tolérance au bord)
    if (controls.pressed.jump) this.lastJumpPress = now;
    const canJump = onFloor || now - this.lastGround <= this.cfg.coyoteMs;
    if (!hurt && now - this.lastJumpPress <= this.cfg.jumpBufferMs && canJump) {
      b.setVelocityY(-this.cfg.jumpVelocity);
      this.jumping = true;
      this.lastGround = -1e9;
      this.lastJumpPress = -1e9;
      this.wasOnFloor = false;
      sound.sfx('jump');
      this.stretch(0.86, 1.14);
    }
    // Saut court si on relâche tôt
    if (this.jumping && !controls.state.jump && b.velocity.y < 0) {
      b.setVelocityY(b.velocity.y * this.cfg.jumpCutFactor);
      this.jumping = false;
    }
    if (b.velocity.y >= 0) this.jumping = false;

    // Saut plané : maintenir le saut pendant la chute, une fois par saut
    if (!onFloor && b.velocity.y > 0 && controls.state.jump && !this.glideUsed && !hurt) {
      if (!this.gliding) {
        this.gliding = true;
        sound.sfx('glide');
      }
      this.glideT += delta;
      if (b.velocity.y > this.cfg.glideFallSpeed) b.setVelocityY(this.cfg.glideFallSpeed);
      if (this.glideT >= this.cfg.glideDurationMs) {
        this.gliding = false;
        this.glideUsed = true;
      }
    } else if (this.gliding) {
      this.gliding = false;
      this.glideUsed = true;
    }

    // Lamelles
    this.cooldownT -= delta;
    if (this.ammo < this.lam.max) {
      this.rechargeT += delta;
      if (this.rechargeT >= this.lam.rechargeMs) {
        this.ammo += 1;
        this.rechargeT = 0;
      }
    } else {
      this.rechargeT = 0;
    }
    if (controls.pressed.throw && !hurt) {
      if (this.ammo > 0 && this.cooldownT <= 0) {
        this.ammo -= 1;
        this.cooldownT = this.lam.cooldownMs;
        this.throwUntil = now + 180;
        this.scene.spawnLamelle(s.x + this.facing * 34, s.y - 58, this.facing);
        sound.sfx('throw');
      }
    }

    this.animate(now, onFloor, hurt);
  }

  animate(now, onFloor, hurt) {
    const s = this.sprite;
    const b = s.body;
    let pose;
    if (hurt) pose = 'hurt';
    else if (now < this.throwUntil) pose = 'throw';
    else if (this.gliding) pose = '@lumi-glide';
    else if (!onFloor) pose = b.velocity.y < 0 ? 'jump' : 'fall';
    else if (Math.abs(b.velocity.x) > 30) pose = '@lumi-run';
    else pose = '@lumi-idle';
    this.setPose(pose);
    s.setFlipX(this.facing < 0);
    const tilt = onFloor ? (b.velocity.x / this.cfg.runSpeed) * 4 : this.gliding ? Math.sin(now / 90) * 4 : (b.velocity.x / this.cfg.runSpeed) * 6;
    s.setAngle(s.angle + (tilt - s.angle) * 0.25);
    s.setAlpha(now < this.invulnUntil ? (Math.floor(now / 80) % 2 ? 0.35 : 1) : 1);
  }

  setPose(pose) {
    if (pose === this.pose) return;
    this.pose = pose;
    const s = this.sprite;
    if (pose.startsWith('@')) s.play(pose.slice(1), true);
    else {
      s.anims.stop();
      s.setFrame(pose);
    }
  }

  stretch(sx, sy) {
    const s = this.sprite;
    this.scene.tweens.killTweensOf(s, ['scaleX', 'scaleY']);
    s.setScale(sx, sy);
    this.scene.tweens.add({ targets: s, scaleX: 1, scaleY: 1, duration: 180, ease: 'Back.out' });
  }

  land() {
    if (this.fallSpeed > 250) {
      this.stretch(1.16, 0.84);
      sound.sfx('land');
      this.scene.dust?.(this.sprite.x, this.sprite.y);
    }
  }

  /** Rebond après avoir écrasé un ennemi. */
  bounce(jumpHeld) {
    this.sprite.body.setVelocityY(-(jumpHeld ? this.cfg.stompBounce * 1.25 : this.cfg.stompBounce));
    this.jumping = true;
    this.glideUsed = false;
    this.gliding = false;
    this.glideT = 0;
    this.stretch(0.86, 1.14);
  }

  isInvulnerable(now) {
    return now < this.invulnUntil || this.frozen;
  }

  /** Renvoie true si Lumi a vraiment perdu un cœur. */
  hurt(now, sourceX, { knockback = true } = {}) {
    if (this.isInvulnerable(now)) return false;
    this.hearts -= 1;
    this.invulnUntil = now + this.cfg.invulnMs;
    this.gliding = false;
    if (knockback) {
      this.hurtUntil = now + 320;
      const dir = sourceX === undefined ? -this.facing : Math.sign(this.sprite.x - sourceX) || -this.facing;
      this.sprite.body.setVelocity(dir * this.cfg.knockbackX, -this.cfg.knockbackY);
    }
    sound.sfx('hurt');
    this.scene.cameras.main.shake(140, 0.006);
    return true;
  }

  heal() {
    if (this.hearts >= this.cfg.hearts) return false;
    this.hearts += 1;
    return true;
  }

  resetAt(x, y, now, { fullHearts = false } = {}) {
    const s = this.sprite;
    s.body.reset(x, y);
    s.setAngle(0).setScale(1);
    if (fullHearts) this.hearts = this.cfg.hearts;
    this.invulnUntil = now + 1000;
    this.hurtUntil = 0;
    this.gliding = false;
    this.glideUsed = false;
    this.jumping = false;
    this.wasOnFloor = true;
  }
}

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
  constructor(scene, x, y, balance, opts = {}) {
    this.scene = scene;
    this.cfg = balance.lumi;
    this.lam = balance.lamelle;
    this.bal = balance;
    // Skin : 'lumi' ou 'lumi-gold' (récompense des 100 %), mêmes frames.
    this.tex = opts.texture && scene.textures.exists(opts.texture) ? opts.texture : 'lumi';
    this.inWater = false;
    const s = scene.physics.add.sprite(x, y, this.tex, 'idle-0');
    s.setOrigin(0.5, 1).setDepth(DEPTH.player);
    const { width: bw, height: bh } = this.cfg.body;
    s.body.setSize(bw, bh);
    s.body.setOffset((FRAME - bw) / 2, FRAME - FOOT_MARGIN - bh);
    // La vitesse max d'Arcade borne aussi la montée : on la laisse large (tremplin, brasse)
    // et on plafonne nous-mêmes la chute seulement (voir clampFall).
    s.body.setMaxVelocityY(2000);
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

  /** Passage dans / hors de l'eau : gravité réduite et chute lente (D12). */
  setWater(on) {
    if (on === this.inWater) return;
    this.inWater = on;
    const b = this.sprite.body;
    const w = this.bal.water;
    b.setGravityY(on ? -this.scene.physics.world.gravity.y * (1 - w.gravityFactor) : 0);
    if (on) {
      this.gliding = false;
      this.jumping = false;
    }
  }

  /**
   * `now` = horloge du niveau en ms (s'arrête pendant la pause).
   * `env` = { ice, vent, water, waterSurface } calculé par la scène (D12).
   */
  update(now, delta, controls, env = {}) {
    const s = this.sprite;
    const b = s.body;
    if (this.frozen) return;
    const dt = delta / 1000;
    this.setWater(!!env.water);
    // Chute plafonnée (plus lente dans l'eau) ; la montée n'est pas bornée ici.
    const maxFall = this.inWater ? this.bal.water.maxFall : this.cfg.maxFallSpeed;
    if (b.velocity.y > maxFall) b.setVelocityY(maxFall);
    if (this.inWater) {
      this.updateSwim(now, delta, controls, env);
      return;
    }
    const onFloor = this.onFloor();
    const hurt = now < this.hurtUntil;
    const grip = onFloor && env.ice ? this.bal.ice.accelFactor : 1;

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
      b.setVelocityX(approach(b.velocity.x, target, accel * grip * dt));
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

    // Évent d'azote : en maintenant le saut, Lumi plane et monte ; sinon la chute est freinée.
    if (env.vent && !onFloor && !hurt) {
      const v = this.bal.vent;
      if (controls.state.jump) {
        b.setVelocityY(approach(b.velocity.y, -v.rise, v.accel * dt));
        if (!this.gliding) sound.sfx('vent');
        this.gliding = true;
      } else {
        this.gliding = false;
        if (b.velocity.y > v.sink) b.setVelocityY(v.sink);
      }
      this.jumping = false;
    } else if (!onFloor && b.velocity.y > 0 && controls.state.jump && !this.glideUsed && !hurt) {
      // Saut plané : maintenir le saut pendant la chute, une fois par saut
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

    this.updateLamelles(now, delta, controls, hurt);
    this.animate(now, onFloor, hurt);
  }

  /** Nage (D12) : brasses vers le haut, sortie d'eau par un saut près de la surface, pas de plané. */
  updateSwim(now, delta, controls, env) {
    const b = this.sprite.body;
    const w = this.bal.water;
    const hurt = now < this.hurtUntil;
    if (!hurt) {
      const axis = controls.axis;
      b.setVelocityX(approach(b.velocity.x, axis * this.cfg.runSpeed * w.speedFactor, this.cfg.accelAir * (delta / 1000)));
      if (axis !== 0) this.facing = axis;
      if (controls.pressed.jump) {
        b.setVelocityY(-(env.waterSurface ? w.exitJump : w.stroke));
        sound.sfx(env.waterSurface ? 'splash' : 'swim');
        this.stretch(0.9, 1.1);
      }
    }
    this.lastGround = -1e9;
    this.gliding = false;
    this.wasOnFloor = false;
    this.updateLamelles(now, delta, controls, hurt);
    this.animate(now, false, hurt);
  }

  updateLamelles(now, delta, controls, hurt) {
    const s = this.sprite;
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
  }

  animate(now, onFloor, hurt) {
    const s = this.sprite;
    const b = s.body;
    let pose;
    if (hurt) pose = 'hurt';
    else if (now < this.throwUntil) pose = 'throw';
    else if (this.gliding) pose = `@${this.tex}-glide`;
    else if (this.inWater) pose = Math.abs(b.velocity.x) > 30 ? `@${this.tex}-run` : 'fall';
    else if (!onFloor) pose = b.velocity.y < 0 ? 'jump' : 'fall';
    else if (Math.abs(b.velocity.x) > 30) pose = `@${this.tex}-run`;
    else pose = `@${this.tex}-idle`;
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

  /** Propulsion verticale (plante-tremplin, D12). */
  bounceTo(velocity) {
    this.sprite.body.setVelocityY(-velocity);
    this.jumping = false; // pas de saut court : la propulsion est complète
    this.glideUsed = false;
    this.gliding = false;
    this.glideT = 0;
    this.wasOnFloor = false;
    this.stretch(0.8, 1.2);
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
    this.setWater(false);
    if (fullHearts) this.hearts = this.cfg.hearts;
    this.invulnUntil = now + 1000;
    this.hurtUntil = 0;
    this.gliding = false;
    this.glideUsed = false;
    this.jumping = false;
    this.wasOnFloor = true;
  }
}

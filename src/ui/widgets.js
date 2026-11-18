// Petits composants d'interface : textes, cartes papier, boutons, navigation clavier.
import { FONT, COLORS, GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { sound } from '../core/sound.js';
import { TEXT_RESOLUTION, fixedX, fixedY } from '../core/hd.js';
import { t } from '../core/i18n.js';

export function text(scene, x, y, value, opts = {}) {
  const { size = 28, color = COLORS.ink, bold = true, align = 'center', stroke = null, wrap = 0, origin = 0.5 } = opts;
  const style = {
    fontFamily: FONT,
    fontSize: `${size}px`,
    fontStyle: bold ? 'bold' : 'normal',
    color,
    align,
    resolution: TEXT_RESOLUTION,
  };
  if (stroke) {
    style.stroke = stroke;
    style.strokeThickness = Math.max(4, Math.round(size / 5));
  }
  if (wrap) style.wordWrap = { width: wrap, useAdvancedWrap: true };
  const t = scene.add.text(x, y, value, style);
  if (Array.isArray(origin)) t.setOrigin(origin[0], origin[1]);
  else t.setOrigin(origin, 0.5);
  return t;
}

/**
 * Image étirée en neuf parts (coins intacts). Phaser ne dessine les NineSlice qu'en WebGL : en rendu Canvas
 * (src/core/hd.js), chaque taille est pré-dessinée une fois dans une texture. setSliceFrame(nom) change d'état.
 */
export function slice(scene, x, y, key, frame, width, height, left, right, top, bottom) {
  if (scene.sys.renderer.type === Phaser.WEBGL) {
    const ns = scene.add.nineslice(x, y, key, frame, width, height, left, right, top, bottom);
    ns.setSliceFrame = (name) => {
      if (ns.frame.name !== name) {
        ns.setFrame(name);
        ns.updateUVs(); // NineSlice : recalcul obligatoire après changement de frame
      }
      return ns;
    };
    return ns;
  }
  const flat = (name) => flatSlice(scene, key, name, width, height, left, right, top, bottom);
  const img = scene.add.image(x, y, flat(frame));
  img.sliceName = frame;
  img.setSliceFrame = (name) => {
    if (img.sliceName !== name) {
      img.sliceName = name;
      img.setTexture(flat(name));
    }
    return img;
  };
  return img;
}

/** Texture d'une image en neuf parts à la taille voulue (rendu Canvas), gardée pour les fois suivantes. */
function flatSlice(scene, key, frameName, width, height, left, right, top, bottom) {
  const w = Math.round(width);
  const h = Math.round(height);
  const id = `slice:${key}:${frameName ?? ''}:${w}x${h}`;
  if (scene.textures.exists(id)) return id;
  const frame = scene.textures.getFrame(key, frameName);
  const s = frame.logicalScale || 1; // frame HD logicalisée (?hd forcé) : coordonnées source s fois plus grandes
  const fw = frame.cutWidth * s;
  const fh = frame.cutHeight * s;
  const sx = [0, left * s, fw - right * s];
  const sw = [left * s, fw - (left + right) * s, right * s];
  const sy = [0, top * s, fh - bottom * s];
  const sh = [top * s, fh - (top + bottom) * s, bottom * s];
  const dx = [0, left, w - right];
  const dw = [left, w - left - right, right];
  const dy = [0, top, h - bottom];
  const dh = [top, h - top - bottom, bottom];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 3; i++) {
      if (sw[i] > 0 && sh[j] > 0 && dw[i] > 0 && dh[j] > 0) {
        ctx.drawImage(frame.source.image, frame.cutX + sx[i], frame.cutY + sy[j], sw[i], sh[j], dx[i], dy[j], dw[i], dh[j]);
      }
    }
  }
  scene.textures.addCanvas(id, c);
  return id;
}

/** Carte papier (neuf parts sur ui-panel). */
export function panel(scene, x, y, width, height) {
  return slice(scene, x, y, 'ui-panel', undefined, width, height, 32, 32, 32, 32);
}

/**
 * Bouton papier avec texte (et pictogramme facultatif).
 * Renvoie un Container avec .setEnabled(bool), .setLabel(str), .activate().
 */
export function button(scene, x, y, label, onClick, opts = {}) {
  const { width = 320, height = 88, icon = null, size = 30 } = opts;
  const c = scene.add.container(x, y);
  const bg = slice(scene, 0, 0, 'ui-button', 'idle', width, height, 36, 36, 30, 30);
  c.add(bg);
  let iconImg = null;
  if (icon) {
    iconImg = scene.add.image(-width / 2 + 44, 0, 'ui-icon', icon).setScale(0.7);
    c.add(iconImg);
  }
  const txt = text(scene, icon ? 18 : 0, 0, label, { size });
  if (txt.width > width - (icon ? 100 : 40)) txt.setScale((width - (icon ? 100 : 40)) / txt.width);
  c.add(txt);
  c.setSize(width, height);
  c.setInteractive({ useHandCursor: true });
  c.enabled = true;
  c.focused = false;

  const refresh = () => {
    bg.setSliceFrame(c.pressing ? 'down' : c.focused ? 'hover' : 'idle');
    c.setScale(c.focused && c.enabled ? 1.04 : 1);
    c.setAlpha(c.enabled ? 1 : 0.5);
  };
  c.setFocus = (on) => {
    c.focused = on;
    refresh();
  };
  c.setEnabled = (on) => {
    c.enabled = on;
    refresh();
    return c;
  };
  c.setLabel = (value) => {
    txt.setText(value);
    txt.setScale(1);
    if (txt.width > width - (icon ? 100 : 40)) txt.setScale((width - (icon ? 100 : 40)) / txt.width);
    return c;
  };
  c.activate = () => {
    if (!c.enabled) return;
    sound.sfx('uiSelect');
    onClick();
  };
  c.on('pointerover', () => c.emit('focusrequest'));
  c.on('pointerdown', () => {
    c.pressing = true;
    refresh();
  });
  c.on('pointerout', () => {
    c.pressing = false;
    refresh();
  });
  c.on('pointerup', () => {
    if (!c.pressing) return;
    c.pressing = false;
    refresh();
    c.activate();
  });
  refresh();
  return c;
}

/** Bouton rond avec pictogramme (son, langue, retour…). */
export function iconButton(scene, x, y, icon, onClick, opts = {}) {
  const { scale = 0.6 } = opts;
  const c = scene.add.container(x, y);
  const bg = scene.add.image(0, 0, 'ui-round', 'idle').setScale(scale);
  const ic = scene.add.image(0, 0, 'ui-icon', icon).setScale(scale);
  c.add([bg, ic]);
  c.setSize(112 * scale, 112 * scale);
  c.setInteractive({ useHandCursor: true });
  c.enabled = true;
  c.setIcon = (name) => ic.setFrame(name);
  c.setFocus = (on) => {
    c.focused = on;
    c.setScale(on ? 1.1 : 1);
  };
  c.setEnabled = (on) => {
    c.enabled = on;
    c.setAlpha(on ? 1 : 0.5);
    return c;
  };
  c.activate = () => {
    if (!c.enabled) return;
    sound.sfx('uiSelect');
    onClick();
  };
  c.on('pointerover', () => c.emit('focusrequest'));
  c.on('pointerdown', () => bg.setFrame('down'));
  c.on('pointerout', () => bg.setFrame('idle'));
  c.on('pointerup', () => {
    bg.setFrame('idle');
    c.activate();
  });
  return c;
}

/**
 * Navigation clavier entre éléments focusables (flèches + Entrée/Espace).
 * Les éléments doivent exposer setFocus(bool), activate() et .enabled.
 */
export class MenuNav {
  constructor(scene, items = [], { columns = 1, onBack = null } = {}) {
    this.scene = scene;
    this.items = [];
    this.index = -1;
    this.columns = columns;
    this.onBack = onBack;
    items.forEach((it) => this.add(it));
    const kb = scene.input.keyboard;
    this.handler = (event) => this.onKey(event);
    kb.on('keydown', this.handler);
    scene.events.once('shutdown', () => kb.off('keydown', this.handler));
  }

  add(item) {
    const i = this.items.length;
    this.items.push(item);
    item.on?.('focusrequest', () => this.focus(i, false));
    return item;
  }

  clear() {
    this.items.forEach((it) => it.setFocus?.(false));
    this.items = [];
    this.index = -1;
  }

  focus(i, withSound = true) {
    if (i < 0 || i >= this.items.length) return;
    if (this.index >= 0 && this.items[this.index]) this.items[this.index].setFocus(false);
    this.index = i;
    this.items[i].setFocus(true);
    if (withSound) sound.sfx('uiMove');
  }

  move(delta) {
    const n = this.items.length;
    if (!n) return;
    let i = this.index < 0 ? 0 : this.index;
    for (let step = 0; step < n; step++) {
      i = (i + delta + n) % n;
      if (this.items[i].enabled !== false && this.items[i].visible !== false) break;
    }
    this.focus(i);
  }

  onKey(event) {
    if (!this.scene.sys.isActive()) return;
    switch (event.code) {
      case 'ArrowDown':
      case 'KeyS':
        this.move(this.columns);
        break;
      case 'ArrowUp':
      case 'KeyW':
      case 'KeyZ':
        this.move(-this.columns);
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.move(1);
        break;
      case 'ArrowLeft':
      case 'KeyA':
      case 'KeyQ':
        this.move(-1);
        break;
      case 'Enter':
      case 'Space':
      case 'NumpadEnter':
        if (this.index >= 0) this.items[this.index].activate();
        else this.focus(0);
        break;
      case 'Escape':
      case 'Backspace':
        if (this.onBack) {
          sound.sfx('uiBack');
          this.onBack();
        }
        break;
      default:
    }
  }
}

/**
 * Bouton plein écran (surtout pour téléphones et tablettes) : masque la barre d'adresse et l'interface
 * du navigateur, puis tente de verrouiller l'écran en paysage. Absent si le navigateur ne sait pas faire.
 */
export function fullscreenButton(scene, x, y, opts = {}) {
  if (!scene.sys.game.device.fullscreen.available) return null;
  const { scale = 0.6 } = opts;
  const c = scene.add.container(x, y);
  const bg = scene.add.image(0, 0, 'ui-round', 'idle').setScale(scale);
  const g = scene.add.graphics();
  c.add([bg, g]);
  const draw = () => {
    const full = scene.scale.isFullscreen;
    const r = 15 * (scale / 0.6);
    const k = 7 * (scale / 0.6);
    g.clear().lineStyle(4, 0x1e3440, 1);
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      // Coins vers l'extérieur pour entrer en plein écran, vers l'intérieur pour en sortir.
      const cx = sx * r;
      const cy = sy * r;
      const d = full ? 1 : -1;
      g.lineBetween(cx, cy, cx + d * sx * k, cy);
      g.lineBetween(cx, cy, cx, cy + d * sy * k);
    }
  };
  draw();
  c.setSize(112 * scale, 112 * scale);
  c.setInteractive({ useHandCursor: true });
  c.enabled = true;
  c.setFocus = (on) => c.setScale(on ? 1.1 : 1);
  c.activate = () => toggleFullscreen(scene);
  c.on('pointerover', () => c.emit('focusrequest'));
  c.on('pointerdown', () => bg.setFrame('down'));
  c.on('pointerout', () => bg.setFrame('idle'));
  c.on('pointerup', () => {
    bg.setFrame('idle');
    c.activate();
  });
  scene.scale.on('enterfullscreen', draw);
  scene.scale.on('leavefullscreen', draw);
  scene.events.once('shutdown', () => {
    scene.scale.off('enterfullscreen', draw);
    scene.scale.off('leavefullscreen', draw);
  });
  return c;
}

export function toggleFullscreen(scene) {
  sound.sfx('uiSelect');
  if (scene.scale.isFullscreen) {
    scene.scale.stopFullscreen();
    return;
  }
  scene.scale.startFullscreen();
  // Paysage imposé une fois en plein écran (Chrome Android) ; sans effet ailleurs.
  scene.scale.once('enterfullscreen', () => {
    try {
      window.screen.orientation?.lock?.('landscape')?.catch?.(() => {});
    } catch {
      /* non pris en charge */
    }
  });
}

/** Fond « grain de papier » léger par-dessus une scène. */
export function grainOverlay(scene, alpha = 0.07, depth = 95) {
  if (!scene.textures.exists('grain')) return null;
  return scene.add.tileSprite(fixedX(0), fixedY(0), GAME_WIDTH, GAME_HEIGHT, 'grain').setOrigin(0).setScrollFactor(0).setAlpha(alpha).setDepth(depth);
}

/** Transition douce entre scènes ; « Chargement… » pendant la préparation d'un niveau (terrain dessiné à la volée). */
export function goTo(scene, key, data) {
  // Un seul départ par scène : un double clic ou une touche répétée ne relance pas la transition.
  if (scene.leaving) return;
  scene.leaving = true;
  scene.events.once('shutdown', () => (scene.leaving = false));
  const cam = scene.cameras.main;
  cam.fadeOut(220, 30, 52, 64);
  cam.once('camerafadeoutcomplete', () => {
    if (key !== 'Level') {
      scene.scene.start(key, data);
      return;
    }
    cam.resetFX();
    scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1e3440).setOrigin(0).setDepth(1000);
    text(scene, GAME_WIDTH / 2, GAME_HEIGHT / 2, t('common.loading'), { size: 30, color: COLORS.paper }).setDepth(1001);
    scene.time.delayedCall(60, () => scene.scene.start(key, data));
  });
}

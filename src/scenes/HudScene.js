// HUD superposé au niveau : cœurs, pièces, échantillons, lamelles, chrono, boss, boutons tactiles.
import { touch, resetTouch } from '../core/input.js';
import { t, formatTime, onLangChange } from '../core/i18n.js';
import { G } from '../core/state.js';
import { text, panel } from '../ui/widgets.js';
import { setupCamera } from '../core/hd.js';
import { COLORS, GAME_WIDTH, GAME_HEIGHT } from '../config.js';

const TOUCH_BUTTONS = [
  { action: 'left', icon: 'left', x: 110, y: 620, r: 70 },
  { action: 'right', icon: 'right', x: 270, y: 620, r: 70 },
  { action: 'throw', icon: 'throw', x: 1000, y: 630, r: 62 },
  { action: 'jump', icon: 'jump', x: 1170, y: 590, r: 78 },
  { action: 'zoom', icon: 'zoom', x: 1010, y: 480, r: 56 },
];

export default class HudScene extends Phaser.Scene {
  constructor() {
    super('Hud');
  }

  init(data) {
    this.level = data.level;
  }

  create() {
    setupCamera(this);
    const width = GAME_WIDTH;
    const st = this.level.hudState();

    this.add.nineslice(150, 50, 'ui-panel', undefined, 280, 84, 32, 32, 32, 32).setAlpha(0.92);
    this.hearts = [];
    for (let i = 0; i < st.maxHearts; i++) this.hearts.push(this.add.image(46 + i * 46, 38, 'heart', 'full').setScale(0.8));
    this.ammo = [];
    for (let i = 0; i < st.maxAmmo; i++) this.ammo.push(this.add.image(38 + i * 32, 72, 'ui-lamelle', 'on'));
    this.add.image(200, 38, 'ui-coin').setScale(0.8);
    this.coinText = text(this, 222, 38, '', { size: 22, origin: 0 });
    this.samples = [0, 1, 2].map((i) => this.add.image(200 + i * 28, 72, 'ui-sample', 'off').setScale(0.55));
    this.samples.forEach((s) => s.setVisible(st.showSamples));

    this.add.image(width - 196, 40, 'ui-icon', 'clock').setScale(0.45);
    this.timeText = text(this, width - 172, 40, '', { size: 22, color: COLORS.paper, stroke: COLORS.ink, origin: 0 });

    this.pauseBtn = this.add.container(width - 56, 46);
    this.pauseBtn.add([this.add.image(0, 0, 'ui-round', 'idle').setScale(0.6), this.add.image(0, 0, 'ui-icon', 'pause').setScale(0.6)]);
    this.pauseBtn.setSize(68, 68).setInteractive({ useHandCursor: true });
    this.pauseBtn.on('pointerup', () => this.level.openPause());

    if (st.boss) {
      this.bossType = st.boss.type || 'thermo';
      this.bossName = text(this, width / 2, 28, t(`boss.${this.bossType}.name`), { size: 22, color: COLORS.paper, stroke: COLORS.ink });
      this.add.rectangle(width / 2, 58, 404, 22, 0x1e3440).setStrokeStyle(3, 0xffffff);
      this.bossBar = this.add.rectangle(width / 2 - 200, 58, 400, 16, 0xf28fad).setOrigin(0, 0.5);
    }

    this.banner = null;
    if (this.level.levelId === 'w1-1') this.showBanner(this.isTouch() ? t('hud.controlsTouch') : t('hud.controlsKeys'), 7000);
    this.level.events.on('boss-intro', this.onBossIntro, this);
    this.level.events.on('boss-open', this.onBossOpen, this);
    // Changement de langue depuis la pause : on met à jour le nom du boss et on ferme la bannière en cours.
    const offLang = onLangChange(() => {
      if (this.bossName) this.bossName.setText(t(`boss.${this.bossType}.name`));
      if (this.banner) {
        this.banner.destroy();
        this.banner = null;
      }
    });
    this.events.once('shutdown', () => {
      this.level.events.off('boss-intro', this.onBossIntro, this);
      this.level.events.off('boss-open', this.onBossOpen, this);
      offLang();
    });
    // Sauvegarde impossible (stockage plein ou bloqué) : on le dit plutôt que de perdre la progression en silence.
    this.saveWarning = text(this, GAME_WIDTH / 2, GAME_HEIGHT - 24, t('common.saveFailed'), { size: 16, color: '#ffd166', stroke: COLORS.ink, bold: false }).setVisible(false);

    this.createTouch();
  }

  onBossIntro() {
    this.showBanner(t(`boss.${this.level.worldId}.taunt`), 4000, 'desordre');
  }

  onBossOpen() {
    this.showBanner(t(`boss.${this.bossType}.${this.isTouch() ? 'hintTouch' : 'hint'}`), 4500);
  }

  isTouch() {
    return this.sys.game.device.input.touch;
  }

  showBanner(message, ms, portrait) {
    if (this.banner) this.banner.destroy();
    const width = GAME_WIDTH;
    const c = this.add.container(width / 2, 150);
    c.add(panel(this, 0, 0, 900, 90));
    if (portrait && this.textures.exists(portrait)) {
      // 'desordre' est le portrait 256×256 de l'histoire, ou (une fois le monde 7 chargé) l'atlas du boss :
      // on prend alors sa frame 'idle' et on ajuste l'échelle à la même hauteur.
      const tex = this.textures.get(portrait);
      const frame = tex.has('idle') ? 'idle' : undefined;
      const img = this.add.image(-400, 0, portrait, frame);
      img.setScale(92 / img.height);
      c.add(img);
    }
    c.add(text(this, portrait ? 30 : 0, 0, message, { size: 22, wrap: portrait ? 760 : 860, bold: false }));
    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 250 });
    this.time.delayedCall(ms, () => this.tweens.add({ targets: c, alpha: 0, duration: 400, onComplete: () => c.destroy() }));
    this.banner = c;
  }

  createTouch() {
    this.input.addPointer(3);
    this.touchUi = this.add.container(0, 0);
    this.touchButtons = TOUCH_BUTTONS.map((b) => {
      const bg = this.add.image(b.x, b.y, 'ui-round', 'idle').setScale((b.r * 2) / 112).setAlpha(0.75);
      const ic = this.add.image(b.x, b.y, 'ui-icon', b.icon).setScale((b.r * 1.3) / 64);
      this.touchUi.add([bg, ic]);
      return { ...b, bg, ic };
    });
    this.touchUi.setVisible(this.isTouch());
    this.input.keyboard.on('keydown', () => this.touchUi.setVisible(false));
    this.input.on('pointerdown', (p) => {
      if (p.wasTouch) this.touchUi.setVisible(true);
    });
  }

  updateTouch(st) {
    resetTouch();
    if (!this.touchUi.visible) return;
    // Positions des doigts converties en coordonnées logiques (la caméra est zoomée en HD).
    const cam = this.cameras.main;
    const pointers = this.input.manager.pointers.filter((p) => p.isDown).map((p) => cam.getWorldPoint(p.x, p.y));
    for (const b of this.touchButtons) {
      const down = pointers.some((p) => Phaser.Math.Distance.Between(p.x, p.y, b.x, b.y) <= b.r * 1.15);
      touch[b.action] = down;
      b.bg.setFrame(down ? 'down' : 'idle');
    }
    const zoom = this.touchButtons.find((b) => b.action === 'zoom');
    zoom.bg.setAlpha(st.canZoom ? 0.9 : 0.25);
    zoom.ic.setAlpha(st.canZoom ? 1 : 0.3);
  }

  update() {
    if (!this.level.sys.isActive() && !this.level.sys.isPaused()) return;
    if (!this.level.lumi) return; // niveau en préparation
    const st = this.level.hudState();
    this.hearts.forEach((h, i) => h.setFrame(i < st.hearts ? 'full' : 'empty'));
    this.ammo.forEach((a, i) => a.setFrame(i < st.ammo ? 'on' : 'off'));
    this.coinText.setText(`${st.coins}/${st.coinTotal}`);
    this.samples.forEach((s, i) => s.setFrame(st.samples[i] ? 'on' : 'off'));
    this.timeText.setText(formatTime(st.timeMs));
    if (this.bossBar && st.boss) this.bossBar.width = 400 * Math.max(0, st.boss.hp / st.boss.max);
    this.saveWarning.setVisible(G.saveFailed);
    if (this.level.sys.isPaused()) resetTouch();
    else this.updateTouch(st);
  }
}

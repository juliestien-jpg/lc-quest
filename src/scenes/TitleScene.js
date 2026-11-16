import { G, updateSettings, slotSummaries, openSlot, eraseSlot } from '../core/state.js';
import { t, getLang, onLangChange } from '../core/i18n.js';
import { storageAvailable } from '../core/storage.js';
import { sound } from '../core/sound.js';
import { completion } from '../rules/completion.js';
import { text, button, iconButton, panel, MenuNav, grainOverlay, goTo, fullscreenButton, toggleFullscreen } from '../ui/widgets.js';
import { setupCamera } from '../core/hd.js';
import { COLORS, GAME_WIDTH, GAME_HEIGHT } from '../config.js';

export default class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    setupCamera(this);
    const width = GAME_WIDTH;
    const height = GAME_HEIGHT;
    this.cameras.main.fadeIn(300, 30, 52, 64);
    this.add.image(0, 0, 'title-bg').setOrigin(0);

    if (this.textures.exists('logo')) {
      const logo = this.add.image(width / 2, 150, 'logo').setScale(0.82);
      this.tweens.add({ targets: logo, y: 158, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    } else {
      text(this, width / 2, 150, 'LabCollector', { size: 96, color: COLORS.paper, stroke: COLORS.ink });
    }
    this.subtitle = text(this, width / 2, 268, '', { size: 34, color: COLORS.paper, stroke: COLORS.ink });

    const lumi = this.add.sprite(210, 640, 'lumi', 'idle-0').setOrigin(0.5, 1).setScale(1.6);
    lumi.play('lumi-idle');
    this.tweens.add({ targets: lumi, angle: { from: -3, to: 3 }, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.mainGroup = this.add.container(0, 0);
    this.playBtn = button(this, width / 2, 420, '', () => this.showSlots(), { icon: 'play', width: 340 });
    this.mainGroup.add(this.playBtn);

    this.langBtn = iconButton(this, width - 150, 60, 'lang', () => updateSettings({ lang: getLang() === 'fr' ? 'en' : 'fr' }));
    this.langLabel = text(this, width - 150, 108, '', { size: 18, color: COLORS.paper, stroke: COLORS.ink });
    this.soundBtn = iconButton(this, width - 70, 60, G.settings.muted ? 'sound-off' : 'sound-on', () => {
      updateSettings({ muted: !G.settings.muted });
      this.soundBtn.setIcon(G.settings.muted ? 'sound-off' : 'sound-on');
    });

    // Plein écran (mobile surtout) ; sur écran tactile, le premier toucher l'active aussi.
    this.fullBtn = fullscreenButton(this, width - 230, 60);

    this.hint = text(this, width / 2, 520, '', { size: 20, color: COLORS.paper, stroke: COLORS.ink, bold: false });
    this.version = text(this, width - 16, height - 16, 'v1.0', { size: 16, color: COLORS.paper, bold: false, origin: [1, 1] });
    if (!storageAvailable()) {
      text(this, width / 2, height - 40, t('title.storageWarning'), { size: 18, color: '#ffd166', stroke: COLORS.ink, bold: false });
    }

    this.nav = new MenuNav(this, this.mainItems());
    this.nav.focus(0, false);

    this.slotLayer = null;
    this.unlockOnce();
    this.refreshTexts();
    const off = onLangChange(() => this.refreshTexts());
    this.events.once('shutdown', off);
    grainOverlay(this);
  }

  mainItems() {
    return [this.playBtn, this.langBtn, this.soundBtn, this.fullBtn].filter(Boolean);
  }

  unlockOnce() {
    const unlock = () => {
      sound.unlock();
      sound.music('title');
    };
    this.input.once('pointerdown', unlock);
    // Sur téléphone ou tablette, le premier toucher passe aussi en plein écran (geste requis par le navigateur).
    if (this.sys.game.device.input.touch && this.fullBtn && !this.scale.isFullscreen && !G.autoFullscreenDone) {
      this.input.once('pointerup', (p, over) => {
        // Si ce premier toucher vise le bouton plein écran, c'est lui qui s'en charge.
        if (!p.wasTouch || this.scale.isFullscreen || over?.includes(this.fullBtn)) return;
        G.autoFullscreenDone = true;
        toggleFullscreen(this);
      });
    }
    this.input.keyboard.once('keydown', unlock);
    sound.music('title');
  }

  refreshTexts() {
    this.subtitle.setText(t('title.subtitle'));
    this.playBtn.setLabel(t('title.play'));
    this.langLabel.setText(getLang() === 'fr' ? 'Français' : 'English');
    this.hint.setText(t('title.hint'));
    if (this.slotLayer) this.showSlots();
  }

  showSlots() {
    const width = GAME_WIDTH;
    const height = GAME_HEIGHT;
    if (this.slotLayer) this.slotLayer.destroy();
    const layer = this.add.container(0, 0).setDepth(10);
    this.slotLayer = layer;
    this.mainGroup.setVisible(false);
    this.hint.setVisible(false);

    const shade = this.add.rectangle(0, 0, width, height, 0x1e3440, 0.55).setOrigin(0).setInteractive();
    layer.add(shade);
    layer.add(panel(this, width / 2, 470, 760, 400));
    layer.add(text(this, width / 2, 312, t('title.slots'), { size: 32 }));

    const items = [];
    slotSummaries().forEach((s, i) => {
      const y = 390 + i * 96;
      const label = s.empty
        ? t('title.slotNew', { n: s.n })
        : t('title.slotUsed', { n: s.n, percent: completion(s.save, G.worlds).percent, date: formatDate(s.save.updatedAt) });
      const b = button(this, width / 2 - 70, y, label, () => this.startSlot(s.n), { width: 500, size: 24 });
      layer.add(b);
      items.push(b);
      if (!s.empty) {
        const erase = button(this, width / 2 + 270, y, t('title.erase'), () => {
          if (erase.armed) {
            eraseSlot(s.n);
            sound.sfx('break');
            this.showSlots();
          } else {
            erase.armed = true;
            erase.setLabel(t('title.confirm'));
            this.time.delayedCall(2500, () => {
              if (erase.active) {
                erase.armed = false;
                erase.setLabel(t('title.erase'));
              }
            });
          }
        }, { width: 160, size: 20 });
        layer.add(erase);
        items.push(erase);
      }
    });
    const back = iconButton(this, width / 2 - 330, 312, 'back', () => this.hideSlots());
    layer.add(back);
    items.push(back);

    this.nav.clear();
    items.forEach((it) => this.nav.add(it));
    this.nav.onBack = () => this.hideSlots();
    this.nav.focus(0, false);
  }

  hideSlots() {
    if (this.slotLayer) this.slotLayer.destroy();
    this.slotLayer = null;
    this.mainGroup.setVisible(true);
    this.hint.setVisible(true);
    this.nav.clear();
    this.mainItems().forEach((it) => this.nav.add(it));
    this.nav.onBack = null;
    this.nav.focus(0, false);
  }

  startSlot(n) {
    openSlot(n);
    sound.unlock();
    goTo(this, G.save.seenIntro ? 'Map' : 'Intro');
  }
}

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(getLang() === 'fr' ? 'fr-FR' : 'en-GB', { day: '2-digit', month: '2-digit' });
}

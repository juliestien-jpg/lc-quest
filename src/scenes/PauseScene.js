import { G, updateSettings } from '../core/state.js';
import { t, getLang } from '../core/i18n.js';
import { sound } from '../core/sound.js';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { setupCamera } from '../core/hd.js';
import { text, button, panel, MenuNav, fullscreenButton } from '../ui/widgets.js';

export default class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  init(data) {
    this.levelId = data.levelId;
  }

  create() {
    setupCamera(this);
    const width = GAME_WIDTH;
    const height = GAME_HEIGHT;
    this.add.rectangle(0, 0, width, height, 0x1e3440, 0.6).setOrigin(0).setInteractive();
    panel(this, width / 2, height / 2, 620, 600);
    text(this, width / 2, height / 2 - 250, t('pause.title'), { size: 40 });

    const level = this.scene.get('Level');
    const y0 = height / 2 - 160;
    const items = [
      button(this, width / 2, y0, t('pause.resume'), () => this.resume(), { icon: 'play', width: 420 }),
      button(this, width / 2, y0 + 96, t('pause.restart'), () => {
        level.saveProgress();
        this.scene.stop('Hud');
        this.scene.start('Level', { levelId: this.levelId });
      }, { icon: 'restart', width: 420 }),
      button(this, width / 2, y0 + 192, t('pause.quit'), () => {
        level.saveProgress();
        this.scene.stop('Hud');
        this.scene.stop('Level');
        sound.micro(false);
        this.scene.start('World', { world: level.worldId, level: this.levelId });
      }, { icon: 'back', width: 420 }),
    ];
    const soundBtn = button(this, width / 2 - 110, y0 + 288, '', () => {
      updateSettings({ muted: !G.settings.muted });
      refresh();
    }, { width: 200, size: 22 });
    const langBtn = button(this, width / 2 + 110, y0 + 288, '', () => {
      updateSettings({ lang: getLang() === 'fr' ? 'en' : 'fr' });
      this.scene.restart({ levelId: this.levelId });
    }, { icon: 'lang', width: 200, size: 22 });
    const refresh = () => soundBtn.setLabel(G.settings.muted ? t('pause.soundOff') : t('pause.soundOn'));
    refresh();
    items.push(soundBtn, langBtn);
    const full = fullscreenButton(this, width / 2 + 250, height / 2 - 250);
    if (full) items.push(full);
    langBtn.setLabel(getLang() === 'fr' ? 'English' : 'Français');

    text(this, width / 2, y0 + 380, t(this.sys.game.device.input.touch ? 'hud.controlsTouch' : 'hud.controlsKeys'), { size: 17, bold: false, wrap: 560 });

    this.nav = new MenuNav(this, items, { onBack: () => this.resume() });
    this.nav.focus(0, false);
    this.input.keyboard.on('keydown-P', () => this.resume());
  }

  resume() {
    sound.sfx('uiBack');
    this.scene.stop();
    this.scene.resume('Level');
  }
}

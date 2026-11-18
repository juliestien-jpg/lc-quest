import { G, setSave } from '../core/state.js';
import { t } from '../core/i18n.js';
import { sound } from '../core/sound.js';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { setupCamera } from '../core/hd.js';
import { text, button, panel, MenuNav, grainOverlay, goTo } from '../ui/widgets.js';

const CARDS = ['1', '2', '3'];

export default class IntroScene extends Phaser.Scene {
  constructor() {
    super('Intro');
  }

  create() {
    setupCamera(this);
    const width = GAME_WIDTH;
    const height = GAME_HEIGHT;
    this.cameras.main.fadeIn(300, 30, 52, 64);
    this.add.image(0, 0, 'title-bg').setOrigin(0).setAlpha(0.6);
    this.add.rectangle(0, 0, width, height, 0x1e3440, 0.35).setOrigin(0);
    this.page = 0;

    this.card = this.add.image(width / 2, 270, 'story', CARDS[0]);
    panel(this, width / 2, 572, 1000, 150);
    this.caption = text(this, width / 2, 572, '', { size: 26, wrap: 940, bold: false });

    this.nextBtn = button(this, width - 220, height - 50, t('intro.next'), () => this.next(), { width: 300, height: 72, size: 26, icon: 'play' });
    this.skipBtn = button(this, 190, height - 50, t('intro.skip'), () => this.finish(), { width: 260, height: 72, size: 24 });
    this.nav = new MenuNav(this, [this.skipBtn, this.nextBtn], { onBack: () => this.finish() });
    this.nav.focus(1, false);
    this.input.on('pointerdown', (p, over) => {
      if (!over.length) this.next();
    });
    this.show();
    grainOverlay(this);
    sound.music('title');
  }

  show() {
    this.card.setFrame(CARDS[this.page]);
    this.card.setAlpha(0).setScale(0.96);
    this.tweens.add({ targets: this.card, alpha: 1, scale: 1, duration: 350, ease: 'Back.out' });
    this.caption.setText(t(`intro.${this.page + 1}`));
    this.nextBtn.setLabel(this.page === CARDS.length - 1 ? t('intro.go') : t('intro.next'));
  }

  next() {
    sound.sfx('uiMove');
    if (this.page >= CARDS.length - 1) return this.finish();
    this.page += 1;
    this.show();
  }

  finish() {
    // goTo pose lui-même `leaving` : le poser ici bloquerait la transition (intro impossible à quitter).
    if (this.leaving) return;
    setSave({ ...G.save, seenIntro: true });
    goTo(this, 'Map');
  }
}

// Fin du jeu (D12) : planches de fin, générique, puis retour à la carte.
import { G } from '../core/state.js';
import { t } from '../core/i18n.js';
import { sound } from '../core/sound.js';
import { completion } from '../rules/completion.js';
import { setupCamera } from '../core/hd.js';
import { text, button, panel, MenuNav, grainOverlay, goTo } from '../ui/widgets.js';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from '../config.js';

const CARDS = ['1', '2', '3'];

export default class EndingScene extends Phaser.Scene {
  constructor() {
    super('Ending');
  }

  create() {
    // La même instance de scène est réutilisée si l'on refait le boss final : on repart de zéro.
    this.creditsShown = false;
    this.page = 0;
    setupCamera(this);
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1e3440).setOrigin(0);
    this.loading = text(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, t('common.loading'), { size: 28, color: COLORS.paper });
    this.time.delayedCall(30, () => this.prepare());
  }

  async prepare() {
    if (!G.endingReady) {
      try {
        const mod = await import('../art/ending.js');
        mod.makeEnding(this);
        G.endingReady = true;
      } catch (err) {
        console.warn('[art] planches de fin indisponibles', err);
      }
    }
    this.loading.destroy();
    this.start();
  }

  start() {
    const W = GAME_WIDTH;
    const H = GAME_HEIGHT;
    this.cameras.main.fadeIn(400, 30, 52, 64);
    sound.music('ending');
    if (this.textures.exists('title-bg')) this.add.image(0, 0, 'title-bg').setOrigin(0).setAlpha(0.5);
    this.page = 0;
    this.card = this.add.image(W / 2, 270, 'story-end', CARDS[0]);
    panel(this, W / 2, 572, 1000, 150);
    this.caption = text(this, W / 2, 572, '', { size: 25, wrap: 940, bold: false });
    this.nextBtn = button(this, W - 220, H - 50, t('intro.next'), () => this.next(), { width: 300, height: 72, size: 26, icon: 'play' });
    this.nav = new MenuNav(this, [this.nextBtn], { onBack: () => goTo(this, 'Map', { world: 'w7' }) });
    this.nav.focus(0, false);
    this.input.on('pointerdown', (p, over) => {
      if (!over.length) this.next();
    });
    this.show();
    grainOverlay(this);
  }

  show() {
    this.card.setFrame(CARDS[this.page]).setAlpha(0).setScale(0.96);
    this.tweens.add({ targets: this.card, alpha: 1, scale: 1, duration: 400, ease: 'Back.out' });
    this.caption.setText(t(`ending.${this.page + 1}`));
  }

  next() {
    if (this.creditsShown) return;
    sound.sfx('uiMove');
    if (this.page < CARDS.length - 1) {
      this.page += 1;
      this.show();
      return;
    }
    this.credits();
  }

  credits() {
    this.creditsShown = true;
    const W = GAME_WIDTH;
    const H = GAME_HEIGHT;
    this.nav.clear();
    this.children.removeAll(true);
    this.input.removeAllListeners('pointerdown');
    this.add.rectangle(0, 0, W, H, 0x1e3440).setOrigin(0);
    if (this.textures.exists('grail')) this.add.image(W / 2, 150, 'grail').setScale(0.7);
    text(this, W / 2, 290, t('ending.title'), { size: 40, color: COLORS.paper, stroke: COLORS.ink });
    text(this, W / 2, 420, t('ending.credits'), { size: 22, color: COLORS.paper, bold: false, wrap: 980 });
    if (completion(G.save, G.worlds).percent >= 100) {
      text(this, W / 2, 545, t('ending.goldUnlocked'), { size: 22, color: '#f2b632', stroke: COLORS.ink });
    }
    const back = button(this, W / 2, H - 60, t('ending.toMap'), () => goTo(this, 'Map', { world: 'w7' }), { width: 380, height: 76, icon: 'play' });
    this.nav.add(back);
    this.nav.focus(0, false);
    sound.sfx('grail');
  }
}

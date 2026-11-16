// Fiche d'un add-on récupéré (ou du Graal), affichée après la victoire contre un boss.
import { t } from '../core/i18n.js';
import { sound } from '../core/sound.js';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { setupCamera } from '../core/hd.js';
import { text, button, panel, MenuNav, grainOverlay, goTo } from '../ui/widgets.js';

export default class AddonCardScene extends Phaser.Scene {
  constructor() {
    super('AddonCard');
  }

  init(data) {
    this.d = data;
  }

  create() {
    setupCamera(this);
    const width = GAME_WIDTH;
    const height = GAME_HEIGHT;
    const { addon, grail, worldId } = this.d;
    this.cameras.main.fadeIn(300, 30, 52, 64);
    this.add.image(0, 0, 'title-bg').setOrigin(0).setAlpha(0.7);
    this.add.rectangle(0, 0, width, height, 0x1e3440, 0.35).setOrigin(0);

    const rays = this.add.graphics({ x: width / 2, y: 250 });
    rays.fillStyle(0xfff3b0, 0.25);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      rays.fillTriangle(0, 0, Math.cos(a) * 400, Math.sin(a) * 400, Math.cos(a + 0.18) * 400, Math.sin(a + 0.18) * 400);
    }
    this.tweens.add({ targets: rays, angle: 360, duration: 30000, repeat: -1 });

    const key = grail ? 'grail' : `badge-${addon}`;
    const badge = this.add.image(width / 2, 250, key).setScale(0.2);
    this.tweens.add({ targets: badge, scale: grail ? 0.9 : 1.2, duration: 700, ease: 'Back.out' });

    panel(this, width / 2, 540, 980, 250);
    const title = grail ? t('grail.title') : t('addon.title', { name: t(`addon.${addon}.name`) });
    text(this, width / 2, 450, title, { size: 32 });
    text(this, width / 2, 530, grail ? t('grail.card') : t(`addon.${addon}.card`), { size: 22, bold: false, wrap: 900 });
    text(this, width / 2, 610, t('addon.added'), { size: 20, color: '#1e5f74' });

    // Le Graal mène à la fin du jeu ; une icône d'add-on ramène au monde.
    const cont = button(this, width / 2, height - 46, t('addon.continue'), () => (grail ? goTo(this, 'Ending') : goTo(this, 'World', { world: worldId })), {
      icon: 'play',
      width: 320,
      height: 72,
    });
    this.nav = new MenuNav(this, [cont]);
    this.nav.focus(0, false);
    grainOverlay(this);
    sound.sfx(grail ? 'grail' : 'addon');
  }
}

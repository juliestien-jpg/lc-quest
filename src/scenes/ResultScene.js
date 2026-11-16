// Écran de fin de niveau, superposé au niveau terminé.
import { G } from '../core/state.js';
import { t, formatTime } from '../core/i18n.js';
import { completion } from '../rules/completion.js';
import { levelRecord, levelKind } from '../rules/progression.js';
import { text, button, panel, MenuNav } from '../ui/widgets.js';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { setupCamera } from '../core/hd.js';
import { sound } from '../core/sound.js';

export default class ResultScene extends Phaser.Scene {
  constructor() {
    super('Result');
  }

  init(data) {
    this.d = data;
  }

  create() {
    setupCamera(this);
    const width = GAME_WIDTH;
    const height = GAME_HEIGHT;
    const { levelId, result, before, after, coinTotal } = this.d;
    const level = this.scene.get('Level');
    this.add.rectangle(0, 0, width, height, 0x1e3440, 0.55).setOrigin(0);
    const card = this.add.container(width / 2, height / 2);
    card.add(panel(this, 0, 0, 760, 600));
    card.add(text(this, 0, -250, t('result.title'), { size: 40 }));
    card.add(text(this, 0, -200, t(`level.${levelId}.name`), { size: 24, bold: false, color: '#1e5f74' }));

    const rec = levelRecord(after, levelId);
    const prev = levelRecord(before, levelId);
    const rows = [];
    const newCoins = rec.coins.length - prev.coins.length;
    rows.push(['ui-coin', null, t('result.coins', { got: rec.coins.length, total: coinTotal, added: newCoins })]);
    // Niveau normal : défis chrono et sans dégât + échantillons. Bonus : le défi, c'est de le terminer.
    const kind = levelKind(levelId, G.worlds);
    if (kind === 'level') {
      rows.push(['ui-icon', 'clock', t('result.time', { time: formatTime(result.timeMs), par: formatTime(result.parTimeMs) })]);
      rows.push(['ui-icon', 'clock', `${t('result.chrono')} : ${t(rec.chrono ? 'result.yes' : 'result.no')}`]);
      rows.push(['ui-icon', 'shield', `${t('result.noDamage')} : ${t(rec.noDamage ? 'result.yes' : 'result.no')}`]);
    } else {
      rows.push(['ui-icon', 'clock', t('result.timeOnly', { time: formatTime(result.timeMs) })]);
      rows.push(['ui-icon', 'star', `${t('result.bonus')} : ${t('result.yes')}`]);
    }
    rows.forEach(([key, frame, line], i) => {
      const y = -130 + i * 56;
      card.add(this.add.image(-300, y, key, frame || undefined).setScale(key === 'ui-icon' ? 0.55 : 0.9));
      card.add(text(this, -265, y, line, { size: 24, origin: 0, bold: false }));
    });
    if (kind === 'level') {
      card.add(text(this, -300, 100, t('result.samples'), { size: 24, origin: 0, bold: false }));
      [0, 1, 2].forEach((i) => {
        const got = rec.samples.includes(i);
        const img = this.add.image(40 + i * 56, 100, 'ui-sample', got ? 'on' : 'off');
        card.add(img);
        if (got && !prev.samples.includes(i)) this.tweens.add({ targets: img, scale: 1.3, duration: 300, yoyo: true, repeat: 2, delay: 400 + i * 150 });
      });
    }

    const pBefore = completion(before, G.worlds).percent;
    const pAfter = completion(after, G.worlds).percent;
    const pText = text(this, 0, 168, t('result.completion', { percent: pBefore }), { size: 28, color: '#1e5f74' });
    card.add(pText);
    if (pAfter > pBefore) {
      const counter = { v: pBefore };
      this.tweens.add({ targets: counter, v: pAfter, duration: 900, delay: 500, onUpdate: () => pText.setText(t('result.completion', { percent: Math.round(counter.v) })) });
    }

    if (G.saveFailed) card.add(text(this, 0, 205, t('common.saveFailed'), { size: 17, color: '#b03a2e', bold: false, wrap: 700 }));
    const cont = button(this, 150, 245, t('result.continue'), () => this.leave('World'), { icon: 'play', width: 300, height: 76 });
    const replay = button(this, -170, 245, t('result.replay'), () => this.leave('Level'), { icon: 'restart', width: 260, height: 76, size: 26 });
    card.add([replay, cont]);
    card.setScale(0.9).setAlpha(0);
    this.tweens.add({ targets: card, scale: 1, alpha: 1, duration: 300, ease: 'Back.out' });

    this.nav = new MenuNav(this, [replay, cont]);
    this.nav.focus(1, false);
    this.levelScene = level;
  }

  leave(target) {
    sound.sfx('uiSelect');
    const { levelId } = this.d;
    const worldId = this.levelScene.worldId;
    this.scene.stop('Level');
    if (target === 'Level') this.scene.start('Level', { levelId });
    else this.scene.start('World', { world: worldId });
  }
}

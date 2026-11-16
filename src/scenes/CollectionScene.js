// Collection : icônes d'add-ons récupérées, Graal, et leurs fiches.
import { G, updateSettings } from '../core/state.js';
import { t } from '../core/i18n.js';
import { completion } from '../rules/completion.js';
import { loadGoldLumi } from './BootScene.js';
import { text, button, iconButton, panel, MenuNav, grainOverlay, goTo } from '../ui/widgets.js';
import { setupCamera } from '../core/hd.js';
import { ADDON_IDS, GAME_WIDTH, GAME_HEIGHT } from '../config.js';

export default class CollectionScene extends Phaser.Scene {
  constructor() {
    super('Collection');
  }

  init(data) {
    this.from = data?.from || 'Map';
  }

  create() {
    setupCamera(this);
    const width = GAME_WIDTH;
    const height = GAME_HEIGHT;
    this.cameras.main.fadeIn(300, 30, 52, 64);
    this.add.image(0, 0, 'map-bg').setOrigin(0);
    this.add.rectangle(0, 0, width, height, 0x1e3440, 0.45).setOrigin(0);
    panel(this, width / 2, 60, 560, 84);
    text(this, width / 2, 60, t('collection.title'), { size: 32 });

    const owned = new Set(G.save.addons || []);
    const items = [];
    const slots = [...ADDON_IDS.map((id) => ({ id, have: owned.has(id) })), { id: 'grail', have: !!G.save.grail }];
    slots.forEach((slot, i) => {
      const x = 200 + (i % 4) * 290;
      const y = 220 + Math.floor(i / 4) * 200;
      const key = slot.id === 'grail' ? (slot.have ? 'grail' : 'badge-unknown') : slot.have ? `badge-${slot.id}` : 'badge-unknown';
      const c = this.add.container(x, y);
      const img = this.add.image(0, 0, key).setScale(slot.id === 'grail' && slot.have ? 0.42 : 0.8);
      c.add(img);
      c.add(text(this, 0, 82, slot.have ? (slot.id === 'grail' ? t('collection.grail') : t(`addon.${slot.id}.name`)) : '?', { size: 20, color: '#fffaf0', stroke: '#1e3440' }));
      c.setSize(150, 150).setInteractive({ useHandCursor: true });
      c.enabled = true;
      c.setFocus = (on) => {
        c.setScale(on ? 1.1 : 1);
        if (on) this.showCard(slot);
      };
      c.activate = () => this.showCard(slot);
      c.on('pointerover', () => c.emit('focusrequest'));
      c.on('pointerup', () => c.emit('focusrequest'));
      items.push(c);
    });

    panel(this, width / 2, 600, 1000, 170);
    this.cardText = text(this, width / 2, 600, '', { size: 22, wrap: 940, bold: false });

    // Lumi doré : récompense des 100 % (réglage, pas dans la sauvegarde).
    const complete = completion(G.save, G.worlds).percent >= 100;
    const goldLabel = () => (!complete ? t('collection.goldLocked') : G.settings.skin === 'gold' ? t('collection.goldOn') : t('collection.goldOff'));
    const goldBtn = button(this, width - 175, 60, goldLabel(), async () => {
      if (!complete) return;
      if (G.settings.skin === 'gold') updateSettings({ skin: 'normal' });
      else if (await loadGoldLumi(this)) updateSettings({ skin: 'gold' });
      if (goldBtn.active) goldBtn.setLabel(goldLabel()); // la scène a pu changer pendant le chargement
    }, { width: 300, height: 64, size: 18, icon: 'star' });
    goldBtn.setEnabled(complete);
    items.push(goldBtn);

    const back = iconButton(this, 70, 60, 'back', () => goTo(this, this.from));
    items.push(back);
    this.nav = new MenuNav(this, items, { onBack: () => goTo(this, this.from) });
    this.nav.focus(0, false);
    grainOverlay(this);
  }

  showCard(slot) {
    if (!slot.have) return this.cardText.setText(t('collection.unknown'));
    this.cardText.setText(slot.id === 'grail' ? t('grail.card') : t(`addon.${slot.id}.card`));
  }
}

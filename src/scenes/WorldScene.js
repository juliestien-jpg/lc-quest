import { G, worldById } from '../core/state.js';
import { getBackground, isWorldReady, ensureWorld } from '../core/artcache.js';
import { t, onLangChange, formatTime } from '../core/i18n.js';
import { sound } from '../core/sound.js';
import { isLevelUnlocked, levelRecord, levelKind } from '../rules/progression.js';
import { text, button, iconButton, panel, MenuNav, grainOverlay, goTo } from '../ui/widgets.js';
import { setupCamera } from '../core/hd.js';
import { COLORS, GAME_WIDTH, GAME_HEIGHT } from '../config.js';

const NODE_POS = [
  [210, 330],
  [420, 270],
  [640, 330],
  [860, 270],
  [1070, 330],
];

export default class WorldScene extends Phaser.Scene {
  constructor() {
    super('World');
  }

  init(data) {
    this.worldId = data?.world || 'w1';
    this.focusLevel = data?.level || null;
  }

  create() {
    setupCamera(this);
    const width = GAME_WIDTH;
    // Textures du monde (décor, ennemis, boss) créées à la demande (D12), puis on relance la scène.
    if (!isWorldReady(this.worldId)) {
      this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1e3440).setOrigin(0);
      text(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, t('common.loading'), { size: 30, color: COLORS.paper });
      this.time.delayedCall(30, async () => {
        await ensureWorld(this, this.worldId);
        this.scene.restart({ world: this.worldId, level: this.focusLevel });
      });
      return;
    }
    this.cameras.main.fadeIn(300, 30, 52, 64);
    sound.music('map');
    const world = worldById(this.worldId);
    this.world = world;
    this.drawBackground(world.theme);

    panel(this, width / 2, 60, 820, 90);
    this.header = text(this, width / 2, 60, '', { size: 32 });

    const ids = [...world.levels, world.boss, world.bonus];
    const g = this.add.graphics();
    g.lineStyle(10, 0xffffff, 0.9);
    for (let i = 0; i < NODE_POS.length - 1; i++) g.lineBetween(...NODE_POS[i], ...NODE_POS[i + 1]);
    g.lineStyle(4, 0x1e3440, 0.9);
    for (let i = 0; i < NODE_POS.length - 1; i++) g.lineBetween(...NODE_POS[i], ...NODE_POS[i + 1]);

    this.nodes = ids.map((id, i) => this.makeNode(id, i));

    this.info = this.add.container(0, 0);
    this.info.add(panel(this, width / 2, 560, 980, 230));
    this.levelName = text(this, width / 2 - 180, 482, '', { size: 30 });
    this.statLines = text(this, width / 2 - 440, 560, '', { size: 22, bold: false, origin: 0, align: 'left' });
    this.sampleIcons = [0, 1, 2].map((i) => this.add.image(width / 2 - 100 + i * 46, 530, 'ui-sample', 'off'));
    this.chronoIcon = this.add.image(width / 2 - 70, 600, 'ui-icon', 'clock').setScale(0.55);
    this.shieldIcon = this.add.image(width / 2 + 10, 600, 'ui-icon', 'shield').setScale(0.55);
    this.info.add([this.levelName, this.statLines, ...this.sampleIcons, this.chronoIcon, this.shieldIcon]);
    this.playBtn = button(this, width / 2 + 330, 600, '', () => this.play(), { width: 260, height: 80, icon: 'play' });
    this.info.add(this.playBtn);

    const back = iconButton(this, 70, 60, 'back', () => goTo(this, 'Map', { world: this.worldId }));
    this.nav = new MenuNav(this, [...this.nodes, this.playBtn, back], { onBack: () => goTo(this, 'Map', { world: this.worldId }) });
    const firstOpen = this.focusLevel ? ids.indexOf(this.focusLevel) : this.lastUnlockedIndex(ids);
    this.nav.focus(Math.max(0, firstOpen), false);

    this.refreshTexts();
    const off = onLangChange(() => this.refreshTexts());
    this.events.once('shutdown', off);
    grainOverlay(this);
  }

  drawBackground(theme) {
    const layers = getBackground(this, theme);
    if (layers.length) {
      layers.forEach((l, i) => this.add.image(-i * 90, l.y || 0, l.key).setOrigin(0));
    } else {
      this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1e5f74).setOrigin(0);
    }
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1e3440, 0.25).setOrigin(0);
  }

  /** Premier niveau ouvert et pas encore terminé ; sinon le dernier niveau ouvert. */
  lastUnlockedIndex(ids) {
    const open = ids.map((id, i) => ({ id, i })).filter(({ id }) => this.available(id) && isLevelUnlocked(G.save, id, G.worlds));
    const todo = open.find(({ id }) => !levelRecord(G.save, id).cleared && !(levelKind(id, G.worlds) === 'boss' && G.save.bosses?.[this.worldId]));
    if (todo) return todo.i;
    return open.length ? open[open.length - 1].i : 0;
  }

  available(id) {
    return this.cache.json.exists(`level-${id}`);
  }

  makeNode(id, i) {
    const kind = levelKind(id, G.worlds);
    const exists = this.available(id);
    const unlocked = exists && isLevelUnlocked(G.save, id, G.worlds);
    const rec = levelRecord(G.save, id);
    const done = kind === 'boss' ? !!G.save.bosses?.[this.worldId] : rec.cleared;
    const [x, y] = NODE_POS[i];
    const c = this.add.container(x, y);
    let frame = unlocked ? (done ? 'done' : 'open') : 'locked';
    if (unlocked && kind === 'boss' && !done) frame = 'boss';
    if (unlocked && kind === 'bonus' && !done) frame = 'bonus';
    c.add(this.add.image(0, 0, 'level-node', frame));
    const label = kind === 'level' ? `${this.worldId.slice(1)}-${i + 1}` : '';
    if (label) c.add(text(this, 0, 52, label, { size: 22, color: COLORS.paper, stroke: COLORS.ink }));
    if (!unlocked) c.add(this.add.image(28, -28, 'ui-icon', 'lock').setScale(0.5));
    c.setSize(88, 88).setInteractive({ useHandCursor: true });
    c.enabled = true;
    c.levelId = id;
    c.unlocked = unlocked;
    c.exists = exists;
    c.setFocus = (on) => {
      c.setScale(on ? 1.15 : 1);
      if (on) {
        this.selected = c;
        this.showInfo(c);
      }
    };
    c.activate = () => {
      if (this.selected !== c) return c.emit('focusrequest');
      this.play();
    };
    c.on('pointerover', () => c.emit('focusrequest'));
    c.on('pointerup', () => c.activate());
    return c;
  }

  showInfo(node) {
    const id = node.levelId;
    const kind = levelKind(id, G.worlds);
    const rec = levelRecord(G.save, id);
    this.levelName.setText(t(`level.${id}.name`));
    const showLevelStats = kind === 'level';
    this.sampleIcons.forEach((img, i) => img.setVisible(showLevelStats).setFrame(rec.samples.includes(i) ? 'on' : 'off'));
    this.chronoIcon.setVisible(showLevelStats).setAlpha(rec.chrono ? 1 : 0.3);
    this.shieldIcon.setVisible(showLevelStats).setAlpha(rec.noDamage ? 1 : 0.3);

    const quota = kind === 'boss' ? G.worlds.catalog.coinsPerBoss : kind === 'bonus' ? G.worlds.catalog.coinsPerBonus : G.worlds.catalog.coinsPerLevel;
    const lines = [];
    if (!node.exists) lines.push(t('world.soon'));
    else if (!node.unlocked) lines.push(t(kind === 'boss' ? 'world.lockedBoss' : kind === 'bonus' ? 'world.lockedBonus' : 'world.locked'));
    else {
      lines.push(t('world.coins', { got: rec.coins.length, total: quota }));
      if (kind === 'level') {
        const data = this.cache.json.get(`level-${id}`);
        lines.push(t('world.par', { time: formatTime((data?.parTimeSec || 0) * 1000) }));
        if (rec.bestTimeMs) lines.push(t('world.best', { time: formatTime(rec.bestTimeMs) }));
      }
      if (kind === 'boss') lines.push(t(G.save.bosses?.[this.worldId] ? 'world.bossDone' : 'world.bossTodo'));
    }
    this.statLines.setText(lines.join('\n'));
    this.playBtn.setEnabled(node.unlocked);
  }

  play() {
    const node = this.selected;
    if (!node || !node.unlocked) {
      sound.sfx('uiBack');
      return;
    }
    goTo(this, 'Level', { levelId: node.levelId });
  }

  refreshTexts() {
    const n = Number(this.worldId.slice(1));
    this.header.setText(`${t('map.world', { n })} — ${t(`world.${this.worldId}.name`)}`);
    this.playBtn.setLabel(t('world.play'));
    if (this.selected) this.showInfo(this.selected);
  }
}

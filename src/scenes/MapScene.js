import { G } from '../core/state.js';
import { t, onLangChange } from '../core/i18n.js';
import { sound } from '../core/sound.js';
import { completion } from '../rules/completion.js';
import { isWorldUnlocked, worldRequirement, worldProgress, totalCoins } from '../rules/progression.js';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { setupCamera } from '../core/hd.js';
import { text, iconButton, panel, MenuNav, grainOverlay, goTo } from '../ui/widgets.js';

export default class MapScene extends Phaser.Scene {
  constructor() {
    super('Map');
  }

  init(data) {
    this.focusWorld = data?.world || 'w1';
  }

  create() {
    setupCamera(this);
    const width = GAME_WIDTH;
    this.cameras.main.fadeIn(300, 30, 52, 64);
    sound.music('map');
    this.add.image(0, 0, 'map-bg').setOrigin(0);

    const worlds = G.worlds.worlds;
    this.drawPath(worlds);

    panel(this, width / 2, 52, 700, 84);
    this.titleText = text(this, width / 2 - 140, 52, '', { size: 30 });
    this.add.image(width / 2 + 150, 52, 'ui-coin');
    this.coinText = text(this, width / 2 + 178, 52, '', { size: 26, origin: 0 });
    this.percentText = text(this, width / 2 + 290, 52, '', { size: 26, color: '#1e5f74', origin: 0 });

    this.nodes = worlds.map((w, i) => this.makeNode(w, i));

    this.infoPanel = panel(this, width / 2, 650, 900, 110);
    this.infoTitle = text(this, width / 2, 625, '', { size: 28 });
    this.infoLine = text(this, width / 2, 668, '', { size: 20, bold: false, wrap: 860 });

    this.lumi = this.add.sprite(0, 0, 'lumi', 'idle-0').setOrigin(0.5, 1).setScale(0.6).setDepth(5);
    this.lumi.play('lumi-idle');

    const collection = iconButton(this, 70, 52, 'book', () => goTo(this, 'Collection', { from: 'Map' }));
    const back = iconButton(this, width - 70, 52, 'back', () => goTo(this, 'Title'));
    this.nav = new MenuNav(this, [...this.nodes, collection, back], { onBack: () => goTo(this, 'Title') });
    const start = Math.max(0, worlds.findIndex((w) => w.id === this.focusWorld));
    this.nav.focus(start, false);
    this.placeLumi(start, false);

    this.refreshTexts();
    const off = onLangChange(() => this.refreshTexts());
    this.events.once('shutdown', off);
    grainOverlay(this);
  }

  drawPath(worlds) {
    const g = this.add.graphics();
    const pts = worlds.map((w) => new Phaser.Math.Vector2(w.map.x, w.map.y));
    for (const [w, color] of [[14, 0xffffff], [6, 0x1e3440]]) {
      g.lineStyle(w, color, 1);
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const len = a.distance(b);
        const steps = Math.floor(len / 26);
        for (let s = 0; s < steps; s += 2) {
          const p1 = a.clone().lerp(b, s / steps);
          const p2 = a.clone().lerp(b, Math.min(1, (s + 1) / steps));
          g.lineBetween(p1.x, p1.y, p2.x, p2.y);
        }
      }
    }
  }

  makeNode(world, index) {
    const unlocked = isWorldUnlocked(G.save, world.id, G.worlds);
    const done = !!G.save.bosses?.[world.id];
    const c = this.add.container(world.map.x, world.map.y);
    const base = this.add.image(0, 0, 'map-node', done ? 'done' : unlocked ? 'open' : 'locked');
    const icon = this.add.image(0, -4, 'world-icon', world.id).setAlpha(unlocked ? 1 : 0.45);
    c.add([base, icon]);
    if (!unlocked) c.add(this.add.image(34, 34, 'ui-icon', 'lock').setScale(0.55));
    if (done) c.add(this.add.image(36, -36, 'ui-icon', 'check').setScale(0.55));
    c.setSize(120, 120).setInteractive({ useHandCursor: true });
    c.world = world;
    c.unlocked = unlocked;
    c.enabled = true;
    c.setFocus = (on) => {
      c.setScale(on ? 1.12 : 1);
      if (on) {
        this.selected = index;
        this.placeLumi(index, true);
        this.showInfo(world, unlocked);
      }
    };
    c.activate = () => {
      if (!unlocked) {
        sound.sfx('uiBack');
        this.tweens.add({ targets: c, x: world.map.x + 6, duration: 50, yoyo: true, repeat: 3 });
        return;
      }
      sound.sfx('uiSelect');
      goTo(this, 'World', { world: world.id });
    };
    c.on('pointerover', () => c.emit('focusrequest'));
    c.on('pointerup', () => {
      if (this.selected === index) c.activate();
      else c.emit('focusrequest');
    });
    return c;
  }

  placeLumi(index, animate) {
    const w = G.worlds.worlds[index];
    const x = w.map.x + 54;
    const y = w.map.y + 10;
    this.tweens.killTweensOf(this.lumi);
    if (animate) this.tweens.add({ targets: this.lumi, x, y, duration: 260, ease: 'Sine.inOut' });
    else this.lumi.setPosition(x, y);
    this.lumi.setFlipX(x < this.lumi.x);
  }

  showInfo(world, unlocked) {
    const n = Number(world.id.slice(1));
    this.infoTitle.setText(`${t('map.world', { n })} — ${t(`world.${world.id}.name`)}`);
    if (unlocked) {
      const p = worldProgress(G.save, world.id, G.worlds);
      this.infoLine.setText(
        t('map.progress', {
          levels: p.levelsCleared,
          levelsTotal: p.levelsTotal,
          samples: p.samples.got,
          samplesTotal: p.samples.total,
          coins: p.coins.got,
          coinsTotal: p.coins.total,
        }),
      );
      return;
    }
    const req = worldRequirement(world.id, G.worlds);
    const parts = [];
    if (req.coins) parts.push(t('map.reqCoins', { coins: req.coins }));
    if (req.boss) parts.push(t('map.reqBoss', { n: Number(req.boss.slice(1)) }));
    if (req.addons) parts.push(t('map.reqAddons', { n: req.addons }));
    let line = t('map.requires', { list: parts.join(t('map.and')) });
    if (!world.playable) line += `  ·  ${t('map.soon')}`;
    this.infoLine.setText(line);
  }

  refreshTexts() {
    this.titleText.setText(t('map.title'));
    this.coinText.setText(String(totalCoins(G.save, G.worlds)));
    this.percentText.setText(t('map.completion', { percent: completion(G.save, G.worlds).percent }));
    const w = G.worlds.worlds[this.selected ?? 0];
    this.showInfo(w, isWorldUnlocked(G.save, w.id, G.worlds));
  }
}

// Scène de jeu : niveaux normaux, bonus et arènes de boss (format D2).
import { G, setSave } from '../core/state.js';
import { sound } from '../core/sound.js';
import { Controls, resetTouch } from '../core/input.js';
import { getBackground, getTerrain, isWorldReady, ensureWorld } from '../core/artcache.js';
import { t } from '../core/i18n.js';
import { text } from '../ui/widgets.js';
import { setupCamera } from '../core/hd.js';
import { Boss } from '../entities/Boss.js';
import { Lumi } from '../entities/Lumi.js';
import { createEnemy, glowsInDark } from '../entities/enemies.js';
import { Thermo } from '../entities/Thermo.js';
import { Objectif } from '../entities/Objectif.js';
import { applyLevelResult, applyBossResult } from '../rules/levelResult.js';
import { levelRecord } from '../rules/progression.js';
import { completion } from '../rules/completion.js';
import { DEPTH, TILE, GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { RENDER_SCALE, fixedX, fixedY } from '../core/hd.js';

const LAYERS = ['normal', 'micro'];
// Cases pleines (D2, D12) : sol, plaques, fragiles, glace, convoyeurs, portes, agenda, tremplins, piles de dossiers.
const SOLID = new Set(['#', 'h', 'x', 'i', '<', '>', 'D', '1', '2', 't', 'c']);
const GROUND = new Set([...SOLID, '=']);
const TILE_SOLID = 0;
const TILE_ONEWAY = 1;
// Profondeurs à l'intérieur du calque d'une couche : voile des chambres noires, puis ce qui brille au travers.
const DEPTH_DARK = DEPTH.enemies + 5;
const DEPTH_GLOW = DEPTH.enemies + 6;
// Thermo et Objectif ont leur propre classe ; les autres boss utilisent le moteur générique (D12).
const BOSSES = { thermo: Thermo, objectif: Objectif, congelo: Boss, automate: Boss, sequenceur: Boss, plante: Boss, desordre: Boss };

/** Position (coin haut gauche) d'une plateforme mobile à l'instant t (ms d'horloge des plateformes). */
function bandTarget(b, t) {
  if (b.axis === 'circle') {
    // Centrifugeuse : la plateforme (centrée sur son point) tourne autour du moyeu.
    const a = (t / b.period) * Math.PI * 2;
    return { x: b.cx + Math.cos(a) * b.range - TILE, y: b.cy + Math.sin(a) * b.range - 16 };
  }
  const p = (1 - Math.cos((t / b.period) * Math.PI * 2)) / 2;
  return { x: b.axis === 'x' ? b.startX + b.range * p : b.startX, y: b.axis === 'y' ? b.startY - b.range * p : b.startY };
}

export default class LevelScene extends Phaser.Scene {
  constructor() {
    super('Level');
  }

  init(data) {
    this.levelId = data.levelId;
  }

  create() {
    const level = this.cache.json.get(`level-${this.levelId}`);
    // Textures du monde créées à la demande (D12) : on les prépare puis on relance la scène.
    if (!isWorldReady(level.world)) {
      this.lumi = null;
      this.prepareWorld(level.world);
      return;
    }
    this.level = level;
    this.kind = level.type;
    this.worldId = level.world;
    const bal = G.balance;
    this.bal = bal;
    this.physics.world.gravity.y = bal.gravity;

    this.grids = {
      normal: level.normal,
      micro: level.micro && level.micro.length ? level.micro : level.normal.map((r) => '.'.repeat(r.length)),
    };
    this.rows = level.normal.length;
    this.cols = level.normal[0].length;
    this.W = this.cols * TILE;
    this.H = this.rows * TILE;
    this.physics.world.setBounds(0, -TILE * 6, this.W, this.H + TILE * 12);
    this.physics.world.setBoundsCollision(true, true, false, false);

    this.elapsed = 0;
    this.bandClock = 0; // temps des plateformes mobiles : avance au pas de la physique (driveBands)
    this.ended = false;
    this.switching = false;
    this.respawning = false;
    this.layer = 'normal';
    this.damageTaken = false;
    this.record = levelRecord(G.save, this.levelId);
    this.knownCoins = new Set(this.record.coins);
    this.knownSamples = new Set(this.record.samples);
    this.runCoins = new Set();
    this.runSamples = new Set();
    this.broken = new Set();
    this.hotState = 'cold';
    this.hotplateManual = this.kind === 'boss';
    this.checkpoints = [];
    this.coinCount = 0;
    this.sampleCount = 0;
    // La même instance de scène sert pour tous les niveaux : rien ne doit survivre d'un niveau à l'autre.
    this.boss = null;
    this.bossType = null;
    this.goal = null;
    this.pauseRequested = false;
    this.openDoors = new Set();
    this.crumbled = new Set();
    this.agendaSlot = 1;
    this.agendaWarned = false;
    this.conveyorDir = 0;

    this.ensureCollisionTexture();
    this.createFx();
    this.bgs = { normal: this.makeBackground(level.theme), micro: this.makeBackground(level.microTheme || `micro-${level.theme}`) };

    this.L = {};
    let coinId = 0;
    let sampleId = 0;
    for (const name of LAYERS) {
      const L = this.makeLayer(name, name === 'normal' ? level.theme : level.microTheme || `micro-${level.theme}`);
      this.L[name] = L;
      const grid = this.grids[name];
      for (let row = 0; row < grid.length; row++) {
        for (let col = 0; col < grid[row].length; col++) {
          const ch = grid[row][col];
          if (ch === 'o') this.addCoin(L, col, row, coinId++);
          else if (ch === 'S') this.addSample(L, col, row, sampleId++);
          else this.addCell(L, ch, col, row);
        }
      }
    }
    this.coinTotal = coinId;
    this.sampleTotal = sampleId;

    const start = this.findChar('normal', 'P') || { col: 2, row: this.rows - 2 };
    this.respawnPoint = this.cellFoot(start.col, start.row);
    // Lumi doré : seulement si la partie en cours est à 100 % (le choix est un réglage, partagé entre parties).
    const gold = G.settings.skin === 'gold' && G.goldReady && completion(G.save, G.worlds).percent >= 100;
    this.lumi = new Lumi(this, this.respawnPoint.x, this.respawnPoint.y, bal, { texture: gold ? 'lumi-gold' : 'lumi' });
    this.lumiLevel = this.levelId;
    this.lamelles = this.physics.add.group({ allowGravity: false });
    this.tubes = this.physics.add.group();
    for (const name of LAYERS) this.makeColliders(this.L[name]);

    if (this.kind === 'boss') this.createBoss();

    // Chambres noires (D11) : voile sombre percé d'un halo autour de Lumi, dans la couche normale.
    this.darkRanges = Array.isArray(level.dark) ? level.dark : [];
    this.darkness = null;
    this.inDark = false;
    if (this.darkRanges.length) {
      this.ensureDarknessTexture();
      this.darkness = this.add.image(this.lumi.x, this.lumi.y, 'darkness').setScale(8).setAlpha(0).setDepth(DEPTH_DARK);
      this.L.normal.display.add(this.darkness);
    }

    // Cache d'oculaire élargi et adouci : il évoque le microscope sans masquer le jeu sur les bords.
    this.vignette = this.add
      .image(fixedX(GAME_WIDTH / 2), fixedY(GAME_HEIGHT / 2), 'vignette-micro')
      .setScrollFactor(0)
      .setScale(1.75)
      .setAlpha(0.6)
      .setDepth(DEPTH.vignette)
      .setVisible(false);
    // (Pas de calque plein écran supplémentaire ici : le voile est appliqué en teinte sur les fonds,
    // et le grain est déjà dans les dessins. Chaque calque plein écran coûte cher en HD.)
    this.zoomHint = this.add.image(0, 0, 'ui-icon', 'zoom').setScale(0.55).setDepth(DEPTH.fx).setVisible(false);

    const cam = this.cameras.main;
    cam.setZoom(RENDER_SCALE);
    cam.setBounds(0, Math.min(0, this.H - GAME_HEIGHT), this.W, Math.max(this.H, GAME_HEIGHT));
    cam.startFollow(this.lumi.sprite, true, 0.14, 0.14, 0, 40);
    cam.setDeadzone(140, 90);
    cam.fadeIn(300, 30, 52, 64);

    this.applyLayer('normal');
    // Plateformes mobiles pilotées à chaque pas de la physique, pas à chaque image : la physique fait
    // 0 pas par image à 144 Hz mais 2 ou 3 quand l'image ralentit, et une vitesse prévue pour un seul pas
    // faisait alors dépasser la cible, de plus en plus loin (ascenseurs affolés sur ordinateur).
    // L'écouteur disparaît avec le monde physique à l'arrêt de la scène.
    this.physics.world.on('worldstep', (delta) => {
      this.bandClock += delta * 1000;
      this.driveBands(delta * 1000);
    });
    this.controls = new Controls(this);
    resetTouch();
    this.scene.stop('Hud');
    this.scene.launch('Hud', { level: this });

    sound.music(level.music || this.worldId);
    sound.micro(false);

    this.onBlur = () => this.openPause();
    this.game.events.on(Phaser.Core.Events.BLUR, this.onBlur);
    this.events.once('shutdown', () => {
      this.game.events.off(Phaser.Core.Events.BLUR, this.onBlur);
      sound.micro(false);
    });
    // Téléphone passé en portrait : l'écran « Tourne ton appareil » couvre le jeu ; on met en pause
    // et on relâche les boutons tactiles (un doigt posé ne recevrait jamais son « pointerup »).
    const portrait = window.matchMedia?.('(orientation: portrait) and (pointer: coarse)');
    const onOrientation = (e) => {
      if (!e.matches) return;
      resetTouch();
      this.openPause();
    };
    portrait?.addEventListener?.('change', onOrientation);
    this.events.once('shutdown', () => portrait?.removeEventListener?.('change', onOrientation));
    const onResume = () => {
      resetTouch();
      this.controls.update();
    };
    this.events.on('resume', onResume);
    this.events.once('shutdown', () => this.events.off('resume', onResume));
  }

  // ---------------------------------------------------------------- construction

  prepareWorld(worldId) {
    this.scene.stop('Hud'); // le HUD du niveau précédent lirait un Lumi qui n'existe pas encore
    setupCamera(this);
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1e3440).setOrigin(0);
    text(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, t('common.loading'), { size: 30, color: '#fffaf0' });
    // Laisse une image s'afficher avant le travail de dessin.
    this.time.delayedCall(30, async () => {
      await ensureWorld(this, worldId);
      this.scene.restart({ levelId: this.levelId });
    });
  }

  /** Voile des chambres noires : texture douce basse résolution, agrandie 8× (dégradé, donc sans perte visible). */
  ensureDarknessTexture() {
    if (this.textures.exists('darkness')) return;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(6, 10, 18, 0.94)';
    ctx.fillRect(0, 0, 256, 256);
    ctx.globalCompositeOperation = 'destination-out';
    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 40);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.5, 'rgba(0,0,0,0.8)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(128, 128, 40, 0, Math.PI * 2);
    ctx.fill();
    this.textures.addCanvas('darkness', c);
  }

  updateDarkness(delta) {
    if (!this.darkness) return;
    const col = Math.floor(this.lumi.x / TILE);
    const dark = this.layer === 'normal' && this.darkRanges.some(([a, b]) => col >= a && col <= b);
    if (dark && !this.inDark) sound.sfx('darkIn');
    this.inDark = dark;
    const target = dark ? 1 : 0;
    this.darkness.alpha += (target - this.darkness.alpha) * Math.min(1, delta / 250);
    this.darkness.setPosition(this.lumi.x, this.lumi.y - 50);
  }

  ensureCollisionTexture() {
    if (this.textures.exists('collision-tiles')) return;
    const c = document.createElement('canvas');
    c.width = TILE * 2;
    c.height = TILE;
    this.textures.addCanvas('collision-tiles', c);
  }

  createFx() {
    const has = (f) => this.textures.get('fx').has(f);
    const confettiFrames = ['confetti-0', 'confetti-1', 'confetti-2', 'confetti-3'].filter(has);
    this.fxConfetti = this.add.particles(0, 0, 'fx', {
      frame: confettiFrames.length ? confettiFrames : undefined,
      speed: { min: 140, max: 340 },
      angle: { min: 200, max: 340 },
      gravityY: 900,
      lifespan: 900,
      rotate: { min: 0, max: 360 },
      scale: { start: 1, end: 0.5 },
      emitting: false,
    }).setDepth(DEPTH.fx);
    this.fxDust = this.add.particles(0, 0, 'fx', {
      frame: 'dust',
      speed: { min: 30, max: 90 },
      angle: { min: 180, max: 360 },
      lifespan: 380,
      scale: { start: 0.9, end: 0.2 },
      alpha: { start: 0.8, end: 0 },
      emitting: false,
    }).setDepth(DEPTH.fx);
    this.fxSpark = this.add.particles(0, 0, 'fx', {
      frame: 'spark',
      speed: { min: 80, max: 220 },
      lifespan: 300,
      scale: { start: 1, end: 0 },
      emitting: false,
    }).setDepth(DEPTH.fx);
    this.fxSteam = this.add.particles(0, 0, 'fx', {
      frame: 'steam',
      speedY: { min: -120, max: -60 },
      speedX: { min: -20, max: 20 },
      lifespan: 700,
      scale: { start: 0.6, end: 1.4 },
      alpha: { start: 0.7, end: 0 },
      emitting: false,
    }).setDepth(DEPTH.fx);
  }

  confetti(x, y, n = 14) {
    this.fxConfetti.explode(n, x, y);
  }

  dust(x, y) {
    this.fxDust.explode(6, x, y - 4);
  }

  spark(x, y) {
    this.fxSpark.explode(6, x, y);
  }

  steam(x, y) {
    this.fxSteam.explode(3, x, y);
  }

  /** Plans de fond fixes à l'écran : deux copies côte à côte par plan, décalées pour la parallaxe. */
  makeBackground(theme) {
    const layers = getBackground(this, theme);
    if (!layers.length) {
      const color = theme.startsWith('micro') ? 0x2f4a3a : 0x1e5f74;
      const rect = this.add.rectangle(fixedX(0), fixedY(0), GAME_WIDTH, GAME_HEIGHT, color).setOrigin(0).setScrollFactor(0).setDepth(DEPTH.bg);
      return [{ sprites: [rect], factor: 0, width: 0 }];
    }
    return layers.map((l, i) => {
      // Teinte légèrement assombrie : détache le plan de jeu du décor sans calque supplémentaire.
      const make = (dx) => this.add.image(fixedX(dx), fixedY(l.y || 0), l.key).setOrigin(0).setScrollFactor(0).setDepth(DEPTH.bg + i).setTint(0xd6dbe0);
      const width = this.textures.getFrame(l.key).width;
      return { sprites: [make(0), make(width)], factor: l.scrollFactor ?? 0.2, width };
    });
  }

  scrollBackgrounds() {
    const left = this.cameras.main.worldView.x;
    for (const n of LAYERS) {
      for (const bg of this.bgs[n]) {
        if (!bg.width || !bg.factor) continue;
        const off = -((((left * bg.factor) % bg.width) + bg.width) % bg.width);
        bg.sprites[0].x = fixedX(off);
        bg.sprites[1].x = fixedX(off + bg.width);
      }
    }
  }

  makeLayer(name, theme) {
    const display = this.add.layer().setDepth(DEPTH.terrain);
    // Calque devant Lumi (eau) : on voit Lumi immergé à travers.
    const front = this.add.layer().setDepth(DEPTH.player + 5);
    const L = {
      name,
      display,
      front,
      colliders: [],
      enemies: [],
      bands: [],
      hotplates: [],
      zones: [],
      vents: [],
      agenda: [],
      doors: [],
      crumbles: [],
      readers: this.physics.add.staticGroup(),
      statics: this.physics.add.staticGroup(),
      spikes: this.physics.add.staticGroup(),
      coins: this.physics.add.staticGroup(),
      samples: this.physics.add.staticGroup(),
      hearts: this.physics.add.staticGroup(),
      groundEnemies: this.physics.add.group(),
      floatEnemies: this.physics.add.group({ allowGravity: false }),
      // frictionX 1 : Arcade reporte alors sur Lumi posé dessus le déplacement horizontal de chaque pas
      // (plateformes H, centrifugeuse). Un groupe physique remet la friction à 0 par défaut, et Lumi glissait.
      bandGroup: this.physics.add.group({ allowGravity: false, immovable: true, frictionX: 1 }),
    };
    const grid = this.grids[name];

    // Terrain visible (art) ou repli en rectangles
    const chunks = getTerrain(this, grid, theme, `terrain-${this.levelId}-${name}`, this.levelId);
    if (chunks.length) {
      chunks.forEach((c) => display.add(this.add.image(c.x, c.y, c.key).setOrigin(0).setDepth(DEPTH.terrain)));
    } else {
      const g = this.add.graphics().setDepth(DEPTH.terrain);
      const fill = name === 'micro' ? 0x7bbf8a : 0xe9eef0;
      grid.forEach((row, r) => {
        for (let c = 0; c < row.length; c++) {
          if (row[c] === '#') g.fillStyle(fill, 1).fillRect(c * TILE, r * TILE, TILE, TILE).lineStyle(2, 0xffffff, 1).strokeRect(c * TILE, r * TILE, TILE, TILE);
          if (row[c] === '=') g.fillStyle(0xf28fad, 1).fillRect(c * TILE, r * TILE, TILE, TILE / 3);
          if (row[c] === '~') g.fillStyle(0xffffff, 0.35).fillRect(c * TILE, r * TILE, TILE, TILE / 3);
        }
      });
      display.add(g);
    }

    // Collision invisible par tuiles : # et glace pleins, = traversable par dessous
    const data = grid.map((row) => [...row].map((ch) => (ch === '#' || ch === 'i' ? TILE_SOLID : ch === '=' ? TILE_ONEWAY : -1)));
    const map = this.make.tilemap({ data, tileWidth: TILE, tileHeight: TILE });
    const tiles = map.addTilesetImage('collision', 'collision-tiles', TILE, TILE, 0, 0);
    const tl = map.createLayer(0, tiles, 0, 0);
    tl.setVisible(false);
    tl.setCollision([TILE_SOLID, TILE_ONEWAY]);
    tl.forEachTile((t) => {
      if (t.index === TILE_ONEWAY) t.setCollision(false, false, true, false, false);
    });
    L.tileLayer = tl;
    return L;
  }

  cellFoot(col, row) {
    return { x: col * TILE + TILE / 2, y: (row + 1) * TILE };
  }

  addCoin(L, col, row, id) {
    const x = col * TILE + TILE / 2;
    const y = row * TILE + TILE / 2;
    const coin = L.coins.create(x, y, 'coin', 'coin-0');
    coin.coinId = id;
    coin.ghost = this.knownCoins.has(id);
    if (coin.ghost) coin.setAlpha(0.35);
    coin.play({ key: 'coin-spin', startFrame: id % 6 });
    L.display.add(coin.setDepth(DEPTH.objects));
  }

  addSample(L, col, row, id) {
    const x = col * TILE + TILE / 2;
    const y = row * TILE + TILE / 2;
    const s = L.samples.create(x, y, 'sample', 'sample-0');
    s.sampleId = id;
    s.ghost = this.knownSamples.has(id);
    if (s.ghost) s.setAlpha(0.4);
    s.play('sample-glow');
    this.tweens.add({ targets: s, y: y - 6, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    // Au-dessus du voile des chambres noires : les échantillons brillent dans le noir.
    L.display.add(s.setDepth(DEPTH_GLOW));
  }

  addCell(L, ch, col, row) {
    const x0 = col * TILE;
    const y0 = row * TILE;
    const foot = this.cellFoot(col, row);
    switch (ch) {
      case '^': {
        L.display.add(this.add.image(x0, y0, 'spikes').setOrigin(0).setDepth(DEPTH.objects));
        const z = this.add.zone(x0 + TILE / 2, y0 + 48, 52, 26);
        this.physics.add.existing(z, true);
        L.spikes.add(z);
        break;
      }
      case 'h': {
        const p = L.statics.create(x0, y0, 'hotplate', 'cold').setOrigin(0).refreshBody();
        p.kind = 'hotplate';
        p.state = 'cold';
        L.hotplates.push(p);
        L.display.add(p.setDepth(DEPTH.objects));
        break;
      }
      case 'x': {
        const f = L.statics.create(x0, y0, 'fragile').setOrigin(0).refreshBody();
        f.kind = 'fragile';
        f.cell = `${L.name}:${col},${row}`;
        L.display.add(f.setDepth(DEPTH.objects));
        break;
      }
      case '<':
      case '>': {
        const c = L.statics.create(x0, y0, 'conveyor', 'run-0').setOrigin(0).refreshBody();
        c.kind = 'conveyor';
        c.dir = ch === '>' ? 1 : -1;
        c.setFlipX(c.dir < 0);
        c.play('conveyor-run');
        L.display.add(c.setDepth(DEPTH.objects));
        break;
      }
      case 'D': {
        const d = L.statics.create(x0, y0, 'door', 'closed').setOrigin(0).refreshBody();
        d.kind = 'door';
        d.col = col;
        d.cell = `${L.name}:${col},${row}`;
        L.doors.push(d);
        L.display.add(d.setDepth(DEPTH.objects));
        break;
      }
      case 'R': {
        const r = L.readers.create(x0 + TILE / 2, y0 + TILE / 2, 'reader', 'off');
        r.col = col;
        r.layerName = L.name;
        L.display.add(r.setDepth(DEPTH.objects));
        break;
      }
      case '1':
      case '2': {
        const a = L.statics.create(x0, y0, 'agenda', `slot${ch}`).setOrigin(0).refreshBody();
        a.kind = 'agenda';
        a.slot = Number(ch);
        L.agenda.push(a);
        L.display.add(a.setDepth(DEPTH.objects));
        break;
      }
      case 't': {
        const tr = L.statics.create(x0, y0, 'tramp', 'idle').setOrigin(0).refreshBody();
        tr.kind = 'tramp';
        L.display.add(tr.setDepth(DEPTH.objects));
        break;
      }
      case 'c': {
        const cr = L.statics.create(x0, y0, 'crumble', 'idle').setOrigin(0).refreshBody();
        cr.kind = 'crumble';
        cr.cell = `${L.name}:${col},${row}`;
        cr.homeY = y0;
        L.crumbles.push(cr);
        L.display.add(cr.setDepth(DEPTH.objects));
        break;
      }
      case 'w': {
        const surface = this.grids[L.name][row - 1]?.[col] !== 'w';
        const water = this.add.sprite(x0, y0, 'water', surface ? 'surface-0' : 'body').setOrigin(0).setAlpha(0.85);
        if (surface) water.play({ key: 'water-surface', startFrame: col % 2 });
        L.front.add(water);
        break;
      }
      case 'v': {
        const grid = this.grids[L.name];
        let top = row;
        for (let k = 1; k <= this.bal.vent.maxCells && row - k >= 0 && !SOLID.has(grid[row - k][col]); k++) top = row - k;
        const vent = this.add.sprite(foot.x, foot.y, 'vent', 'vent-0').setOrigin(0.5, 1).setDepth(DEPTH.objects);
        vent.play('vent-blow');
        L.display.add(vent);
        const heightPx = (row + 1 - top) * TILE;
        const mist = this.add.particles(foot.x, foot.y - 8, 'fx', {
          frame: 'steam',
          x: { min: -18, max: 18 },
          speedY: { min: -240, max: -180 },
          lifespan: Math.round((heightPx / 210) * 1000),
          frequency: 140,
          scale: { start: 0.5, end: 1.3 },
          alpha: { start: 0.45, end: 0 },
        }).setDepth(DEPTH.objects - 1);
        L.display.add(mist);
        L.vents.push({ x: foot.x, top: top * TILE, bottom: (row + 1) * TILE });
        break;
      }
      case 'O': {
        const key = `${col},${row}`;
        const cfg = { ...this.bal.rotor, ...(this.level.platforms?.[key] || {}) };
        const cx = x0 + TILE / 2;
        const cy = y0 + TILE / 2;
        const hub = this.add.circle(cx, cy, 10, 0xfffaf0).setStrokeStyle(3, 0x1e3440).setDepth(DEPTH.objects - 1);
        L.display.add(hub);
        const b = this.physics.add.image(cx - TILE + cfg.rangeTiles * TILE, cy - 16, 'rotor').setOrigin(0).setDepth(DEPTH.objects);
        L.bandGroup.add(b);
        b.body.setAllowGravity(false);
        b.body.setImmovable(true);
        b.body.checkCollision.down = false;
        b.body.checkCollision.left = false;
        b.body.checkCollision.right = false;
        b.axis = 'circle';
        b.cx = cx;
        b.cy = cy;
        b.range = cfg.rangeTiles * TILE;
        b.period = cfg.periodSec * 1000;
        L.bands.push(b);
        L.display.add(b);
        break;
      }
      case 'Z': {
        const z = this.add.sprite(foot.x, foot.y, 'zone', 'zone-0').setOrigin(0.5, 1).setDepth(DEPTH.objects);
        z.play('zone-glow');
        L.display.add(z);
        L.zones.push(foot);
        break;
      }
      case 'C': {
        const c = this.add.sprite(foot.x, foot.y, 'checkpoint', 'off').setOrigin(0.5, 1).setDepth(DEPTH.objects);
        L.display.add(c);
        this.checkpoints.push({ x: foot.x, y: foot.y, sprite: c, on: false });
        break;
      }
      case 'F': {
        const g = this.add.image(foot.x, foot.y, 'goal').setOrigin(0.5, 1).setDepth(DEPTH.objects);
        L.display.add(g);
        this.goal = foot;
        break;
      }
      case '+': {
        const h = L.hearts.create(foot.x, y0 + TILE / 2, 'heart', 'full');
        this.tweens.add({ targets: h, scale: 1.12, duration: 600, yoyo: true, repeat: -1 });
        L.display.add(h.setDepth(DEPTH.objects));
        break;
      }
      case 'M':
      case 'H': {
        const key = `${col},${row}`;
        const cfg = { ...this.bal.platforms[ch], ...(this.level.platforms?.[key] || {}) };
        const b = this.physics.add.image(x0, y0, 'band').setOrigin(0).setDepth(DEPTH.objects);
        L.bandGroup.add(b);
        b.body.setAllowGravity(false);
        b.body.setImmovable(true);
        b.body.checkCollision.down = false;
        b.body.checkCollision.left = false;
        b.body.checkCollision.right = false;
        b.axis = ch === 'M' ? 'y' : 'x';
        b.startX = x0;
        b.startY = y0;
        b.range = cfg.rangeTiles * TILE;
        b.period = cfg.periodSec * 1000;
        L.bands.push(b);
        L.display.add(b);
        break;
      }
      case 'a':
      case 'b':
      case 'p': {
        const pos = ch === 'a' ? foot : { x: foot.x, y: y0 + TILE / 2 };
        this.addEnemy(L, ch, pos.x, pos.y);
        break;
      }
      default:
    }
  }

  addEnemy(L, ch, x, y) {
    const e = createEnemy(this, ch, x, y, L.name, this.bal, this.level.theme);
    if (!e) return null;
    if (glowsInDark(e)) e.sprite.setDepth(DEPTH_GLOW);
    (e.kind === 'floater' ? L.floatEnemies : L.groundEnemies).add(e.sprite);
    if (e.kind === 'floater') e.sprite.body.setAllowGravity(false);
    L.enemies.push(e);
    L.display.add(e.sprite);
    if (this.L[this.layer] && L.name !== this.layer) e.setActive(false);
    return e;
  }

  /** Utilisé par le boss pour faire apparaître des ennemis dans l'arène. */
  spawnEnemy(ch, x, y) {
    return this.addEnemy(this.L.normal, ch, x, y);
  }

  oneWayFilter(sprite, tile) {
    if (tile.index !== TILE_ONEWAY) return true;
    const b = sprite.body;
    return b.velocity.y >= 0 && b.prev.y + b.height <= tile.pixelY + 4;
  }

  makeColliders(L) {
    const lumi = this.lumi.sprite;
    const P = this.physics.add;
    const oneWay = (s, t) => this.oneWayFilter(s, t);
    L.colliders.push(
      P.collider(lumi, L.tileLayer, null, oneWay),
      P.collider(lumi, L.statics, (s, plate) => this.onStatic(plate)),
      P.collider(lumi, L.bandGroup),
      P.overlap(lumi, L.spikes, (s, z) => this.damageLumi(z.x)),
      P.overlap(lumi, L.coins, (s, c) => this.collectCoin(c)),
      P.overlap(lumi, L.samples, (s, smp) => this.collectSample(smp)),
      P.overlap(lumi, L.hearts, (s, h) => this.collectHeart(h)),
      P.overlap(lumi, L.groundEnemies, (s, e) => this.enemyContact(e.enemy)),
      P.overlap(lumi, L.floatEnemies, (s, e) => this.enemyContact(e.enemy)),
      P.collider(lumi, L.groundEnemies, null, (s, e) => e.enemy?.stunned === true),
      P.collider(L.groundEnemies, L.tileLayer, null, oneWay),
      P.collider(L.groundEnemies, L.statics),
      P.collider(this.lamelles, L.tileLayer, (l) => this.breakLamelle(l), (l, t) => t.index === TILE_SOLID),
      P.collider(this.lamelles, L.statics, (l, block) => this.lamelleHitsStatic(l, block)),
      P.overlap(this.lamelles, L.groundEnemies, (l, e) => this.lamelleHitsEnemy(l, e.enemy)),
      P.overlap(this.lamelles, L.floatEnemies, (l, e) => this.lamelleHitsEnemy(l, e.enemy)),
      P.collider(this.tubes, L.tileLayer, (tube) => this.shatterTube(tube), oneWay),
      P.collider(this.tubes, L.statics, (tube) => this.shatterTube(tube)),
      P.overlap(this.lamelles, L.readers, (l, r) => this.hitReader(l, r, L)),
    );
  }

  createBoss() {
    const k = this.findChar('normal', 'K');
    const pos = k ? this.cellFoot(k.col, k.row) : { x: this.W - 4 * TILE, y: this.H - TILE };
    this.bossType = BOSSES[this.level.boss] ? this.level.boss : 'thermo';
    // Boss au sol : ancre = bas-centre ; boss volants (Objectif, Grand Désordre) : ancre = centre de la case.
    const flying = this.bossType === 'objectif' || this.bossType === 'desordre';
    const anchor = flying && k ? { x: pos.x, y: k.row * TILE + TILE / 2 } : pos;
    this.boss = new BOSSES[this.bossType](this, anchor.x, anchor.y, this.bal.boss[this.bossType], this.bossType);
    const lumi = this.lumi.sprite;
    this.physics.add.collider(lumi, this.boss.sprite, () => this.boss.onLumiCollide(this.lumi, this.elapsed));
    this.physics.add.overlap(this.lamelles, this.boss.sprite, (a, b) => {
      const l = a === this.boss.sprite ? b : a;
      if (this.boss.hitByLamelle(l, this.elapsed)) this.breakLamelle(l);
    });
    this.physics.add.overlap(lumi, this.tubes, (s, tube) => {
      this.damageLumi(tube.x);
      this.shatterTube(tube);
    });
  }

  findChar(layer, ch) {
    const grid = this.grids[layer];
    for (let row = 0; row < grid.length; row++) {
      const col = grid[row].indexOf(ch);
      if (col >= 0) return { col, row };
    }
    return null;
  }

  // ---------------------------------------------------------------- requêtes de grille

  charAt(layer, col, row) {
    const grid = this.grids[layer];
    if (row < 0 || row >= grid.length || col < 0 || col >= grid[row].length) return '.';
    const ch = grid[row][col];
    const cell = `${layer}:${col},${row}`;
    if (ch === 'x' && this.broken.has(cell)) return '.';
    if (ch === 'D' && this.openDoors.has(cell)) return '.';
    if (ch === 'c' && this.crumbled.has(cell)) return '.';
    if ((ch === '1' || ch === '2') && Number(ch) !== this.agendaSlot) return '.';
    return ch;
  }

  isGroundAt(layer, px, py) {
    return GROUND.has(this.charAt(layer, Math.floor(px / TILE), Math.floor(py / TILE)));
  }

  isSolidCell(layer, col, row) {
    return SOLID.has(this.charAt(layer, col, row));
  }

  // ---------------------------------------------------------------- interactions

  onStatic(block) {
    const b = this.lumi.sprite.body;
    const onTop = b.bottom <= block.body.top + 4;
    switch (block.kind) {
      case 'hotplate':
        if (block.state === 'hot' && onTop) this.damageLumi(block.x + TILE / 2);
        break;
      case 'conveyor':
        break; // l'entraînement est lu à chaque image dans lumiEnv (indépendant des pas de physique)
      case 'tramp':
        if (onTop && b.velocity.y >= 0 && !this.lumi.frozen) {
          this.lumi.bounceTo(this.bal.tramp.velocity);
          sound.sfx('bounce');
          block.setFrame('squash');
          this.time.delayedCall(160, () => block.active && block.setFrame('idle'));
        }
        break;
      case 'crumble':
        if (onTop && block.triggerAt === undefined) {
          block.triggerAt = this.elapsed;
          block.setFrame('shake');
          this.tweens.add({ targets: block, x: block.x + 2, duration: 50, yoyo: true, repeat: 4 });
        }
        break;
      default:
    }
  }

  hitReader(lamelle, reader, L) {
    if (!lamelle.active) return;
    this.breakLamelle(lamelle);
    // (pas `reader.on` : c'est la méthode d'abonnement aux événements des objets Phaser)
    if (reader.activated) return;
    reader.activated = true;
    reader.setFrame('on');
    sound.sfx('readerBeep');
    const range = this.bal.door.rangeCols;
    const doors = L.doors.filter((d) => d.active && !d.opened && Math.abs(d.col - reader.col) <= range);
    if (doors.length) this.time.delayedCall(250, () => sound.sfx('doorOpen'));
    doors.forEach((d, i) => {
      d.opened = true;
      this.openDoors.add(d.cell);
      this.time.delayedCall(150 + i * 60, () => {
        d.setFrame('open');
        d.body.enable = false;
        this.tweens.add({ targets: d, alpha: 0.35, duration: 300 });
      });
    });
  }

  /** Mécaniques à créneaux et à minuterie : blocs d'agenda, piles de dossiers. */
  updateTimedBlocks(now) {
    const ag = this.bal.agenda;
    const t = now % (ag.periodMs * 2);
    const slot = t < ag.periodMs ? 1 : 2;
    const toSwap = ag.periodMs - (t % ag.periodMs);
    const hasAgenda = this.L.normal.agenda.length || this.L.micro.agenda.length;
    if (hasAgenda) {
      if (slot !== this.agendaSlot) {
        this.agendaSlot = slot;
        this.agendaWarned = false;
        sound.sfx('agendaSwap');
      } else if (toSwap < ag.warnMs && !this.agendaWarned) {
        this.agendaWarned = true;
        sound.sfx('agendaTick');
      }
      const blink = toSwap < ag.warnMs && Math.floor(now / 100) % 2 === 0;
      const lb = this.lumi.body;
      for (const n of LAYERS) {
        for (const a of this.L[n].agenda) {
          let active = a.slot === slot;
          // Un bloc ne devient pas plein sur Lumi : il attend que la case soit libre.
          if (active && !a.body.enable && n === this.layer && lb.right > a.x && lb.left < a.x + TILE && lb.bottom > a.y && lb.top < a.y + TILE) active = false;
          if (a.body.enable !== active) a.body.enable = active;
          a.setAlpha(active ? (blink ? 0.55 : 1) : 0.22);
        }
      }
    }
    const cr = this.bal.crumble;
    for (const n of LAYERS) {
      for (const c of this.L[n].crumbles) {
        if (c.triggerAt !== undefined && !c.fallen && now - c.triggerAt >= cr.delayMs) {
          c.fallen = true;
          c.respawnAt = now + cr.respawnMs;
          c.body.enable = false;
          this.crumbled.add(c.cell);
          if (n === this.layer) sound.sfx('crumble');
          this.tweens.add({ targets: c, y: c.homeY + 60, alpha: 0, duration: 380, ease: 'Quad.in' });
        } else if (c.fallen && now >= c.respawnAt) {
          // Réapparition seulement si Lumi n'est pas dans la case.
          const lb = this.lumi.body;
          const busy = n === this.layer && lb.right > c.x && lb.left < c.x + TILE && lb.bottom > c.homeY && lb.top < c.homeY + TILE;
          if (busy) continue;
          c.fallen = false;
          c.triggerAt = undefined;
          this.crumbled.delete(c.cell);
          this.tweens.killTweensOf(c);
          c.setPosition(c.x, c.homeY).setAlpha(1).setFrame('idle');
          c.body.enable = true;
          c.refreshBody();
        }
      }
    }
  }

  /** Environnement de Lumi pour cette image : glace, évent, eau. */
  lumiEnv() {
    const b = this.lumi.body;
    const col = Math.floor(this.lumi.x / TILE);
    const footRow = Math.floor((b.bottom + 2) / TILE);
    const midRow = Math.floor((b.top + b.height / 2) / TILE);
    const L = this.L[this.layer];
    const under = this.lumi.onFloor() ? this.charAt(this.layer, col, footRow) : '.';
    const ice = under === 'i';
    // Tapis : lu à chaque image (une collision n'arrive qu'aux pas de physique, à 60 Hz fixes).
    this.conveyorDir = under === '>' ? 1 : under === '<' ? -1 : 0;
    const vent = L.vents.some((v) => Math.abs(this.lumi.x - v.x) < 40 && b.bottom > v.top && b.top < v.bottom);
    const water = this.charAt(this.layer, col, midRow) === 'w';
    const waterSurface = water && this.charAt(this.layer, col, Math.floor((b.top - 6) / TILE)) !== 'w';
    return { ice, vent, water, waterSurface };
  }

  damageLumi(sourceX, opts) {
    if (this.ended || this.respawning || this.switching) return;
    if (this.lumi.hurt(this.elapsed, sourceX, opts)) {
      this.damageTaken = true;
      if (this.lumi.hearts <= 0) this.respawn(true);
    }
  }

  enemyContact(enemy) {
    if (!enemy || !enemy.alive || enemy.stunned || this.ended) return;
    const lb = this.lumi.sprite.body;
    const eb = enemy.sprite.body;
    const falling = lb.velocity.y > 0;
    if (falling && lb.prev.y + lb.height <= eb.top + 16) {
      enemy.defeat();
      sound.sfx('stomp');
      this.lumi.bounce(this.controls.state.jump);
      return;
    }
    this.damageLumi(enemy.x);
  }

  collectCoin(coin) {
    if (coin.taken) return;
    coin.taken = true;
    coin.disableBody(false, false);
    if (!coin.ghost) this.runCoins.add(coin.coinId);
    sound.sfx('coin');
    this.tweens.add({ targets: coin, y: coin.y - 40, alpha: 0, scale: 1.4, duration: 260, onComplete: () => coin.destroy() });
  }

  collectSample(s) {
    if (s.taken) return;
    s.taken = true;
    s.disableBody(false, false);
    this.runSamples.add(s.sampleId);
    sound.sfx('sample');
    this.confetti(s.x, s.y, 20);
    this.tweens.killTweensOf(s);
    this.tweens.add({ targets: s, y: s.y - 80, alpha: 0, scale: 1.8, duration: 600, onComplete: () => s.destroy() });
    this.events.emit('sample', s.sampleId);
  }

  collectHeart(h) {
    if (h.taken || !this.lumi.heal()) return;
    h.taken = true;
    h.disableBody(false, false);
    sound.sfx('heal');
    this.tweens.killTweensOf(h);
    this.tweens.add({ targets: h, y: h.y - 40, alpha: 0, duration: 300, onComplete: () => h.destroy() });
  }

  spawnLamelle(x, y, dir) {
    const l = this.lamelles.create(x, y, 'lamelle');
    l.body.setAllowGravity(false);
    l.body.setSize(36, 14);
    l.setVelocityX(dir * this.bal.lamelle.speed);
    l.setFlipX(dir < 0);
    l.setDepth(DEPTH.fx - 1);
    l.born = this.elapsed;
    l.layer = this.layer;
  }

  breakLamelle(l) {
    if (!l.active) return;
    this.spark(l.x, l.y);
    l.destroy();
  }

  lamelleHitsStatic(l, block) {
    if (block.kind === 'fragile' && block.active) {
      this.broken.add(block.cell);
      sound.sfx('break');
      this.confetti(block.x + TILE / 2, block.y + TILE / 2, 10);
      this.dust(block.x + TILE / 2, block.y + TILE);
      block.destroy();
    }
    this.breakLamelle(l);
  }

  lamelleHitsEnemy(l, enemy) {
    if (!l.active || !enemy || !enemy.alive || enemy.stunned) return;
    enemy.hitByLamelle(this.elapsed);
    this.breakLamelle(l);
  }

  spawnTube(x, y, vx, vy, key = 'thermo-tube') {
    const tube = this.tubes.create(x, y, key);
    tube.setVelocity(vx, vy);
    tube.setAngularVelocity(vx > 0 ? 360 : -360);
    tube.body.setSize(28, 40);
    tube.setDepth(DEPTH.fx - 1);
    return tube;
  }

  shatterTube(tube) {
    if (!tube.active) return;
    this.spark(tube.x, tube.y);
    sound.sfx('hit');
    tube.destroy();
  }

  setHotplates(state) {
    if (state === this.hotState) return;
    this.hotState = state;
    for (const name of LAYERS) {
      for (const p of this.L[name].hotplates) {
        p.state = state;
        p.setFrame(state);
        if (state === 'hot' && name === this.layer && this.cameras.main.worldView.contains(p.x + 32, p.y)) this.steam(p.x + 32, p.y);
      }
    }
  }

  // ---------------------------------------------------------------- couches

  applyLayer(name) {
    this.layer = name;
    for (const n of LAYERS) {
      const on = n === name;
      const L = this.L[n];
      L.display.setVisible(on);
      L.front.setVisible(on);
      L.colliders.forEach((c) => (c.active = on));
      L.enemies.forEach((e) => e.setActive(on));
      L.bands.forEach((b) => (b.body.enable = on));
      this.bgs[n].forEach((b) => b.sprites.forEach((s) => s.setVisible(on)));
    }
    this.driveBands();
    this.lamelles.clear(true, true);
    this.vignette.setVisible(name === 'micro');
    sound.micro(name === 'micro');
  }

  /**
   * Plateformes mobiles, appelé à chaque pas de la physique : celles de la couche affichée reçoivent la vitesse
   * qui les amène pile sur leur trajectoire au pas suivant (la collision porte ainsi Lumi) ; celles de l'autre
   * couche, sans corps actif, sont simplement replacées. On lit la position du corps : entre deux pas d'une
   * même image, celle de l'image n'est pas encore à jour.
   */
  driveBands(stepMs = 1000 / this.physics.world.fps) {
    for (const n of LAYERS) {
      for (const b of this.L[n].bands) {
        if (n === this.layer) {
          const next = bandTarget(b, this.bandClock + stepMs);
          b.body.setVelocity(((next.x - b.body.x) * 1000) / stepMs, ((next.y - b.body.y) * 1000) / stepMs);
        } else {
          const at = bandTarget(b, this.bandClock);
          b.body.reset(at.x, at.y);
        }
      }
    }
  }

  inZone() {
    const x = this.lumi.x;
    const y = this.lumi.body.bottom;
    return this.L[this.layer].zones.some((z) => Math.abs(x - z.x) < 48 && Math.abs(y - z.y) < 40);
  }

  toggleLayer() {
    if (this.switching || this.ended || this.respawning) return;
    const target = this.layer === 'normal' ? 'micro' : 'normal';
    const col = Math.floor(this.lumi.x / TILE);
    const row = Math.floor((this.lumi.body.bottom - 1) / TILE); // case des pieds (le sprite dépasse de 8 px)
    // Arrivée libre sur toute la largeur du corps de Lumi (bord gauche, centre, bord droit), pieds et tête.
    const b = this.lumi.body;
    const cols = new Set([Math.floor(b.left / TILE), col, Math.floor((b.right - 1) / TILE)]);
    const blocked = [...cols].some((c) => this.isSolidCell(target, c, row) || this.isSolidCell(target, c, row - 1));
    if (blocked) {
      sound.sfx('uiBack');
      return;
    }
    this.switching = true;
    this.lumi.frozen = true;
    this.lumi.setPose('zoom');
    this.physics.world.pause();
    sound.sfx(target === 'micro' ? 'zoomIn' : 'zoomOut');
    const cam = this.cameras.main;
    const ms = this.bal.zoom.transitionMs;
    this.tweens.add({
      targets: cam,
      // Toujours un zoom avant (jamais en dessous de R) : les fonds fixes couvrent l'écran pendant la transition.
      zoom: (target === 'micro' ? 2.2 : 1.6) * RENDER_SCALE,
      duration: ms / 2,
      ease: 'Sine.easeIn',
      onComplete: () => {
        this.applyLayer(target);
        cam.flash(160, 255, 255, 255);
        this.tweens.add({
          targets: cam,
          zoom: RENDER_SCALE,
          duration: ms / 2,
          ease: 'Sine.easeOut',
          onComplete: () => {
            this.switching = false;
            this.lumi.frozen = false;
            this.physics.world.resume();
            if (this.pauseRequested) {
              this.pauseRequested = false;
              this.openPause();
            }
          },
        });
      },
    });
  }

  // ---------------------------------------------------------------- vie et mort

  respawn(fullHearts) {
    if (this.respawning) return;
    this.respawning = true;
    this.lumi.frozen = true;
    const cam = this.cameras.main;
    cam.resetFX(); // un fondu entrant encore en cours ferait ignorer celui-ci (et bloquerait la réapparition)
    cam.fadeOut(200, 30, 52, 64);
    cam.once('camerafadeoutcomplete', () => {
      if (this.ended) return; // niveau terminé pendant le fondu : on ne réapparaît pas
      if (this.layer !== 'normal') this.applyLayer('normal');
      this.lumi.resetAt(this.respawnPoint.x, this.respawnPoint.y, this.elapsed, { fullHearts: fullHearts || this.lumi.hearts <= 0 });
      this.lamelles.clear(true, true);
      this.tubes.clear(true, true);
      this.boss?.onLumiRespawn?.(this.elapsed);
      cam.fadeIn(260, 30, 52, 64);
      this.lumi.frozen = false;
      this.respawning = false;
    });
  }

  fallInPit() {
    if (this.respawning || this.ended) return;
    if (this.lumi.hurt(this.elapsed, undefined, { knockback: false })) this.damageTaken = true;
    this.respawn(this.lumi.hearts <= 0);
  }

  // ---------------------------------------------------------------- fin

  runResult(cleared) {
    return {
      cleared,
      coins: [...this.runCoins],
      samples: [...this.runSamples],
      timeMs: Math.round(this.elapsed),
      parTimeMs: (this.level.parTimeSec || 0) * 1000,
      damageTaken: this.damageTaken,
    };
  }

  /** Conserve pièces et échantillons ramassés quand on quitte en cours de route. */
  saveProgress() {
    if (this.ended) return;
    setSave(applyLevelResult(G.save, this.levelId, this.runResult(false)));
  }

  finishLevel() {
    if (this.ended || this.respawning) return;
    this.ended = true;
    const lumi = this.lumi;
    lumi.frozen = true;
    lumi.sprite.body.setVelocityX(0);
    lumi.setPose('win');
    sound.sfx('levelClear');
    sound.music('victory');
    sound.micro(false);
    for (let i = 0; i < 3; i++) this.time.delayedCall(i * 220, () => this.confetti(lumi.x + (i - 1) * 60, lumi.y - 120, 18));
    const result = this.runResult(true);
    const before = G.save;
    const after = applyLevelResult(before, this.levelId, result);
    setSave(after);
    this.time.delayedCall(1500, () => {
      this.scene.stop('Hud');
      this.scene.launch('Result', { levelId: this.levelId, result, before, after, coinTotal: this.coinTotal, sampleTotal: this.sampleTotal });
      this.scene.pause();
    });
  }

  onBossDefeated() {
    this.setHotplates('cold');
    for (const e of this.L.normal.enemies) e.defeat();
    this.tubes.clear(true, true);
    const world = G.worlds.worlds.find((w) => w.id === this.worldId);
    const key = world?.grail ? 'grail' : `badge-${world?.addon}`;
    const badge = this.physics.add.staticImage(this.W / 2, this.H / 2 - 40, key);
    badge.setDepth(DEPTH.fx).setScale(0.2).setAlpha(0);
    this.tweens.add({ targets: badge, scale: 0.7, alpha: 1, duration: 700, ease: 'Back.out', onComplete: () => badge.refreshBody() });
    this.tweens.add({ targets: badge, y: badge.y - 14, duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: 700 });
    this.time.delayedCall(700, () => {
      this.physics.add.overlap(this.lumi.sprite, badge, () => this.collectAddon(badge, world));
    });
    sound.sfx('worldOpen');
  }

  collectAddon(badge, world) {
    if (this.ended || this.respawning) return;
    this.ended = true;
    this.lumi.frozen = true;
    this.lumi.setPose('win');
    sound.sfx('addon');
    sound.music('victory');
    this.tweens.killTweensOf(badge);
    this.tweens.add({ targets: badge, x: this.lumi.x, y: this.lumi.y - 160, scale: 1, duration: 500, ease: 'Sine.out' });
    this.confetti(this.lumi.x, this.lumi.y - 120, 30);
    const s1 = applyLevelResult(G.save, this.levelId, this.runResult(true));
    const s2 = applyBossResult(s1, this.worldId, G.worlds);
    setSave(s2);
    this.time.delayedCall(1800, () => {
      this.scene.stop('Hud');
      this.scene.start('AddonCard', { addon: world?.addon, grail: !!world?.grail, worldId: this.worldId });
    });
  }

  openPause() {
    if (this.switching) {
      this.pauseRequested = true; // ouverte à la fin de la bascule de couche
      return;
    }
    if (this.ended || !this.scene.isActive()) return;
    sound.sfx('pause');
    this.scene.launch('Pause', { levelId: this.levelId });
    this.scene.bringToTop('Pause');
    this.scene.pause();
  }

  // ---------------------------------------------------------------- boucle

  update(time, rawDelta) {
    if (!this.lumi || this.levelId !== this.lumiLevel) return; // préparation des textures du monde en cours
    const delta = Math.min(rawDelta, 50);
    this.scrollBackgrounds();
    if (this.ended) return;

    this.controls.update();
    if (this.controls.pressed.pause) {
      this.openPause();
      return;
    }
    if (this.switching) return;

    this.elapsed += delta;
    const now = this.elapsed;
    this.updateTimedBlocks(now);
    const env = this.lumiEnv();
    if (env.water && !this.lumi.inWater) {
      sound.sfx('splash');
      this.fxSpark.explode(8, this.lumi.x, this.lumi.body.top + 10);
    }
    this.lumi.update(now, delta, this.controls, env);
    // Tapis convoyeur : entraîne Lumi pendant qu'il est posé dessus (détecté par la collision de ce pas).
    if (this.conveyorDir && !this.lumi.frozen) this.lumi.sprite.x += this.conveyorDir * this.bal.conveyor.speed * (delta / 1000);
    this.conveyorDir = 0;
    this.updateDarkness(delta);

    // Plaques chauffantes en rythme (hors arène de boss)
    if (!this.hotplateManual) {
      const hp = this.bal.hotplate;
      const t = now % (hp.coldMs + hp.warmMs + hp.hotMs);
      this.setHotplates(t < hp.coldMs ? 'cold' : t < hp.coldMs + hp.warmMs ? 'warm' : 'hot');
    }

    // Ennemis de la couche affichée (les plateformes mobiles sont menées par driveBands).
    for (const e of this.L[this.layer].enemies) e.update(now, delta);
    for (const n of LAYERS) this.L[n].enemies = this.L[n].enemies.filter((e) => e.alive || e.sprite.active);

    // Lamelles : durée de vie
    this.lamelles.getChildren().forEach((l) => {
      if (now - l.born > this.bal.lamelle.lifeMs) this.breakLamelle(l);
    });
    this.tubes.getChildren().forEach((tube) => {
      if (tube.y > this.H + 200) tube.destroy();
    });

    // Zone d'observation
    const canZoom = this.inZone() && !this.respawning;
    this.zoomHint.setVisible(canZoom);
    if (canZoom) this.zoomHint.setPosition(this.lumi.x, this.lumi.y - 132 + Math.sin(now / 160) * 4);
    if (canZoom && this.controls.pressed.zoom) this.toggleLayer();

    // Points de contrôle
    for (const cp of this.checkpoints) {
      if (!cp.on && Math.abs(this.lumi.x - cp.x) < 48 && Math.abs(this.lumi.y - cp.y) < 96 && this.layer === 'normal') {
        cp.on = true;
        cp.sprite.setFrame('on');
        this.respawnPoint = { x: cp.x, y: cp.y };
        sound.sfx('checkpoint');
        this.confetti(cp.x, cp.y - 100, 10);
        this.tweens.add({ targets: cp.sprite, scaleY: 1.15, duration: 120, yoyo: true });
      }
    }

    // Fin de niveau
    if (this.goal && this.layer === 'normal' && Math.abs(this.lumi.x - this.goal.x) < 44 && Math.abs(this.lumi.y - this.goal.y) < 80) this.finishLevel();

    // Chute dans le vide
    if (this.lumi.y > this.H + 96) this.fallInPit();

    if (this.boss) this.boss.update(now, delta);
  }

  /** État lu par la scène Hud à chaque image. */
  hudState() {
    return {
      hearts: this.lumi.hearts,
      maxHearts: this.bal.lumi.hearts,
      coins: this.knownCoins.size + this.runCoins.size,
      coinTotal: this.coinTotal,
      samples: [0, 1, 2].map((i) => this.knownSamples.has(i) || this.runSamples.has(i)),
      showSamples: this.kind === 'level',
      ammo: this.lumi.ammo,
      maxAmmo: this.bal.lamelle.max,
      timeMs: this.elapsed,
      micro: this.layer === 'micro',
      canZoom: this.zoomHint.visible,
      boss: this.boss ? { hp: this.boss.hp, max: this.boss.maxHp, type: this.bossType } : null,
    };
  }
}

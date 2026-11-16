import { G, applySettings } from '../core/state.js';
import { initI18n } from '../core/i18n.js';
import { ensureTextures } from '../core/tex.js';
import { ADDON_IDS, FONT, GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { RENDER_SCALE, TEXT_RESOLUTION, setupCamera, logicalizeTexture } from '../core/hd.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    setupCamera(this);
    const width = GAME_WIDTH;
    const height = GAME_HEIGHT;
    const bar = this.add.rectangle(width / 2 - 200, height / 2, 4, 16, 0x8cc63f).setOrigin(0, 0.5);
    this.add.rectangle(width / 2, height / 2, 404, 20).setStrokeStyle(2, 0xffffff, 0.8);
    this.add.text(width / 2, height / 2 - 40, 'LabCollector Quest', { fontFamily: FONT, fontSize: '28px', color: '#ffffff', fontStyle: 'bold', resolution: TEXT_RESOLUTION }).setOrigin(0.5);
    this.load.on('progress', (p) => (bar.width = 4 + 396 * p));
    this.load.on('loaderror', (file) => console.warn('[boot] fichier introuvable :', file.src));

    this.load.json('worlds', 'data/worlds.json');
    this.load.json('balance', 'data/balance.json');
    this.load.json('i18n-fr', 'data/i18n/fr.json');
    this.load.json('i18n-en', 'data/i18n/en.json');
  }

  async create() {
    // Phaser n'attend pas une création asynchrone : on affiche nous-mêmes toute erreur de démarrage.
    try {
      await this.boot();
    } catch (err) {
      console.error('[boot]', err);
      this.add
        .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 60, 'Le jeu n\'a pas pu démarrer. / The game could not start.\nRecharge la page. / Please reload.', {
          fontFamily: FONT,
          fontSize: '20px',
          color: '#ffd166',
          align: 'center',
          resolution: TEXT_RESOLUTION,
        })
        .setOrigin(0.5);
    }
  }

  async boot() {
    G.worlds = this.cache.json.get('worlds');
    G.balance = this.cache.json.get('balance');
    if (!G.worlds || !G.balance) throw new Error('data/worlds.json ou data/balance.json introuvable');
    initI18n(this.cache.json.get('i18n-fr'), this.cache.json.get('i18n-en'), G.settings.lang);
    applySettings();

    // Deuxième vague : fichiers facultatifs (niveaux, SVG). Le serveur peut répondre 200 avec une page
    // HTML pour un fichier absent : on vérifie le type de contenu avant de confier le fichier à Phaser.
    // data/levels/index.json liste les niveaux qui existent : on ne demande pas les autres (pas de 404 en ligne).
    const index = await fetchTyped('data/levels/index.json', 'json');
    const existing = Array.isArray(index) ? new Set(index) : null;
    const levelIds = G.worlds.worlds
      .filter((w) => w.playable)
      .flatMap((w) => [...w.levels, w.boss, w.bonus])
      .filter((id) => !existing || existing.has(id));
    const svgs = [
      { key: 'logo', url: 'assets/icons/logo.svg', size: { width: 900, height: 211 } },
      { key: 'logo-gold', url: 'assets/icons/logo-gold.svg', size: { width: 900, height: 211 } },
      ...ADDON_IDS.map((id) => ({ key: `addon-${id}`, url: `assets/icons/addon-${id}.svg`, size: { width: 256, height: 256 } })),
    ];
    const levels = await Promise.all(levelIds.map((id) => fetchTyped(`data/levels/${id}.json`, 'json')));
    levels.forEach((res, i) => {
      if (res) this.cache.json.add(`level-${levelIds[i]}`, res);
    });
    const svgOk = await Promise.all(svgs.map((s) => fetchTyped(s.url, 'svg')));
    // SVG rastérisés à la résolution de rendu, puis affichés à leur taille logique.
    svgs.forEach((s, i) => {
      if (svgOk[i]) this.load.svg(s.key, s.url, { width: Math.round(s.size.width * RENDER_SCALE), height: Math.round(s.size.height * RENDER_SCALE) });
    });
    if (this.load.list.size > 0) {
      await new Promise((resolve) => {
        this.load.once('complete', resolve);
        this.load.start();
      });
    }
    svgs.forEach((s) => {
      if (this.textures.exists(s.key)) logicalizeTexture(this.textures.get(s.key), RENDER_SCALE);
    });

    try {
      const art = await import('../art/index.js');
      const t0 = performance.now();
      art.setArtScale?.(RENDER_SCALE);
      art.generateTextures(this);
      G.art = art;
      console.info(`[art] textures générées en ${Math.round(performance.now() - t0)} ms`);
    } catch (err) {
      console.warn('[art] module indisponible, rectangles de remplacement', err);
      G.art = null;
    }
    ensureTextures(this);
    createAnims(this);
    this.scene.start('Title');
  }
}

/** Renvoie l'objet JSON (type 'json') ou true (type 'svg') si le fichier existe vraiment, sinon null. */
async function fetchTyped(url, type) {
  try {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (type === 'svg') return ct.includes('svg') ? true : null;
    if (!ct.includes('json')) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function createAnims(scene) {
  const a = scene.anims;
  const names = (key, list) => list.map((frame) => ({ key, frame }));
  const def = (key, tex, frames, frameRate, repeat = -1) => {
    if (!a.exists(key)) a.create({ key, frames: names(tex, frames), frameRate, repeat });
  };
  def('lumi-idle', 'lumi', ['idle-0', 'idle-1'], 2);
  def('lumi-run', 'lumi', ['run-0', 'run-1', 'run-2', 'run-3'], 11);
  def('lumi-glide', 'lumi', ['glide-0', 'glide-1', 'glide-2'], 16);
  def('coin-spin', 'coin', ['coin-0', 'coin-1', 'coin-2', 'coin-3', 'coin-4', 'coin-5'], 10);
  def('sample-glow', 'sample', ['sample-0', 'sample-1'], 3);
  def('zone-glow', 'zone', ['zone-0', 'zone-1'], 3);
  def('amorce-walk', 'amorce', ['walk-0', 'walk-1'], 5);
  def('bacterie-walk', 'bacterie', ['walk-0', 'walk-1'], 5);
  def('bulle-float', 'bulle', ['float-0', 'float-1'], 3);
  def('virus-float', 'virus', ['float-0', 'float-1'], 3);
  def('poussiere-walk', 'poussiere', ['walk-0', 'walk-1'], 5);
  def('reflet-float', 'reflet', ['float-0', 'float-1'], 4);
}

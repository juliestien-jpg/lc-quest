import { G, applySettings } from '../core/state.js';
import { initI18n } from '../core/i18n.js';
import { ensureTextures } from '../core/tex.js';
import { refreshAnims } from '../core/anims.js';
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
    // Phaser ne retente pas une réponse d'erreur (503 de GitHub Pages juste après une publication, par
    // exemple) : un fichier de la première vague qui manque est redemandé ici, avec nouvelles tentatives.
    const firstWave = [
      ['worlds', 'data/worlds.json'],
      ['balance', 'data/balance.json'],
      ['i18n-fr', 'data/i18n/fr.json'],
      ['i18n-en', 'data/i18n/en.json'],
    ];
    await Promise.all(
      firstWave
        .filter(([key]) => !this.cache.json.exists(key))
        .map(async ([key, url]) => {
          const data = await fetchTyped(url, 'json');
          if (data) this.cache.json.add(key, data);
        }),
    );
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
    // SVG téléchargés une seule fois (avec nouvelles tentatives) puis confiés à Phaser par une adresse locale
    // blob:, rastérisés à la résolution de rendu et affichés à leur taille logique.
    const svgTexts = await Promise.all(svgs.map((s) => fetchTyped(s.url, 'svg')));
    const blobUrls = [];
    svgs.forEach((s, i) => {
      if (!svgTexts[i]) return;
      const blobUrl = URL.createObjectURL(new Blob([svgTexts[i]], { type: 'image/svg+xml' }));
      blobUrls.push(blobUrl);
      this.load.svg(s.key, blobUrl, { width: Math.round(s.size.width * RENDER_SCALE), height: Math.round(s.size.height * RENDER_SCALE) });
    });
    if (this.load.list.size > 0) {
      await new Promise((resolve) => {
        this.load.once('complete', resolve);
        this.load.start();
      });
    }
    blobUrls.forEach((u) => URL.revokeObjectURL(u));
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
    if (G.settings.skin === 'gold') await loadGoldLumi(this);
    refreshAnims(this);
    this.scene.start('Title');
  }
}

/** Skin « Lumi doré » (récompense des 100 %), créé à la demande par src/art/ending.js. */
export async function loadGoldLumi(scene) {
  if (G.goldReady) return true;
  try {
    const mod = await import('../art/ending.js');
    mod.makeLumiGold(scene);
    refreshAnims(scene);
    G.goldReady = true;
    return true;
  } catch (err) {
    console.warn('[art] Lumi doré indisponible', err);
    return false;
  }
}

const FETCH_TRIES = 3;
const FETCH_RETRY_MS = 400; // attente avant la 2e tentative, doublée pour la 3e

/**
 * Renvoie l'objet JSON (type 'json') ou le texte du SVG (type 'svg') si le fichier existe vraiment, sinon null.
 * Une erreur passagère (réseau, réponse 5xx ou 429, corps tronqué) est retentée ; un fichier absent (404,
 * ou page HTML à la place du fichier) ne l'est pas.
 */
async function fetchTyped(url, type) {
  for (let attempt = 1; attempt <= FETCH_TRIES; attempt++) {
    if (attempt > 1) await new Promise((r) => setTimeout(r, FETCH_RETRY_MS * 2 ** (attempt - 2)));
    let res;
    try {
      res = await fetch(url, { cache: 'no-cache' });
    } catch {
      continue; // réseau
    }
    if (res.status >= 500 || res.status === 429) continue;
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes(type)) return null;
    try {
      return type === 'svg' ? await res.text() : await res.json();
    } catch {
      continue; // corps interrompu ou illisible
    }
  }
  console.warn('[boot] fichier indisponible après plusieurs essais :', url);
  return null;
}


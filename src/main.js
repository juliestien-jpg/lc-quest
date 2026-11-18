import { GAME_WIDTH, GAME_HEIGHT } from './config.js';
import { RENDER_SCALE, WEBGL } from './core/hd.js';
import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import IntroScene from './scenes/IntroScene.js';
import MapScene from './scenes/MapScene.js';
import WorldScene from './scenes/WorldScene.js';
import LevelScene from './scenes/LevelScene.js';
import HudScene from './scenes/HudScene.js';
import PauseScene from './scenes/PauseScene.js';
import ResultScene from './scenes/ResultScene.js';
import AddonCardScene from './scenes/AddonCardScene.js';
import CollectionScene from './scenes/CollectionScene.js';
import EndingScene from './scenes/EndingScene.js';

// ?debug : zones de collision visibles ; ?dev : accès au jeu depuis la console (window.__lcq).
const params = new URLSearchParams(window.location.search);
const debug = params.has('debug');
const dev = debug || params.has('dev');

const game = new Phaser.Game({
  // Canvas imposé quand WebGL manque ou avec ?canvas (src/core/hd.js) ; sinon Phaser choisit (WebGL).
  type: WEBGL ? Phaser.AUTO : Phaser.CANVAS,
  parent: 'game',
  backgroundColor: '#1e3440',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    fullscreenTarget: 'game',
    // Canvas à la résolution réelle de l'écran ; les scènes travaillent en 1280×720 logiques (src/core/hd.js).
    width: Math.round(GAME_WIDTH * RENDER_SCALE),
    height: Math.round(GAME_HEIGHT * RENDER_SCALE),
  },
  input: { activePointers: 5 },
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: 1800 }, tileBias: 32, debug },
  },
  render: { antialias: true },
  scene: [
    BootScene,
    TitleScene,
    IntroScene,
    MapScene,
    WorldScene,
    LevelScene,
    HudScene,
    PauseScene,
    ResultScene,
    AddonCardScene,
    CollectionScene,
    EndingScene,
  ],
});

if (dev) {
  window.__lcq = game;
  console.info(`[hd] échelle de rendu ${RENDER_SCALE}, rendu ${WEBGL ? 'WebGL' : 'Canvas'}`);
}

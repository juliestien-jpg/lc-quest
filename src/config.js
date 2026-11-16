// Constantes partagées (voir docs/decisions.md, D1 et D8).
export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;
export const TILE = 64;

export const DEPTH = {
  bg: 0,
  terrain: 20,
  objects: 30,
  enemies: 40,
  player: 50,
  fx: 60,
  vignette: 90,
};

export const FONT = '"Trebuchet MS", "Segoe UI", Arial, sans-serif';

export const COLORS = {
  ink: '#1e3440',
  paper: '#fffaf0',
  green: '#8CC63F',
  greenLight: '#A8D84E',
  gold: '#f2b632',
};

// Identifiants des add-ons dans l'ordre des mondes 1 à 6.
export const ADDON_IDS = ['eln', 'photobank', 'logger', 'lsm', 'scheduler', 'plants'];

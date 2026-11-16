// Contrôles unifiés clavier + tactile. Les boutons tactiles (scène Hud) écrivent dans `touch`.
export const touch = { left: false, right: false, jump: false, throw: false, zoom: false, pause: false };

export function resetTouch() {
  for (const k of Object.keys(touch)) touch[k] = false;
}

const KEYMAP = {
  left: ['LEFT', 'Q', 'A'],
  right: ['RIGHT', 'D'],
  down: ['DOWN', 'S'],
  jump: ['SPACE', 'UP', 'Z', 'W'],
  throw: ['X', 'J'],
  zoom: ['C', 'K'],
  pause: ['ESC', 'P'],
};

export class Controls {
  constructor(scene) {
    this.scene = scene;
    this.keys = {};
    const kb = scene.input.keyboard;
    for (const [action, names] of Object.entries(KEYMAP)) {
      this.keys[action] = names.map((n) => kb.addKey(Phaser.Input.Keyboard.KeyCodes[n], true, false));
    }
    this.prev = {};
    this.state = { left: false, right: false, down: false, jump: false, throw: false, zoom: false, pause: false };
    this.pressed = { jump: false, throw: false, zoom: false, pause: false };
  }

  held(action) {
    return this.keys[action].some((k) => k.isDown) || touch[action] === true;
  }

  /** À appeler une fois par image, avant de lire state / pressed. */
  update() {
    for (const action of Object.keys(this.state)) this.state[action] = this.held(action);
    for (const action of Object.keys(this.pressed)) {
      // JustDown attrape aussi un appui très bref, relâché entre deux images.
      const tapped = this.keys[action].some((k) => Phaser.Input.Keyboard.JustDown(k));
      this.pressed[action] = tapped || (this.state[action] && !this.prev[action]);
      this.prev[action] = this.state[action];
    }
    return this;
  }

  get axis() {
    return (this.state.right ? 1 : 0) - (this.state.left ? 1 : 0);
  }
}

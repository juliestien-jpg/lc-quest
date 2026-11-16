// Validation des niveaux de data/levels/ (format D2 de docs/decisions.md).
// Usage : node tools/validate-levels.mjs [fichier.json ...]
// Code de sortie 1 si au moins une erreur ; les avertissements ne bloquent pas.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const levelsDir = join(root, 'data', 'levels');
const balance = JSON.parse(readFileSync(join(root, 'data', 'balance.json'), 'utf8'));

// D2 + D11 + D12 (glace i, évent v, convoyeurs < >, centrifugeuse O, porte D, lecteur R, agenda 1 2, eau w, tremplin t, pile c)
const LEGEND = new Set('.#=~^oSZCPFKabpMHhx+ivO<>DR12wtc'.split(''));
const SOLID = new Set('#xhi<>D12tc'.split(''));
const SUPPORT = new Set('#=hxi<>12tc'.split(''));
const BOSSES = ['thermo', 'objectif', 'congelo', 'automate', 'sequenceur', 'plante', 'desordre'];
const MICRO_FORBIDDEN = ['C', 'P', 'F', 'K'];
const COINS = { level: 100, boss: 20, bonus: 50 };
const REQUIRED = ['id', 'world', 'type', 'theme', 'microTheme', 'music', 'parTimeSec', 'normal', 'micro'];

function count(rows, ch) {
  let n = 0;
  for (const r of rows) for (const c of r) if (c === ch) n++;
  return n;
}
function find(rows, ch) {
  const out = [];
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === ch) out.push([x, y]); });
  return out;
}
const at = (rows, x, y) => (y >= 0 && y < rows.length && x >= 0 && x < rows[y].length ? rows[y][x] : '#');

function validate(file) {
  const errors = [];
  const warnings = [];
  const err = (m) => errors.push(m);
  const warn = (m) => warnings.push(m);
  let lv;
  try {
    lv = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    return { errors: [`JSON invalide : ${e.message}`], warnings, info: null };
  }
  for (const k of REQUIRED) if (lv[k] === undefined) err(`champ obligatoire manquant : ${k}`);
  if (!['level', 'boss', 'bonus'].includes(lv.type)) err(`type inconnu : ${lv.type}`);
  if (lv.id !== undefined && lv.id !== basename(file, '.json')) err(`id "${lv.id}" different du nom de fichier`);
  if (typeof lv.parTimeSec !== 'number' || !(lv.parTimeSec > 0)) err('parTimeSec doit etre un nombre > 0');
  const isArr = (a) => Array.isArray(a) && a.every((s) => typeof s === 'string');
  if (!isArr(lv.normal) || !isArr(lv.micro)) {
    err('normal et micro doivent etre des tableaux de chaines');
    return { errors, warnings, info: null };
  }
  const { normal, micro } = lv;
  const H = normal.length;
  const W = normal[0] ? normal[0].length : 0;
  for (const [name, rows] of [['normal', normal], ['micro', micro]]) {
    rows.forEach((r, i) => { if (r.length !== W) err(`${name} ligne ${i} : longueur ${r.length} au lieu de ${W}`); });
  }
  if (micro.length !== H) err(`normal a ${H} lignes, micro en a ${micro.length}`);
  for (const [name, rows] of [['normal', normal], ['micro', micro]]) {
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (!LEGEND.has(r[x])) err(`${name} (${x},${y}) : caractere hors legende "${r[x]}"`); });
  }
  if (errors.length) return { errors, warnings, info: null };

  if (lv.type === 'boss') {
    if (W !== 20 || H !== 11) err(`arene de boss : ${W}x${H} au lieu de 20x11`);
  } else if (lv.type === 'bonus') {
    if (H !== 12) err(`hauteur ${H} au lieu de 12`);
    if (W < 100 || W > 180) err(`largeur ${W} hors de 100-180 (bonus)`);
  } else {
    if (H !== 12) err(`hauteur ${H} au lieu de 12`);
    if (W < 150 || W > 220) err(`largeur ${W} hors de 150-220`);
  }

  // Champ boss (D11)
  if (lv.boss !== undefined) {
    if (lv.type !== 'boss') err('champ "boss" reserve aux niveaux de type boss');
    else if (!BOSSES.includes(lv.boss)) err(`boss inconnu : ${lv.boss} (${BOSSES.join(' | ')})`);
  }

  // Chambres noires (D11)
  const dark = lv.dark;
  if (dark !== undefined) {
    if (lv.type === 'boss') err('"dark" interdit sur une arene de boss');
    if (!Array.isArray(dark)) err('"dark" doit etre un tableau de paires [c0, c1]');
    else {
      let prev = -1;
      dark.forEach((pair, i) => {
        if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(Number.isInteger)) { err(`dark[${i}] : paire [c0, c1] d'entiers attendue`); return; }
        const [c0, c1] = pair;
        if (c0 < 0 || c1 >= W) err(`dark[${i}] : [${c0}, ${c1}] hors des bornes 0-${W - 1}`);
        if (c0 > c1) err(`dark[${i}] : c0 > c1`);
        if (c0 <= prev) err(`dark[${i}] : pas croissante ou chevauche la precedente`);
        prev = c1;
      });
    }
  }

  const coins = { normal: count(normal, 'o'), micro: count(micro, 'o') };
  const coinTotal = coins.normal + coins.micro;
  if (COINS[lv.type] !== undefined && coinTotal !== COINS[lv.type]) err(`pieces : ${coinTotal} au lieu de ${COINS[lv.type]}`);
  const S = { normal: count(normal, 'S'), micro: count(micro, 'S') };
  if (lv.type === 'level') {
    if (S.normal + S.micro !== 3) err(`echantillons : ${S.normal + S.micro} au lieu de 3`);
    if (S.micro < 1) err('au moins 1 echantillon doit etre en couche micro');
  } else if (S.normal + S.micro !== 0) err(`echantillons interdits en ${lv.type}`);

  const P = find(normal, 'P'), F = find(normal, 'F'), K = find(normal, 'K');
  if (P.length !== 1) err(`P : ${P.length} au lieu de 1 (couche normale)`);
  if (lv.type === 'boss') {
    if (F.length) err('F interdit en arene de boss');
    if (K.length !== 1) err(`K : ${K.length} au lieu de 1`);
    if (micro.some((r) => /[^.]/.test(r))) err('micro doit etre entierement vide (.) en boss');
    if (find(normal, 'Z').length) err('Z interdit en boss');
  } else {
    if (F.length !== 1) err(`F : ${F.length} au lieu de 1 (couche normale)`);
    if (K.length) err("K reserve a l'arene de boss");
  }
  for (const ch of MICRO_FORBIDDEN) if (count(micro, ch)) err(`${ch} interdit en couche micro`);

  // Zones d'observation
  const zN = find(normal, 'Z'), zM = find(micro, 'Z');
  if (zN.length && !zM.length) err('Z en normal mais aucune Z en micro : impossible de revenir');
  const check = (list, otherRows, label) => {
    for (const [x, y] of list) {
      const a = at(otherRows, x, y), b = at(otherRows, x, y - 1), u = at(otherRows, x, y + 1);
      if (SOLID.has(a) || SOLID.has(b)) err(`Z ${label} (${x},${y}) : case d'arrivee ou du dessus bloquee dans l'autre couche`);
      else if (!SUPPORT.has(u)) warn(`Z ${label} (${x},${y}) : pas d'appui sous la case d'arrivee dans l'autre couche`);
    }
  };
  check(zN, micro, 'normal->micro');
  check(zM, normal, 'micro->normal');
  for (const [x, y] of zN) {
    if (zM.length && !zM.some(([mx]) => Math.abs(mx - x) <= 12)) warn(`Z normal (${x},${y}) : aucune Z micro a moins de 12 colonnes`);
    if (!SUPPORT.has(at(normal, x, y + 1))) warn(`Z normal (${x},${y}) : pas d'appui sous la Z`);
  }
  for (const [x, y] of find(normal, 'C')) {
    const u = at(normal, x, y + 1);
    if (!SUPPORT.has(u) || u === 'h') warn(`C (${x},${y}) : pas posee sur un sol stable`);
  }

  // Plateformes floues : doivent avoir un appui solide dans l'autre couche
  for (const [name, rows, other] of [['normal', normal, micro], ['micro', micro, normal]]) {
    for (const [x, y] of find(rows, '~')) {
      const o = at(other, x, y);
      if (o !== '=' && o !== '#') warn(`~ ${name} (${x},${y}) : pas de = ni de # a la meme case dans l'autre couche`);
    }
  }
  // Chambres noires : trous et pieces de guidage (avertissements)
  if (Array.isArray(dark)) {
    for (const pair of dark) {
      if (!Array.isArray(pair) || pair.length !== 2) continue;
      const [c0, c1] = pair;
      let run = 0, runStart = c0, nCoins = 0;
      for (let x = c0; x <= c1 && x < W; x++) {
        const walkable = SUPPORT.has(at(normal, x, 10)) || SUPPORT.has(at(normal, x, 11)) || [8, 9, 10].some((yy) => 'MH'.includes(at(normal, x, yy)));
        for (let y = 0; y < H; y++) if (normal[y][x] === 'o') nCoins++;
        if (!walkable) { if (!run) runStart = x; run++; if (run === 3) warn(`dark [${c0},${c1}] : trou de plus de 2 tuiles a partir de la colonne ${runStart}`); }
        else run = 0;
      }
      if (nCoins < (c1 - c0 + 1) / 8) warn(`dark [${c0},${c1}] : peu de pieces de guidage (${nCoins} pour ${c1 - c0 + 1} colonnes)`);
    }
  }

  // Plateformes mobiles
  const platforms = lv.platforms || {};
  for (const [name, rows] of [['normal', normal], ['micro', micro]]) {
    for (const t of ['M', 'H']) {
      for (const [x, y] of find(rows, t)) {
        const cfg = { ...(balance.platforms[t]), ...(platforms[`${x},${y}`] || {}) };
        const range = cfg.rangeTiles;
        const right = at(rows, x + 1, y);
        if (SOLID.has(right) || right === 'M' || right === 'H' || right === '=') err(`${t} ${name} (${x},${y}) : la case de droite doit etre libre (trouve "${right}")`);
        let blocked = null;
        for (let k = 0; k <= range && !blocked; k++) {
          const cells = t === 'M' ? [[x, y - k], [x + 1, y - k]] : [[x + k, y], [x + k + 1, y]];
          for (const [cx, cy] of cells) if (SOLID.has(at(rows, cx, cy))) { blocked = [cx, cy]; break; }
        }
        if (blocked) err(`${t} ${name} (${x},${y}) : course bloquee en (${blocked[0]},${blocked[1]})`);
        // 2 cases libres au-dessus de la plateforme en position haute
        const top = t === 'M' ? [[x, y - range - 1], [x, y - range - 2]] : [[x, y - 1], [x, y - 2]];
        if (top.some(([cx, cy]) => SOLID.has(at(rows, cx, cy)))) warn(`${t} ${name} (${x},${y}) : moins de 2 cases libres au-dessus de la plateforme`);
      }
    }
  }
  for (const key of Object.keys(platforms)) {
    const m = /^(\d+),(\d+)$/.exec(key);
    if (!m) { err(`platforms : cle invalide "${key}"`); continue; }
    const ch = at(normal, +m[1], +m[2]), ch2 = at(micro, +m[1], +m[2]);
    if (!'MHO'.includes(ch) && !'MHO'.includes(ch2)) err(`platforms : "${key}" ne pointe pas sur un M/H/O`);
  }

  // Mécaniques D12
  for (const [name, rows] of [['normal', normal], ['micro', micro]]) {
    // Évent : posé sur un sol, au moins 3 cases libres au-dessus
    for (const [x, y] of find(rows, 'v')) {
      if (!SUPPORT.has(at(rows, x, y + 1))) warn(`v ${name} (${x},${y}) : event pas pose sur un sol`);
      let free = 0;
      for (let k = 1; k <= 8 && !SOLID.has(at(rows, x, y - k)) && y - k >= 0; k++) free++;
      if (free < 3) warn(`v ${name} (${x},${y}) : colonne d'air de moins de 3 cases`);
    }
    // Porte : un lecteur R a 16 colonnes ou moins, dans la meme couche
    const readers = find(rows, 'R');
    for (const [x, y] of find(rows, 'D')) {
      if (!readers.some(([rx]) => Math.abs(rx - x) <= 16)) err(`D ${name} (${x},${y}) : aucun lecteur R a 16 colonnes ou moins`);
    }
    // Centrifugeuse : cercle de rayon r autour du centre, dans les bornes
    for (const [x, y] of find(rows, 'O')) {
      const r = (platforms[`${x},${y}`]?.rangeTiles) ?? 2;
      if (x - r < 0 || x + r + 1 >= W || y - r < 0 || y + r >= H) err(`O ${name} (${x},${y}) : cercle de rayon ${r} hors du niveau`);
    }
    // Eau : au moins une case de surface libre au-dessus d'une zone d'eau
    const water = find(rows, 'w');
    if (water.length && !water.some(([x, y]) => at(rows, x, y - 1) === '.')) warn(`w ${name} : aucune surface libre pour sortir de l'eau`);
  }

  const enemies = {};
  for (const ch of 'abp') enemies[ch] = count(normal, ch) + count(micro, ch);
  const info = {
    W, H, coins, S, enemies, Z: [zN.length, zM.length],
    C: count(normal, 'C'), tilde: [count(normal, '~'), count(micro, '~')], dark: Array.isArray(dark) ? dark.map((d) => d.join('-')).join(',') : '-', boss: lv.boss || '-', hearts: count(normal, '+') + count(micro, '+'), par: lv.parTimeSec,
  };
  return { errors, warnings, info };
}

const args = process.argv.slice(2);
const files = args.length
  ? args
  : readdirSync(levelsDir).filter((f) => f.endsWith('.json') && f !== 'index.json').sort().map((f) => join(levelsDir, f));
let failed = 0;
if (!files.length) console.log('Aucun niveau dans data/levels/');

// data/levels/index.json : le jeu ne charge que les niveaux listés ; la liste doit correspondre aux fichiers.
if (!args.length) {
  let index = null;
  try {
    index = JSON.parse(readFileSync(join(levelsDir, 'index.json'), 'utf8'));
  } catch {
    console.log('index.json : ERREUR fichier absent ou JSON invalide');
    failed++;
  }
  if (index) {
    const onDisk = files.map((f) => basename(f, '.json'));
    const missing = onDisk.filter((id) => !index.includes(id));
    const extra = index.filter((id) => !onDisk.includes(id));
    if (missing.length || extra.length) {
      console.log(`index.json : ERREUR ${missing.length ? 'absents de l\'index : ' + missing.join(', ') : ''}${extra.length ? ' listés sans fichier : ' + extra.join(', ') : ''}`);
      failed++;
    } else console.log(`index.json : ${index.length} niveaux, conforme aux fichiers`);
  }
}
for (const f of files) {
  const { errors, warnings, info } = validate(f);
  const name = basename(f);
  if (info) {
    console.log(`${name} : ${info.W}x${info.H} | pieces ${info.coins.normal}+${info.coins.micro}=${info.coins.normal + info.coins.micro} | S ${info.S.normal}n/${info.S.micro}m | ennemis a${info.enemies.a} b${info.enemies.b} p${info.enemies.p} | Z ${info.Z[0]}n/${info.Z[1]}m | C ${info.C} | coeurs ${info.hearts} | ~ ${info.tilde[0]}n/${info.tilde[1]}m | dark ${info.dark} | temps cible ${info.par}s${info.boss !== '-' ? ' | boss ' + info.boss : ''}`);
  } else console.log(`${name} :`);
  for (const w of warnings) console.log(`  AVERTISSEMENT ${w}`);
  for (const e of errors) console.log(`  ERREUR ${e}`);
  if (errors.length) failed++;
}
console.log(failed ? `${failed} niveau(x) en erreur` : 'Tous les niveaux sont valides');
process.exit(failed ? 1 : 0);

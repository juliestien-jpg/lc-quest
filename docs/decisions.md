# LabCollector Quest — décisions techniques

> Contrats partagés par toute l'équipe. Référence produit : `docs/concept.md`. Un contrat ne change qu'avec l'accord du responsable du projet, et la modification est consignée ici.

## D1 — Organisation des fichiers (16/11/2026)

```
index.html                 charge vendor/phaser.min.js puis src/main.js (module ES)
package.json               {"type":"module"} uniquement pour les tests Node ; aucune dépendance
vendor/phaser.min.js       Phaser 3.90.0 (+ LICENSE-phaser.md)
src/
  main.js                  création du jeu, liste des scènes
  config.js                constantes (taille, tuile, profondeurs)
  core/                    storage.js, i18n.js, input.js, audio.js, tex.js
  rules/                   règles pures : save.js, progression.js, completion.js, levelResult.js
  art/                     dessin papier : index.js (point d'entrée) + fichiers internes libres
  entities/                Lumi, ennemis, plateformes, boss
  scenes/                  Boot, Title, Intro, Map, World, Level (niveaux, bonus et arènes de boss), Hud, Pause, Result, Collection, AddonCard
  ui/                      widgets.js (textes, cartes, boutons, navigation clavier)
data/
  worlds.json              mondes, niveaux, conditions d'ouverture, catalogue, poids de complétion
  balance.json             réglages de jeu (physique, ennemis, plateformes, boss)
  levels/<id>.json         niveaux (format D2)
  i18n/fr.json, en.json    textes
assets/icons/              SVG : logo.svg, logo-gold.svg, addon-<id>.svg
tests/                     tests Node (node --test tests/)
tools/                     validate-levels.mjs, pages de contrôle (galerie d'art, banc de son)
```

Propriété des fichiers : `src/art/` et `assets/icons/` → artiste-papier ; `src/core/audio.js` → designer-sonore ; `data/levels/` et `tools/validate-levels.mjs` → level-designer ; `src/rules/` et `tests/` → game-designer ; tout le reste → dev-jeu / responsable.

## D2 — Format des niveaux

Fichier `data/levels/<id>.json` :

```json
{
  "id": "w1-1",
  "world": "w1",
  "type": "level",
  "theme": "w1",
  "microTheme": "micro-w1",
  "music": "w1",
  "parTimeSec": 150,
  "normal": ["..........", "..."],
  "micro":  ["..........", "..."],
  "platforms": { "34,7": { "rangeTiles": 4, "periodSec": 5 } }
}
```

- `type` : `level`, `boss` ou `bonus`. `platforms` est facultatif (réglages par plateforme mobile, clé `"col,row"`).
- `normal` et `micro` : tableaux de chaînes, **mêmes dimensions**. Ligne 0 en haut. Une case = une tuile de 64 px ; la case (col, row) couvre les pixels `col*64 … col*64+63`, `row*64 … row*64+63`.
- Niveau normal : 12 lignes de haut, 150 à 220 colonnes. Arène de boss : 20 colonnes × 11 lignes, `micro` entièrement en `.`.
- Tomber sous la dernière ligne fait perdre 1 cœur et renvoie au dernier point de contrôle.

### Légende (identique dans les deux couches sauf mention)

| Car. | Élément | Remarques |
|---|---|---|
| `.` | vide | |
| `#` | sol / bloc plein | dessiné par `renderTerrain` |
| `=` | plateforme traversable par dessous | on monte à travers, on tient dessus ; dessinée par `renderTerrain` |
| `^` | éclats de verre (dégât) | à poser sur un sol ; zone dangereuse = moitié basse de la case |
| `o` | pièce | 100 par niveau, 20 par arène de boss, 50 par niveau bonus (deux couches confondues) |
| `S` | échantillon rare | exactement 3 par niveau, au moins 1 dans la couche `micro` ; aucun dans boss/bonus |
| `Z` | zone d'observation | appuyer sur Zoom dedans bascule de couche, Lumi garde sa position. La case d'arrivée et celle du dessus doivent être libres (ni `#`, `x`, `h`) dans l'autre couche, avec un appui en dessous. Pour revenir, il faut une `Z` dans la couche micro |
| `C` | point de contrôle | couche normale, sur une case posée sur un sol |
| `P` | départ de Lumi | exactement 1, couche normale |
| `F` | fin de niveau | exactement 1 pour `level`/`bonus`, couche normale ; absent des arènes |
| `K` | ancre du boss (bas-centre) | arène de boss uniquement, 1 seule |
| `a` | Amorce (marcheur) | en couche micro, devient une Bactérie (même comportement) |
| `b` | Bulle de tampon (flotte de haut en bas) | en couche micro, devient un Virus (même comportement) |
| `p` | Plasmide (roule) | |
| `M` | bande d'électrophorèse verticale | plateforme mobile de 2 tuiles de large (case et case de droite) ; la case indique le **point bas** ; monte de `rangeTiles` puis redescend |
| `H` | bande horizontale | 2 tuiles de large ; la case indique le **point gauche** ; va à droite de `rangeTiles` puis revient |
| `h` | plaque chauffante | bloc plein ; cycle froid → tiède (annonce) → chaud (dégât si on est dessus) ; toutes en rythme |
| `x` | bloc fragile (boîtes de cônes) | bloc plein, cassé par une lamelle |
| `+` | cœur (soin) | |

Les identifiants des pièces et des échantillons sont leur **ordre d'apparition** : on parcourt la couche `normal` ligne par ligne (de haut en bas, de gauche à droite), puis la couche `micro` de la même façon. La 1re pièce rencontrée a l'id 0.

## D3 — Réglages et capacités de Lumi

Valeurs dans `data/balance.json` (gravité 1800 px/s², tuile 64 px). Repères pour le level design :

- Corps de Lumi : 48 × 92 px → il faut **2 cases** de hauteur libre pour passer.
- Saut complet : environ 3,3 tuiles de haut. Marche franchissable : 3 tuiles au maximum, **2 sur le chemin principal**.
- Saut en longueur (même hauteur) : environ 4,5 tuiles. Trou sûr sur le chemin principal : **3 tuiles au plus**.
- Saut plané (maintenir le saut en chute, une fois par saut, 1,2 s à 90 px/s de chute) : jusqu'à environ 9 tuiles de trou. Trou à planer sur le chemin principal : **6 tuiles au plus**.
- Lamelles : 3 en réserve, recharge 1,5 s chacune, portée environ 10 tuiles en ligne droite.
- Écraser un ennemi en lui sautant dessus le met hors d'état de nuire et fait rebondir Lumi. Une lamelle élimine Amorce/Bactérie et Bulle/Virus, et étourdit un Plasmide 3 s (on peut alors se tenir dessus).
- 3 cœurs. Contact latéral avec un ennemi, éclats de verre, plaque chaude, tir du boss : −1 cœur, recul, 1,2 s d'invulnérabilité. À 0 cœur : retour au point de contrôle, cœurs pleins, objets ramassés conservés.

## D4 — Contrat graphique (`src/art/index.js`)

Tout est dessiné sur des canvas puis enregistré avec `scene.textures.addCanvas(key, canvas)` ; les images multiples sont des **frames nommées** (`texture.add(frameName, 0, x, y, w, h)`). Les SVG de `assets/icons/` sont chargés par la scène Boot avant l'appel.

```js
export function generateTextures(scene)            // synchrone, une seule fois au démarrage
export function renderTerrain(scene, rows, themeId, keyPrefix) // → [{ key, x, y, width, height }]
export function renderBackground(scene, themeId)   // → [{ key, scrollFactor, y }] du plus lointain au plus proche
```

- `renderTerrain` dessine **uniquement** `#` et `=` d'une couche (`rows` = tableau de chaînes D2), en morceaux de 2048 px de large au plus ; `x`, `y` = position en pixels du coin haut-gauche de chaque morceau. Bloc plein : silhouette fusionnée avec bordure blanche et ombre, dessus décoré (paillasse, carrelage…). `=` : planche fine sur la moitié haute de la case.
- `renderBackground` : textures de 2048 × 720 px répétables horizontalement, affichées en TileSprite fixe à l'écran avec défilement `scrollX × scrollFactor` (facteurs entre 0,05 et 0,6).
- Thèmes v1 : `w1` (biologie moléculaire, paillasses, gels, thermocycleurs, tons bleu pétrole / blanc / rose gel) et `micro-w1` (vue au microscope : cellules, membranes, lumière transmise, tons verts et ambrés). Prévoir l'ajout facile des thèmes `w2`…`w7`.

### Textures attendues de `generateTextures`

Origine indiquée = point d'ancrage utilisé par le code (`0.5,1` = milieu du bas).

| Clé | Frames | Taille d'une frame | Origine | Contenu |
|---|---|---|---|---|
| `lumi` | `idle-0` `idle-1` `run-0`…`run-3` `jump` `fall` `glide-0`…`glide-2` `throw` `hurt` `zoom` `win` | 128×128 | 0.5,1 | Lumi regardant à droite, centré, bas du socle à 8 px du bas du cadre, hauteur 100–110 px. `glide-*` : tourelle d'objectifs en rotation |
| `coin` | `coin-0`…`coin-5` | 48×48 | 0.5,0.5 | pièce qui pivote (tranche visible) |
| `sample` | `sample-0` `sample-1` | 56×72 | 0.5,0.5 | échantillon rare (tube lumineux), 2 états de lueur |
| `zone` | `zone-0` `zone-1` | 128×48 | 0.5,1 | zone d'observation au sol (anneau de lentille lumineux) |
| `checkpoint` | `off` `on` | 64×128 | 0.5,1 | point de contrôle (fanion sur portoir) |
| `goal` | — | 128×192 | 0.5,1 | fin de niveau (porte de labo) |
| `lamelle` | — | 40×16 | 0.5,0.5 | lamelle de verre lancée |
| `heart` | `full` `empty` | 48×48 | 0.5,0.5 | cœur-lentille (HUD et soin) |
| `amorce` | `walk-0` `walk-1` `stun` | 72×56 | 0.5,1 | amorce d'ADN marcheuse |
| `bacterie` | `walk-0` `walk-1` `stun` | 72×56 | 0.5,1 | version micro de l'amorce |
| `bulle` | `float-0` `float-1` `pop` | 64×64 | 0.5,0.5 | bulle de tampon |
| `virus` | `float-0` `float-1` `pop` | 64×64 | 0.5,0.5 | version micro de la bulle |
| `plasmide` | `roll` `stun` | 72×72 | 0.5,0.5 | anneau de plasmide (la rotation est faite en code) |
| `band` | — | 128×32 | 0,0 | bande d'électrophorèse (plateforme mobile) |
| `hotplate` | `cold` `warm` `hot` | 64×64 | 0,0 | plaque chauffante |
| `fragile` | — | 64×64 | 0,0 | bloc fragile (boîtes de cônes en carton) |
| `spikes` | — | 64×64 | 0,0 | éclats de verre dans la moitié basse |
| `thermo` | `idle` `heat` `cold` `open` `hurt` `ko` | 320×288 | 0.5,1 | boss Thermocycleur fou ; en `open`, couvercle levé, ouverture visible centrée vers (160, 70) |
| `thermo-tube` | — | 40×56 | 0.5,0.5 | tube PCR lancé par le boss |
| `fx` | `confetti-0`…`confetti-3` `dust` `spark` `steam` | 24×24 | 0.5,0.5 | particules |
| `ui-panel` | — | 96×96 | — | carte papier pour NineSlice (coins de 32 px) |
| `ui-button` | `idle` `hover` `down` | 320×88 | 0.5,0.5 | bouton papier (le texte est ajouté en code) |
| `ui-round` | `idle` `down` | 112×112 | 0.5,0.5 | bouton tactile rond |
| `ui-icon` | `left` `right` `jump` `throw` `zoom` `pause` `sound-on` `sound-off` `lang` `back` `lock` `check` `star` `clock` `shield` `book` `play` `restart` | 64×64 | 0.5,0.5 | pictogrammes |
| `ui-coin` | — | 40×40 | 0.5,0.5 | pièce du HUD |
| `ui-sample` | `on` `off` | 40×48 | 0.5,0.5 | échantillon du HUD |
| `ui-lamelle` | `on` `off` | 28×14 | 0.5,0.5 | réserve de lamelles du HUD |
| `map-bg` | — | 1280×720 | 0,0 | fond de la carte des mondes (tableau de liège / plan de l'institut), sans les nœuds |
| `map-node` | `locked` `open` `done` | 120×120 | 0.5,0.5 | socle d'un monde |
| `world-icon` | `w1`…`w7` | 80×80 | 0.5,0.5 | ADN, lentille, flocon, tube, agenda, feuille, tas de papiers |
| `level-node` | `locked` `open` `done` `boss` `bonus` | 88×88 | 0.5,0.5 | nœud de niveau |
| `title-bg` | — | 1280×720 | 0,0 | fond de l'écran titre |
| `story` | `1` `2` `3` | 960×440 | 0.5,0.5 | planches d'intro : institut en ordre avec Lumi ; le Grand Désordre disperse les add-ons ; Lumi part |
| `desordre` | — | 256×256 | 0.5,0.5 | portrait du Grand Désordre (feuilles, post-it, tableurs ; comique) |
| `badge-<id>` | — | 160×160 | 0.5,0.5 | médaillon papier avec l'icône d'add-on (`eln`, `photobank`, `logger`, `lsm`, `scheduler`, `plants`) |
| `badge-unknown` | — | 160×160 | 0.5,0.5 | médaillon vide (non trouvé) |
| `grail` | — | 400×240 | 0.5,0.5 | logo LabCollector doré sur socle |
| `vignette-micro` | — | 1280×720 | 0,0 | cache circulaire d'oculaire pour la vue microscope (centre transparent) |
| `grain` | — | 256×256 | 0,0 | grain de papier répétable, à superposer en faible opacité |

SVG à fournir dans `assets/icons/` : `logo.svg`, `logo-gold.svg` (logo LabCollector redessiné, viewBox de rapport 2117:496), `addon-eln.svg`, `addon-photobank.svg`, `addon-logger.svg`, `addon-lsm.svg`, `addon-scheduler.svg`, `addon-plants.svg` (glyphes de la police LabCollector, viewBox carré). Boot les charge sous les clés `logo`, `logo-gold`, `addon-<id>`.

## D5 — Contrat audio (`src/core/audio.js`)

```js
export function unlock()                 // à appeler au premier geste (crée/reprend l'AudioContext)
export function playSfx(name)
export function playMusic(trackId)       // fondu enchaîné ; même piste déjà jouée → ne fait rien
export function stopMusic(fadeMs = 600)
export function setMicroMode(on)         // filtre la musique en vue microscope (assourdie, réverbérée)
export function setMuted(bool)
export function isMuted()
export function setVolumes({ music, sfx }) // 0..1
```

- `name` : `jump`, `glide`, `land`, `throw`, `hit`, `stomp`, `coin`, `sample`, `addon`, `zoomIn`, `zoomOut`, `hurt`, `heal`, `checkpoint`, `break`, `bossHit`, `bossRoar`, `bossAttack`, `levelClear`, `worldOpen`, `uiMove`, `uiSelect`, `uiBack`, `pause`.
- `trackId` : `title`, `map`, `w1`, `boss`, `victory`. Prévoir `w2`…`w7` plus tard.
- Aucun appel ne doit lever d'erreur si l'audio n'est pas débloqué ou indisponible : il ne se passe simplement rien.

## D6 — Sauvegarde et règles pures (`src/rules/`)

Forme d'une sauvegarde (version 1) :

```json
{
  "version": 1,
  "levels": {
    "w1-1": { "cleared": true, "coins": [0, 1, 5], "samples": [0, 2], "bestTimeMs": 123456, "chrono": true, "noDamage": false }
  },
  "bosses": { "w1": true },
  "addons": ["eln"],
  "grail": false,
  "seenIntro": true,
  "updatedAt": "2026-11-16T15:00:00.000Z"
}
```

- `coins` et `samples` : ids (D2) déjà ramassés, sans doublon. Une pièce déjà ramassée réapparaît en transparence et ne compte plus.
- Les pièces d'une arène sont sous `levels["w1-boss"]`, celles d'un bonus sous `levels["w1-bonus"]`. `updatedAt` est posé par `src/core/storage.js`, jamais par les règles.

API attendue (fonctions pures, sans mutation de l'entrée) :

```js
// save.js
export const SAVE_VERSION = 1
export function createSave()
export function migrateSave(raw)                  // objet inconnu, null, ancienne version → sauvegarde valide v1
// progression.js
export function totalCoins(save)
export function worldRequirement(worldId, worlds) // → { coins, boss, addons }
export function isWorldUnlocked(save, worldId, worlds)
export function isLevelUnlocked(save, levelId, worlds)
// completion.js
export function completion(save, worlds)          // → { percent, parts: { coins, samples, items, challenges } } ; chaque part = { got, total }
// levelResult.js
export function applyLevelResult(save, levelId, result)   // result = { cleared, coins, samples, timeMs, parTimeMs, damageTaken }
export function applyBossResult(save, worldId, worlds)     // boss vaincu → bosses[worldId], addon du monde (ou grail pour w7)
```

- `worlds` = contenu de `data/worlds.json`.
- Ouverture des niveaux d'un monde : le niveau 1 dès que le monde est ouvert ; le niveau n+1 quand le niveau n est terminé ; l'arène quand les 3 niveaux sont terminés ; le bonus quand les 9 échantillons du monde sont trouvés. Un monde dont `playable` est `false` n'est jamais ouvert.
- Complétion : totaux tirés du catalogue de `worlds.json` (pas des fichiers de niveaux) ; `percent` = entier arrondi vers le bas, 100 seulement quand tout est fait.
- Défis : par niveau normal, `chrono` (temps ≤ `parTimeSec`) et `noDamage` (niveau fini sans perdre de cœur) ; par monde, bonus terminé.

## D7 — Textes

`data/i18n/fr.json` et `en.json` : objets plats `clé → texte`, paramètres `{nom}`. Module `src/core/i18n.js` : `t(clé, paramètres)`, `setLang('fr'|'en')`, `getLang()`. Aucune chaîne visible en dur dans les scènes.

## D9 — Serveur de développement (16/11/2026)

- L'Apache LabCollector répond **200 avec une page HTML** pour un fichier absent. La scène Boot vérifie donc le type de contenu de chaque fichier facultatif (niveaux, SVG) avant de le charger ; un fichier manquant est simplement ignoré.
- `.htaccess` envoie `Cache-Control: no-cache` : un simple rechargement montre la dernière version des fichiers.
- Paramètres d'URL : `?debug` affiche les zones de collision, `?dev` expose le jeu dans la console (`window.__lcq`).
- Le Thermocycleur fou est géré par la scène Level (type `boss`), pas par une scène séparée.

## D11 — Ajouts pour le monde 2 (16/11/2026)

### Niveaux (complète D2)

| Ajout | Effet |
|---|---|
| `~` | **plateforme floue** : purement décorative, on passe à travers. Elle signale qu'une plateforme solide existe dans l'autre couche aux mêmes cases (en général `~` en couche normale, `=` en couche micro). Dessinée par `renderTerrain`. |
| `"dark": [[c0, c1], …]` | colonnes (bornes incluses) où la couche normale est une **chambre noire** : l'écran s'assombrit sauf un halo autour de Lumi (lumière de l'oculaire, rayon ≈ 4 tuiles). Les échantillons rares et les Reflets brillent à travers le noir. Pas d'effet en couche micro. |
| `"boss": "thermo" \| "objectif"` | pour `type: "boss"`, le boss de l'arène (défaut `thermo`). |

`data/levels/index.json` liste les identifiants des niveaux qui existent. Le jeu ne charge que ceux-là (pas de 404 pour un bonus encore absent) et `tools/validate-levels.mjs` vérifie que la liste correspond exactement aux fichiers.

**Apparence des ennemis par thème** (même comportement que D3) :

| Thème | `a` (marcheur) | `b` (flotteur) | `p` (rouleur) |
|---|---|---|---|
| `w1` | `amorce` | `bulle` | `plasmide` |
| `w2` | `poussiere` (mouton de poussière) | `reflet` (reflet lumineux, brille dans le noir) | `lentille` (petite lentille qui roule) |
| couches micro | `bacterie` | `virus` | `plasmide` |

**Arène de l'Objectif flou** (`w2-boss`, 20×11) : sol en ligne 10, murs en colonnes 0 et 19, `P` à gauche, 20 pièces. Le boss **vole** : `K` marque le **centre** de sa position haute (ligne 3, colonnes 9-10). Il patrouille horizontalement à cette hauteur, lance des rayons de lumière verticaux (annoncés par un trait), lâche des moutons de poussière, puis **descend de 3 tuiles pour faire la mise au point** : il est alors vulnérable (lamelle lancée en sautant dans sa lentille, en bas du sprite, ou saut sur son dessus depuis une plateforme). Prévoir 2 ou 3 plateformes `=` en lignes 6-7 pour pouvoir lui sauter dessus.

### Art (complète D4)

- Thèmes `w2` (salle d'imagerie et chambre noire : paillasses sombres, microscopes, écrans d'images, lames porte-objet, lumière inactinique ambre-rouge, bleu nuit, touches de cyan) et `micro-w2` (fluorescence : fond sombre, noyaux bleus, cytoplasmes verts et rouges lumineux). Doivent rester lisibles même assombris par la chambre noire.
- `renderTerrain` dessine aussi `~` : planche translucide aux bords flous et au contour pointillé, visiblement « pas nette ».

| Clé | Frames | Taille | Origine | Contenu |
|---|---|---|---|---|
| `poussiere` | `walk-0` `walk-1` `stun` | 72×56 | 0.5,1 | mouton de poussière grincheux |
| `reflet` | `float-0` `float-1` `pop` | 64×64 | 0.5,0.5 | reflet de lumière (étoile/éclat), lumineux |
| `lentille` | `roll` `stun` | 72×72 | 0.5,0.5 | petite lentille ronde (la rotation est faite en code) |
| `objectif` | `idle` `charge` `focus` `hurt` `ko` | 320×288 | 0.5,0.5 | objectif de microscope géant qui flotte ; `idle` flou (contours doublés), `charge` qui rougeoie avant les rayons, `focus` net avec la lentille brillante en bas (zone vulnérable : les 140 px du bas, centrés), `ko` |
| `beam` | `warn` `fire` | 96×720 | 0.5,0 | rayon vertical : `warn` trait fin pointillé, `fire` colonne de lumière pleine |

### Son (complète D5)

- Piste `w2` (salle d'imagerie : mystérieux et feutré, cliquetis d'obturateur, petites notes de verre).
- Bruitages `beamWarn`, `beamFire`, `focus` (mise au point du boss), `darkIn` (entrée dans une chambre noire).

## D10 — Rendu HD (16/11/2026)

- Les scènes, la physique, les niveaux et le contrat D4 restent en **coordonnées logiques 1280×720**.
- `src/core/hd.js` calcule l'échelle de rendu R (1 à 2) d'après la taille de la fenêtre et la densité de pixels de l'écran ; `?hd=1`, `?hd=1.5` ou `?hd=2` la force. Le canvas fait 1280R × 720R.
- Chaque scène appelle `setupCamera(this)` (zoom R, centrée sur 640×360) ; la scène Level zoome de R et suit Lumi. Un objet `scrollFactor 0` se place avec `fixedX()` / `fixedY()`.
- L'art dessine R fois plus grand sans changer son code de dessin : `makeCanvas` crée un canvas R× avec un contexte pré-mis à l'échelle (ombres et `drawImage` d'un canvas HD corrigés). Les frames sont ensuite « logicalisées » : elles échantillonnent la zone HD mais s'affichent à la taille D4. Les SVG sont rastérisés à R× puis logicalisés de la même façon.
- Plafonds mémoire : terrain à 1,5× au plus (seul le niveau en cours reste en mémoire), fonds à 1,25× au plus, grain à 1×.
- Pas de `TileSprite` pour les textures HD (il recopie la zone de la frame) : les fonds de niveau sont deux images côte à côte décalées pour la parallaxe.
- Textes Phaser créés avec `resolution: R`.

## D8 — Profondeurs d'affichage (`src/config.js`)

Fond 0–9, terrain 20, objets 30, ennemis 40, Lumi 50, effets 60, vignette micro 90. Le HUD et les boutons tactiles sont dans une scène superposée (`Hud`).

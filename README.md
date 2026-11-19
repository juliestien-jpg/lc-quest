# LabosSystem Quest

Jeu de plateforme web en « papier découpé ». Lumi, le microscope vert de LabosSystem, traverse des laboratoires pour reprendre au Grand Désordre les add-ons qu'il a dispersés, puis récupérer le logo LabosSystem doré.

**Jouer en ligne : https://juliestien-jpg.github.io/lc-quest/**

Tout est dessiné et synthétisé en code (Canvas/SVG, Web Audio) avec [Phaser 3](https://phaser.io). Aucune dépendance à installer, aucun build, aucun code serveur : le dossier est un site statique.

## Jouer localement

Le jeu doit être servi en HTTP (les modules ES ne se chargent pas en ouvrant `index.html` par double-clic). N'importe quel serveur statique convient, par exemple :

```bash
python -m http.server 8000
```

puis ouvrir http://localhost:8000/. Sur le poste de développement, l'Apache local le sert aussi à http://localhost/labmate_paper/.

Paramètres d'URL utiles : `?debug` affiche les zones de collision, `?dev` expose le jeu dans la console (`window.__lcq`), `?canvas` force le rendu Canvas utilisé quand WebGL manque.

## Commandes

Node 18 ou plus suffit, sans `npm install` :

```bash
npm test
```

```bash
npm run validate-levels
```

## Contrôles

| Action | Clavier | Tactile |
|---|---|---|
| Courir | ← → (ou Q D) | Croix gauche |
| Sauter / saut plané (maintenir) | Espace, ↑ ou Z | Bouton A |
| Lancer une lamelle | X ou J | Bouton B |
| Zoom microscopique (dans une zone d'observation) | C ou K | Bouton Zoom |

## Contenu

7 mondes (biologie moléculaire, imagerie, biobanque −80 °C, labo d'analyses, plateforme d'instruments, serre & aquariums, QG du Grand Désordre), 21 niveaux, 7 arènes de boss et 7 niveaux bonus. Chaque boss garde l'icône d'un add-on LabosSystem (ELN, Photobank, Data Logger, LSM, Scheduler, Plants Manager) ; le dernier garde le logo LabosSystem doré. À 100 % de complétion, Lumi doré se débloque dans la Collection.

## Sur téléphone ou tablette

- Le premier toucher sur l'écran titre passe le jeu en plein écran, en paysage ; le bouton aux quatre coins (écran titre et pause) l'active ou le quitte.
- Dans Chrome Android, « Ajouter à l'écran d'accueil » installe le jeu, qui s'ouvre alors directement en plein écran.
- Safari et iOS ne sont pas pris en charge.

## Documentation

- [docs/concept.md](docs/concept.md) : concept, mondes, progression
- [docs/decisions.md](docs/decisions.md) : décisions techniques (organisation, format des niveaux, sauvegarde)

## Licences

© 2026 juliestien-jpg, tous droits réservés. On peut jouer au jeu en ligne et lire son code sur GitHub ; toute copie, modification, redistribution ou reprise du jeu, de son concept ou de son code source est interdite sans accord écrit. Conditions complètes, en français et en anglais : [LICENSE](LICENSE).

Phaser est distribué sous licence MIT : voir [vendor/LICENSE-phaser.md](vendor/LICENSE-phaser.md). LabosSystem, son logo et les noms des add-ons appartiennent à AgileLabo.

---

## English summary

LabosSystem Quest is a paper-cutout style web platformer built with Phaser 3. Lumi, LabosSystem's green microscope, travels through lab worlds to recover the add-ons scattered by the Great Mess. All graphics and sounds are generated in code; there is no build step and no server code.

- **Play online:** https://juliestien-jpg.github.io/lc-quest/
- **Play locally:** serve the folder over HTTP (for example `python -m http.server 8000`) and open http://localhost:8000/. Opening `index.html` directly from disk does not work.
- **Commands:** `npm test` runs the Node tests, `npm run validate-levels` checks the level files. No `npm install` needed.
- **Controls:** arrows or Q/D to run, Space/↑/Z to jump (hold to glide), X/J to throw a slide, C/K to zoom inside an observation zone. Touch buttons appear on touch screens.
- **Content:** 7 worlds, 21 levels, 7 boss arenas and 7 bonus levels; Golden Lumi unlocks at 100% completion.
- **Mobile:** the first tap on the title screen switches to fullscreen landscape; the four-corner button toggles it. In Chrome Android, "Add to Home screen" installs the game in fullscreen mode. Safari/iOS are not supported.
- **License:** Phaser is MIT-licensed, see `vendor/LICENSE-phaser.md`. LabosSystem, its logo and add-on names belong to AgileLabo.

# LabCollector Quest

Jeu de plateforme web en « papier découpé ». Lumi, le microscope vert de LabCollector, traverse des laboratoires pour reprendre au Grand Désordre les add-ons qu'il a dispersés, puis récupérer le logo LabCollector doré.

**Jouer en ligne : https://juliestien-jpg.github.io/lc-quest/**

Tout est dessiné et synthétisé en code (Canvas/SVG, Web Audio) avec [Phaser 3](https://phaser.io). Aucune dépendance à installer, aucun build, aucun code serveur : le dossier est un site statique.

## Jouer localement

Le jeu doit être servi en HTTP (les modules ES ne se chargent pas en ouvrant `index.html` par double-clic). N'importe quel serveur statique convient, par exemple :

```bash
python -m http.server 8000
```

puis ouvrir http://localhost:8000/. Sur le poste de développement, l'Apache de LabCollector le sert aussi à http://localhost/labmate_paper/.

Paramètres d'URL utiles : `?debug` affiche les zones de collision, `?dev` expose le jeu dans la console (`window.__lcq`).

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

## Documentation

- [docs/concept.md](docs/concept.md) : concept, mondes, progression
- [docs/decisions.md](docs/decisions.md) : décisions techniques (organisation, format des niveaux, sauvegarde)

## Licences

Phaser est distribué sous licence MIT : voir [vendor/LICENSE-phaser.md](vendor/LICENSE-phaser.md). LabCollector, son logo et les noms des add-ons appartiennent à AgileBio.

---

## English summary

LabCollector Quest is a paper-cutout style web platformer built with Phaser 3. Lumi, LabCollector's green microscope, travels through lab worlds to recover the add-ons scattered by the Great Mess. All graphics and sounds are generated in code; there is no build step and no server code.

- **Play online:** https://juliestien-jpg.github.io/lc-quest/
- **Play locally:** serve the folder over HTTP (for example `python -m http.server 8000`) and open http://localhost:8000/. Opening `index.html` directly from disk does not work.
- **Commands:** `npm test` runs the Node tests, `npm run validate-levels` checks the level files. No `npm install` needed.
- **Controls:** arrows or Q/D to run, Space/↑/Z to jump (hold to glide), X/J to throw a slide, C/K to zoom inside an observation zone. Touch buttons appear on touch screens.
- **License:** Phaser is MIT-licensed, see `vendor/LICENSE-phaser.md`. LabCollector, its logo and add-on names belong to AgileBio.

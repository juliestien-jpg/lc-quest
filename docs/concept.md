# LabCollector Quest — document de concept

> Version 0.3 — 16 novembre 2026. Rassemble les décisions de cadrage. Les valeurs chiffrées (seuils, poids de complétion) sont adoptées et seront affinées pendant les essais.

## 1. Le jeu en une phrase

Lumi, le microscope vert de LabCollector, traverse six laboratoires en papier découpé pour reprendre au Grand Désordre les add-ons qu'il a dispersés, puis récupère le Graal : le logo LabCollector doré.

Le style s'inspire de l'ambiance des jeux de plateforme en papier découpé (dioramas, carton, contours blancs). Personnages, niveaux et mécaniques sont originaux : aucun élément n'est repris d'un jeu existant.

## 2. Décisions de cadrage

| Sujet | Décision |
|---|---|
| Public | Marketing / salons, clients LabCollector, équipe interne |
| Première version | Tranche verticale : monde 1 complet et soigné, sur la base technique définitive |
| Lancement | Servi en HTTP : Apache LabCollector (`http://localhost/labmate_paper`) ou hébergeur statique public. Pas d'ouverture par double-clic sur `index.html` |
| Contrôles | Clavier PC + tactile (mobile/tablette en paysage). Pas de manette en v1 |
| Navigateurs testés | Chrome, Edge, Firefox sur ordinateur ; Chrome sur tablette Android. Safari et iOS ne sont pas testés |
| Versionnement | Pas de dépôt git pour l'instant |
| Technologie | Phaser 3, embarqué dans le projet, aucun serveur ni build |
| Graphismes | Tout dessiné en code (Canvas/SVG), style papier découpé |
| Icônes d'add-ons | Glyphes de la police vectorielle `labcollector-font` de LabCollector |
| Mondes | 6 mondes de laboratoire + 1 monde final (Graal) |
| Pouvoirs | Saut plané, zoom microscopique, lancer de lamelles |
| Difficulté | Douce (pas de game over) + défis optionnels pour les 100 % |
| Adversaires | Ennemis + un boss par monde, gardien de l'icône |
| Pièces | Comptent dans les 100 % et ouvrent les mondes |
| 100 % | Pièces + 6 icônes et Graal + objets cachés + défis |
| Graal | Logo LabCollector doré (trophée) + skin « Lumi doré » à 100 % |
| Histoire | Antagoniste récurrent : le Grand Désordre |
| Langues | Français + anglais, avec sélecteur |
| Son | Musique et bruitages synthétisés en code (Web Audio) |
| Nom | **LabCollector Quest**, héros **Lumi** |

## 3. Histoire

Le Grand Désordre est une créature faite de feuilles volantes, de post-it, de tableurs mal tenus et de tubes sans étiquette. Il a envahi l'institut et dispersé les add-ons qui gardaient chaque laboratoire en ordre. Sans eux, les échantillons se perdent et les plannings débordent.

Lumi, le microscope vert de LabCollector, part les récupérer un par un. Une fois les six réunis, le QG du Grand Désordre s'ouvre. Le vaincre libère le logo LabCollector doré et l'ordre revient dans l'institut.

Mise en scène : une planche d'intro, une courte réplique du Grand Désordre avant chaque boss, une planche de fin. Tous les textes existent en français et en anglais.

## 4. Lumi : déplacements et pouvoirs

| Action | Clavier | Tactile | Détail |
|---|---|---|---|
| Courir | ← → (ou Q D) | Croix gauche | Accélération courte, arrêt net |
| Sauter | Espace / ↑ / Z | Bouton A | Hauteur selon la durée d'appui, petite tolérance au bord des plateformes |
| Saut plané | Maintenir le saut en l'air | Maintenir A | La tourelle d'objectifs tourne comme une hélice ; chute ralentie pendant environ 1,2 s, une fois par saut |
| Lancer de lamelles | X / J | Bouton B | Lamelle de verre lancée droit devant ; 3 en réserve, recharge automatique. Étourdit les ennemis, touche les cibles et interrupteurs |
| Zoom microscopique | C / K, dans une zone d'observation | Bouton Zoom | Bascule le décor en « vue au microscope » : cellules et bactéries géantes servent de plateformes, chemins, pièces et échantillons cachés |

- Vie : 3 cœurs-lentilles. Toucher un ennemi enlève 1 cœur ; tomber dans le vide renvoie au dernier point de contrôle avec 1 cœur en moins.
- À 0 cœur : retour au dernier point de contrôle, cœurs remplis. Les objets ramassés sont conservés. Pas de game over.
- Zones d'observation : cercles lumineux au sol, placés par le level design. Le zoom n'est pas utilisable partout, ce qui permet de construire des énigmes précises.

## 5. Les mondes

Chaque monde : 3 niveaux + 1 arène de boss + 1 niveau bonus (défi). Chaque monde introduit une mécanique qui lui est propre.

| # | Monde | Mécanique propre | Ennemis (exemples) | Boss | Récompense |
|---|---|---|---|---|---|
| 1 | Biologie moléculaire | Bandes d'électrophorèse qui migrent (plateformes mobiles), plaques chauffantes en rythme | Amorces, bulles de tampon, plasmides roulants | Le Thermocycleur fou | Icône **ELN** |
| 2 | Imagerie & microscopie | Chambres noires éclairées par l'oculaire ; plateformes floues qui deviennent solides en zoom | Moutons de poussière, reflets | L'Objectif flou | Icône **Photobank** |
| 3 | Biobanque −80 °C | Sol givré glissant, vapeurs d'azote qui portent le saut plané, racks-ascenseurs | Givrons, tubes orphelins | Le Congélateur en alarme | Icône **Data Logger** |
| 4 | Laboratoire d'analyses | Tapis convoyeurs, centrifugeuses tournantes, portes ouvertes en tirant une lamelle sur un lecteur de code-barres | Bouchons sauteurs, codes-barres illisibles | L'Automate emballé | Icône **LSM** |
| 5 | Plateforme d'instruments | Blocs d'agenda qui apparaissent et disparaissent selon les créneaux horaires | Réservations en double, câbles | Le Séquenceur surbooké | Icône **Scheduler** |
| 6 | Serre & aquariums | Nage et flottaison, plantes-tremplins, bulles | Pucerons, algues, poissons-bulles | La Plante non référencée | Icône **Plants Manager** |
| 7 | QG du Grand Désordre | Mélange des mécaniques précédentes, piles de dossiers qui s'effondrent | Post-it volants, tableurs rebelles | Le Grand Désordre | **Logo LabCollector doré** |

## 6. Progression

### Ouverture des mondes

Un monde s'ouvre quand le boss du monde précédent est vaincu **et** que le total de pièces atteint le seuil. Les seuils représentent un peu plus de 40 % des pièces disponibles jusque-là : on progresse sans tout ramasser, mais pas en fonçant tout droit. Valeurs adoptées, à affiner pendant les essais.

| Monde | Condition |
|---|---|
| 1 | Ouvert dès le départ |
| 2 | Boss 1 + 150 pièces |
| 3 | Boss 2 + 320 pièces |
| 4 | Boss 3 + 480 pièces |
| 5 | Boss 4 + 640 pièces |
| 6 | Boss 5 + 800 pièces |
| 7 | Les 6 icônes + 960 pièces |

Contenu par monde : 100 pièces par niveau, 20 dans l'arène du boss, 50 dans le niveau bonus, soit 370 pièces par monde.

### Complétion à 100 %

| Élément | Quantité totale | Poids |
|---|---|---|
| Pièces | 2 590 (7 mondes × 370) | 30 % |
| Échantillons rares cachés (3 par niveau, souvent en vue microscope) | 63 | 25 % |
| Icônes d'add-ons + Graal | 7 | 25 % |
| Défis : chrono et « sans dégât » par niveau, niveaux bonus terminés | 42 + 7 | 20 % |

- Le niveau bonus d'un monde s'ouvre quand ses 9 échantillons rares sont trouvés.
- Le pourcentage s'affiche sur la carte des mondes, dans le menu pause et sur l'écran de sauvegarde.
- Récompenses : logo LabCollector doré après le boss final ; skin « Lumi doré » à 100 %.

### Fiches add-on

À chaque icône récupérée, une courte fiche (2 ou 3 phrases, en français et en anglais) présente ce que fait réellement l'add-on dans LabCollector. Les fiches restent consultables depuis la collection. Elles ne décrivent que des fonctionnalités vérifiées dans la documentation ou le code de LabCollector.

## 7. Direction artistique « papier découpé » en code

Tout est dessiné au démarrage du jeu sur des canvas hors écran, puis transformé en textures Phaser. Seuls les icônes d'add-ons et le logo sont des fichiers SVG.

- **Découpe** : chaque élément a une bordure blanche épaisse, comme du papier découpé aux ciseaux, et une ombre portée douce, décalée vers le bas à droite.
- **Matière** : léger grain de papier et de carton (bruit généré en code), bords très légèrement irréguliers.
- **Profondeur** : 4 à 5 plans en parallaxe. Les plans du fond sont plus petits, plus pâles et moins détaillés, comme un diorama.
- **Vie** : petits balancements, objets qui oscillent sur une tige, pièces qui pivotent en montrant leur tranche.
- **Lumi** : redessiné en vecteur d'après le microscope du logo LabCollector (verts `#8CC63F` / `#A8D84E`), avec des yeux sur le bras.
- **Icônes d'add-ons** : tracés repris des glyphes `eln`, `photobank`, `logger`, `lsm`, `scheduler`, `plants` de `lab/layout2018/css/icons/labcollector-font-icons/labcollector-font.svg`, extraits une fois pour toutes en fichiers SVG dans `assets/icons/`, puis posés sur une pastille papier en relief.
- **Logo LabCollector** : aucune version vectorielle n'existe dans l'installation (seulement un PNG 2117×496). Il est redessiné en SVG (microscope + mot), en version normale pour l'écran titre et dorée pour le Graal.
- **Palette par monde** : chaque labo a sa couleur dominante (bleu froid pour la biobanque, ambre pour la chambre noire, vert d'eau pour la serre…).

## 8. Architecture technique

### Contraintes

- Le jeu est servi en HTTP : Apache LabCollector en local (`http://localhost/labmate_paper`) ou hébergeur statique public. L'ouverture par double-clic sur `index.html` n'est pas prise en charge.
- Aucun code serveur, aucune étape de build : le dossier se copie tel quel.
- Code en modules ES natifs (`<script type="module">`, `import` / `export`). Phaser 3.90 (dernière version de la branche 3) est chargé par une balise `<script>` classique depuis `vendor/phaser.min.js` (environ 1,2 Mo) et utilisé via la variable globale `Phaser`.
- Les données (mondes, niveaux, textes) sont des fichiers JSON, et les icônes des fichiers SVG, chargés par le loader de Phaser.
- Les règles pures (complétion, seuils d'ouverture, sauvegarde) sont des modules sans dépendance à Phaser, que les tests Node importent directement.
- Un mode hors ligne (PWA) reste possible plus tard sur le site public.

### Organisation proposée

```
labmate_paper/
  index.html              point d'entrée : charge Phaser, puis src/main.js en module ES
  vendor/phaser.min.js
  src/
    main.js               configuration Phaser (1280×720, mise à l'échelle FIT, physique Arcade)
    core/                 sauvegarde, i18n, audio Web Audio, entrées clavier + tactile, calcul de complétion
    art/                  fonctions de dessin papier, Lumi, ennemis, décors par monde
    scenes/               Boot, Titre, Carte des mondes, Niveau, Boss, Pause, Complétion
  data/                   mondes et niveaux (JSON), textes fr.json / en.json
  assets/icons/           icônes d'add-ons (extraites de la police LabCollector) et logo redessiné, en SVG
  docs/concept.md
  tests/                  tests Node (sans navigateur) des règles pures : complétion, seuils, sauvegarde
```

### Points clés

- **Niveaux** : grilles ASCII lisibles dans des fichiers JSON (un tableau de lignes par couche), avec deux couches par niveau (normale et microscope). Exemple de légende : `#` sol, `o` pièce, `S` échantillon rare, `Z` zone d'observation, `C` point de contrôle, `E` ennemi.
- **Sauvegarde** : `localStorage`, 3 emplacements, numéro de version pour migrer les anciennes sauvegardes. Attention : la progression est propre à chaque navigateur et à chaque adresse (localhost et le site public ont chacun leur sauvegarde).
- **Tactile** : boutons virtuels multipoints affichés seulement sur écran tactile, invitation à tourner l'écran en portrait, bouton plein écran.
- **Audio** : petit synthétiseur Web Audio (musique en boucle par monde et bruitages), démarré au premier geste du joueur, bouton muet.
- **Textes** : aucun texte en dur dans les scènes ; tout passe par les fichiers `fr` et `en`.

## 9. Tranche verticale (v1) : contenu et critères d'acceptation

**Contenu**

- Écran titre (FR/EN, son, choix d'un emplacement de sauvegarde), planche d'intro.
- Carte des mondes avec les 7 mondes visibles : le monde 1 jouable, les autres verrouillés avec leur condition affichée.
- Monde 1 « Biologie moléculaire » : 3 niveaux, arène du Thermocycleur fou, icône ELN et sa fiche add-on.
- Les trois pouvoirs, pièces, échantillons rares, défis chrono et « sans dégât ».
- Pause, écran de fin de niveau (pièces, échantillons, défis), pourcentage de complétion calculé sur le jeu entier.
- Hors v1 : le niveau bonus du monde 1, les mondes 2 à 7, la boutique de skins.

**Critères d'acceptation**

1. Le jeu démarre sans erreur console via `http://localhost/labmate_paper`, dans Chrome, Edge et Firefox, et le même dossier fonctionne une fois copié sur un hébergeur statique.
2. 60 images/s sur un portable de bureau courant ; au moins 30 images/s sur une tablette récente de milieu de gamme.
3. Le monde 1 se termine de bout en bout ; l'icône ELN apparaît dans la collection ; le monde 2 affiche son seuil.
4. La progression survit à la fermeture de l'onglet ; les 3 emplacements et la remise à zéro fonctionnent.
5. Chaque texte visible existe en français et en anglais.
6. Le niveau 1 se termine entièrement au tactile, sur tablette Android en paysage.
7. Les règles pures (complétion, seuils d'ouverture, migration de sauvegarde) sont couvertes par des tests Node.

## 10. Décisions complémentaires

- **Logo** : redessiné en vecteur (voir section 7).
- **Marque** : pas de validation marketing ; l'équipe projet décide de l'usage du logo, des icônes et des noms d'add-ons.
- **Mode salon** : pas de mode kiosque pour l'instant.
- **Fiches add-on** : oui (voir section 6).
- **Équilibrage** : seuils d'ouverture et poids de complétion de la section 6 adoptés pour démarrer.
- **Agents** : les agents de `.claude/agents/` sont réécrits pour ce jeu.

Aucune question de cadrage ne reste ouverte.

## 11. À faire en fin de conception

- **Plein écran sur mobile** (demandé le 16/11/2026) : sur téléphone et tablette, le jeu doit pouvoir occuper tout l'écran, sans la barre d'adresse ni l'interface du navigateur autour. Pistes : bouton plein écran (API Fullscreen, déclenchée par un geste), verrouillage en paysage une fois en plein écran, et manifeste web (`display: fullscreen`) pour l'ajout à l'écran d'accueil. Cible : Chrome Android (Safari et iOS hors périmètre).

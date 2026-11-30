# EBIOS RM Graph : évaluation de l'existant et feuille de route

> Périmètre : `ebios-rm-graph.html` (fichier unique d'environ 7 700 lignes, dérivé de seb1k/EBIOS-RM-Graph, basé sur le guide ANSSI EBIOS RM v1.5).
> Cible : outil **autonome, hors ligne, mono-fichier, tout navigateur récent**, aligné sur le guide ANSSI EBIOS RM de janvier 2025 (édition « collection »).
>
> ⚠️ Le PDF du guide 2025 n'a pas pu être téléchargé depuis l'environnement d'analyse (hôte réseau bloqué). Les points d'alignement méthodologique ci-dessous reposent sur la structure établie de la méthode (5 ateliers, cycles stratégique/opérationnel, échelles G1-G4 / V1-V4, CTRE, PACS). Chaque point marqué **[à vérifier 2025]** doit être confronté au guide avant implémentation.

---

## 1. Synthèse

| Axe | État actuel | Note |
|---|---|---|
| Portabilité / autonomie | Fichier HTML unique, aucune dépendance externe, ouverture en `file://` | 🟢 Très bon socle |
| Couverture méthode | Ateliers 1 à 5A-5D couverts ; 5E/5F vides ; biens supports absents ; atelier 4 simplifié | 🟠 Partielle |
| Ergonomie / didactique | Infobulles ponctuelles, exemples SR/OV et valeurs métier ; pas de guidage pas à pas | 🟠 |
| Graphes et figures | Radars SR/OV, cartographie de dangerosité, schéma stratégique, graphe opérationnel, matrice de risques : bons rendus mais non exportables | 🟢/🟠 |
| Commentaires / contexte | Un champ « Notes » global et une justification SR/OV ; rien par élément ni par atelier | 🔴 |
| Suivi de l'avancement | Aucun indicateur de complétude, aucune validation | 🔴 |
| Export / import | JSON par téléchargement + lien `#autoload` compressé ; pas d'autosauvegarde, pas de versionnement du format | 🟠 |
| Rapport final | Inexistant | 🔴 |
| Robustesse / sécurité | État stocké dans le DOM ; injections HTML ; calcul de vraisemblance erroné | 🔴 |

**Recommandation** : conserver la promesse « un seul fichier HTML hors ligne », mais **refondre le cœur en modèle de données explicite** (état JSON unique, versionné, rendu dérivé). C'est le prérequis de toutes les autres améliorations, rapport final compris : aujourd'hui, aucune vue ne peut lire « l'analyse » sans parcourir le DOM d'une autre vue.

---

## 2. Évaluation détaillée de l'existant

### 2.1 Points forts à préserver
- **Zéro dépendance** : CSS/JS inline, LZString embarqué, base MITRE ATT&CK traduite et mappée sur les phases EBIOS (Connaître / Rentrer / Trouver / Exploiter).
- **Saisie visuelle** : glisser-déposer des actions élémentaires (4.A), flèches entre bulles, redimensionnement des colonnes.
- **Calculs automatiques** : niveau de menace des parties prenantes `(Dépendance × Pénétration) / (Maturité × Confiance)`, seuils paramétrables, propagation de la gravité ER → scénario stratégique → risque.
- **Figures natives SVG** : radars de pertinence SR/OV, cartographie de dangerosité en cercles concentriques, matrice gravité × vraisemblance.
- **Référentiels d'aide** : exemples de valeurs métier, de SR/OV, échelles de cotation affichées dans les popups.

### 2.2 Défauts structurels (bloquants pour la suite)

| # | Constat | Localisation | Impact |
|---|---|---|---|
| S1 | **L'état vit dans le DOM** (`dataset`, `innerText`, index de lignes/cellules). `saveJSON()` sérialise des cellules par position (`tr.cells[5]`…), `loadJSON()` rejoue des clics simulés. | `saveJSON` l.1057, `loadJSON` l.1327 | Fragile : tout changement d'UI casse le format ; impossible de générer un rapport ou des contrôles de cohérence sans dupliquer la logique. |
| S2 | **Atelier 3.C sauvegardé en `innerHTML` brut**, puis réinjecté au chargement. | l.1176, l.1532 | Injection de script via un fichier JSON importé. |
| S3 | **Textes saisis réinjectés en `innerHTML`** (SR, OV, valeurs métier, synthèse 3.B, 3.C…). | l.2214-2237, 3064, 3135, 3386, 3825… | XSS stocké. Combiné à `#autoload=` (chargement automatique depuis l'URL), **un lien piégé exécute du code** à l'ouverture. |
| S4 | **Lien de partage** : en `file://`, l'URL générée pointe vers `seb1k.github.io` (site tiers) et embarque toute l'analyse dans l'URL. | `clickiconshare` l.6584 | Contraire à l'objectif d'autonomie ; données sensibles exposées dans l'historique, les messageries, les outils de proxy. |
| S5 | **Format JSON non versionné**, accès sans garde (`savedata.at1a.divppl.forEach`…). | `loadJSON` | Un ancien fichier ou un fichier partiel fait planter le chargement. |
| S6 | **Pas d'autosauvegarde** : un F5 ou une fermeture d'onglet perd tout le travail. | — | Risque de perte de données en atelier. |
| S7 | Identifiants générés par `Math.random().toString(36)` et références croisées par sélecteur CSS sur ces id. | multiples | Collisions possibles, sélecteurs cassés si un id commence par un chiffre. |

### 2.3 Écarts fonctionnels et méthodologiques

**Atelier 1 (Cadrage et socle)**
- Pas de **missions**, ni de **biens supports** (ni de leur propriétaire), ni de lien valeur métier → biens supports. **[à vérifier 2025]**
- Événements redoutés : impact en texte libre, sans **critère de sécurité** (D/I/C/T…), sans catégories d'impact structurées.
- **Échelle de gravité** figée (1-4) et non personnalisable ; pas d'échelle documentée dans l'étude.
- Socle : liste de référentiels et statut, mais pas de **liste des écarts** avec justification et lien vers le PACS.
- RACI par atelier : présent (bon point).

**Atelier 2 (Sources de risque)**
- Pertinence via motivation / ressources / activité : présente. Pas de champ de **caractérisation libre** de la SR (mode opératoire type, ressources…).

**Atelier 3 (Scénarios stratégiques)**
- Cartographie de dangerosité : conforme. Pas de distinction **interne / externe** des parties prenantes ni de catégorie normalisée.
- Scénarios stratégiques : chemins d'attaque saisis en texte ; la gravité est héritée de l'ER, ce qui est correct.
- Mesures sur l'écosystème : la menace résiduelle est calculée, mais les mesures ne sont pas reprises dans le PACS de l'atelier 5.

**Atelier 4 (Scénarios opérationnels)**
- **Un seul canevas global** pour tous les scénarios : la méthode attend **un scénario opérationnel par chemin d'attaque stratégique** retenu. Aujourd'hui, le lien se fait vers un couple SR/OV et non vers le chemin d'attaque 3.B.
- **Bug de calcul de vraisemblance** (`at4b_pathbulleID`, l.5432) : `vmax` n'est jamais mis à jour, `vmaxSTD` reçoit à chaque tour la valeur du nœud courant. La vraisemblance affichée est donc celle de **l'avant-dernière action**, ni le minimum (maillon faible d'une séquence) ni le maximum (alternatives). Les valeurs sont en plus comparées comme des chaînes.
- Échelle de probabilité 0-4 alors que la vraisemblance est en V1-V4 : la conversion n'est pas explicite.
- Seule la **méthode standard** est proposée (pas d'expresse ni d'avancée avec difficulté technique). **[à vérifier 2025]**
- Pas de **biens supports** sur les actions élémentaires, donc pas de traçabilité vers l'atelier 1.

**Atelier 5 (Traitement du risque)**
- Cartographie du risque initial et stratégie de traitement : présentes.
- Mesures (5.C) : responsable, coût/complexité, échéance. Manquent le **statut**, les **freins/difficultés**, le type de mesure (gouvernance, protection, défense, résilience), l'agrégation avec les mesures 3.C et les écarts du socle : il n'y a donc pas de **PACS** consolidé.
- Risque résiduel : réévaluation manuelle G/V, sans lien avec les mesures qui la justifient.
- **5.E Suivi** et **5.F Surveillance** : menus désactivés, aucun contenu (cadre de suivi, indicateurs, revue, cycles stratégique et opérationnel).

**Transverse**
- Aucune **progression** ni **contrôle de cohérence** (ER sans gravité, SR/OV retenu sans scénario, scénario sans vraisemblance, risque sans traitement…).
- Pas de **commentaires par élément**, de **compte rendu d'atelier** (date, participants présents, décisions, hypothèses), ni de pièces jointes.
- Aucun **rapport**, aucune **feuille d'impression** (`@media print` absent), figures non exportables.
- Pas d'annuler/rétablir ; suppressions sans confirmation dans la plupart des vues.
- Accessibilité : navigation à la souris uniquement (`onmousedown`), couleur seule pour porter l'information.

---

## 3. Propositions d'amélioration par fonctionnalité

Priorités : **P0** = socle indispensable, **P1** = forte valeur, **P2** = confort.

### 3.1 Conduite des ateliers
- **P0** : modèle de données unique (§4), navigation pilotée par l'état et non par le DOM.
- **P1** : **mode « conduite d'atelier »** : pour chaque atelier, un écran d'ouverture (objectifs, participants attendus d'après le RACI, données d'entrée issues des ateliers précédents, livrables attendus), puis les étapes, puis une **clôture** (décisions, points ouverts, validation datée).
- **P1** : **compte rendu d'atelier** généré automatiquement (participants présents, durée, éléments créés ou modifiés, décisions).
- **P1** : distinction **cycle stratégique / cycle opérationnel** : dates de revue, historique des cycles, comparaison entre deux versions de l'étude. **[à vérifier 2025]**
- **P2** : minuteur et ordre du jour par atelier, mode présentation plein écran pour animer en salle.

### 3.2 Saisie didactique et exhaustive
- **P0** : compléter le métamodèle : missions, **biens supports** (type, propriétaire, localisation), critères de sécurité des ER, écarts du socle, scénario opérationnel ↔ chemin d'attaque stratégique, actions élémentaires ↔ biens supports, mesures ↔ risques ↔ écarts.
- **P0** : corriger le calcul de vraisemblance (min sur une séquence, max entre alternatives), proposer les méthodes **expresse / standard / avancée**. **[à vérifier 2025]**
- **P1** : **échelles paramétrables** (gravité, vraisemblance, menace, seuils, acceptabilité) stockées dans l'étude et reprises dans le rapport.
- **P1** : **aide contextuelle** sur chaque champ : définition ANSSI, exemple, erreur fréquente ; panneau latéral « Comprendre l'étape ».
- **P1** : **bibliothèques** importables : valeurs métier et biens supports types, SR/OV types, parties prenantes types, mesures (guide d'hygiène ANSSI, ISO 27002), MITRE ATT&CK déjà présent ; catalogues sous forme de JSON séparés et importables pour rester hors ligne.
- **P1** : **assistants** (« wizards ») : création d'un scénario stratégique en 3 clics (SR/OV retenu → ER → parties prenantes), création d'un scénario opérationnel prérempli depuis le chemin d'attaque.
- **P2** : annuler/rétablir, raccourcis clavier, recherche globale.

### 3.3 Production des graphes et figures
- **P0** : rendu des figures **à partir de l'état**, en fonctions pures `state → SVG`, réutilisées à l'écran et dans le rapport.
- **P1** : **export SVG et PNG** de chaque figure (sérialisation SVG ; PNG via `<canvas>`, sans dépendance).
- **P1** : figures manquantes : graphe de traçabilité (valeur métier → bien support → ER → SR/OV → scénario → risque → mesure), cartographie du **risque résiduel** à côté du risque initial avec flèches de déplacement, **planning du PACS** (Gantt par échéance), radar de couverture du socle.
- **P1** : atelier 4 : **un canevas par scénario opérationnel**, mise en évidence du chemin le plus vraisemblable, légende CTRE.
- **P2** : thème d'impression noir et blanc, motifs en plus des couleurs (accessibilité).

### 3.4 Commentaires et contexte
- **P0** : champ `notes` (Markdown léger) et **hypothèses** sur **chaque entité** (ER, SR/OV, partie prenante, scénario, action, risque, mesure).
- **P1** : **fil de commentaires** horodaté avec auteur (choisi dans la liste des participants), statut ouvert/résolu, filtre « points ouverts ».
- **P1** : **contexte de l'étude** structuré : objet, périmètre, hors-périmètre, contraintes, hypothèses, références documentaires, niveau de sensibilité de l'étude.
- **P2** : pièces jointes légères (images, schémas d'architecture) encodées en base64 dans le JSON, avec une limite de taille.

### 3.5 Avancement
- **P0** : **moteur de règles de complétude** par atelier (ex. « ≥ 1 valeur métier », « chaque ER a une gravité », « chaque SR/OV retenu est couvert par ≥ 1 scénario stratégique », « chaque risque élevé a ≥ 1 mesure »).
- **P1** : barre de progression par atelier dans le menu, **tableau de bord** de l'étude (compteurs, alertes, éléments orphelins), états « brouillon / en revue / validé » par atelier.
- **P1** : **contrôles de cohérence** cliquables qui renvoient vers l'élément fautif.

### 3.6 Export et import
- **P0** : **autosauvegarde** locale (IndexedDB, repli `localStorage`), liste des études récentes, restauration après crash.
- **P0** : format JSON **versionné** (`schemaVersion`), **migrations** (dont import des fichiers de la version actuelle), validation à l'import avec rapport d'erreurs, et assainissement systématique (aucun `innerHTML` sur des données utilisateur).
- **P0** : supprimer la dépendance à `seb1k.github.io` ; remplacer le lien `#autoload` par un export de fichier (ou un lien explicite « autonome » avec avertissement de confidentialité, désactivé par défaut).
- **P1** : export **CSV/TSV** des registres (ER, SR/OV, risques, PACS) pour tableur ; export **Markdown**.
- **P1** : **chiffrement optionnel** du fichier exporté (WebCrypto AES-GCM + PBKDF2, natif au navigateur) pour les études sensibles.
- **P2** : fusion de deux fichiers (travail en parallèle sur des ateliers différents) ; diff entre versions.

### 3.7 Rapport final agrégé
- **P0** : générateur de **rapport HTML imprimable** (feuille `@media print`, sauts de page, en-têtes et pieds de page, table des matières, numérotation) → « Imprimer en PDF » natif du navigateur, donc sans aucune dépendance.
- Structure proposée, alignée sur les livrables des ateliers **[à vérifier 2025]** :
  1. Page de garde (organisation, étude, version, date, sensibilité), historique des versions, diffusion.
  2. Synthèse managériale : cartographie des risques initiaux et résiduels, top risques, mesures prioritaires, décision d'acceptation.
  3. Cadre de l'étude : objectifs, participants (RACI), calendrier des ateliers, hypothèses, échelles utilisées.
  4. Atelier 1 : missions, valeurs métier, biens supports, ER et gravité, socle et écarts.
  5. Atelier 2 : SR/OV identifiés, évaluation (radars), SR/OV retenus et justification.
  6. Atelier 3 : cartographie de l'écosystème, parties prenantes critiques, scénarios stratégiques (schémas), mesures sur l'écosystème.
  7. Atelier 4 : scénarios opérationnels (graphes CTRE), vraisemblance et justification.
  8. Atelier 5 : stratégie de traitement, PACS, risques résiduels, cadre de suivi.
  9. Annexes : registres complets, commentaires ouverts, traçabilité, référentiels.
- **P1** : options de génération (sections incluses, niveau de détail, logo, mention de classification).
- **P2** : export **.docx/.odt** pour retouche : nécessite d'embarquer une bibliothèque (taille importante) ; à proposer en module optionnel. Le HTML imprimable reste la voie par défaut.

---

## 4. Architecture cible (toujours un seul fichier HTML)

```
src/
  model/       schema.js (types + schemaVersion), migrations.js, defaults (échelles ANSSI)
  store/       store.js (état unique, actions, undo/redo), persist.js (IndexedDB/autosave)
  logic/       menace.js, vraisemblance.js, completude.js, coherence.js
  views/       at1…at5, dashboard, rapport (rendu à partir de l'état)
  figures/     radarSROV.js, dangerosite.js, strategique.js, operationnel.js, matrice.js → SVG
  io/          import.js (validation + assainissement), export-json/csv/md, crypto.js
  data/        mitre-ebios.json, bibliothèques
build/         inline → dist/ebios-rm.html (fichier unique)
tests/         tests unitaires des calculs et des migrations, tests Playwright de bout en bout
```

- **Sans framework lourd** : JavaScript natif en modules (éventuellement une micro-bibliothèque de rendu < 10 ko), assemblé par un script d'inlining pour produire **un seul `.html`**. Le fichier livré reste ouvrable en `file://`, sans réseau.
- **Sécurité** : construction du DOM par `textContent` / `createElement` uniquement ; en-tête CSP par `<meta http-equiv="Content-Security-Policy">` interdisant toute connexion sortante (`connect-src 'none'`), ce qui garantit que les données ne quittent pas le poste.
- **Compatibilité** : cible les navigateurs « evergreen » (Chrome/Edge/Firefox/Safari des deux dernières années), test sur `file://` dans chacun d'eux.
- **Tests** : calculs (menace, vraisemblance, seuils), migrations de format, et un parcours complet atelier 1 → rapport sous Playwright.

---

## 5. Feuille de route proposée

| Lot | Contenu | Priorité |
|---|---|---|
| **L0 Correctifs immédiats** (sur le code actuel) | Calcul de vraisemblance 4.B ; assainissement des `innerHTML` ; suppression de l'`innerHTML` 3.C dans la sauvegarde ; désactivation de `#autoload` et du lien vers le site tiers ; autosauvegarde `localStorage` ; garde-fous dans `loadJSON` | P0 |
| **L1 Socle** | Modèle de données + store + persistance + import/migration du format actuel ; reprise des vues A1-A3 sur le store | P0 |
| **L2 Méthode** | Biens supports, critères ER, échelles paramétrables, atelier 4 par chemin d'attaque + méthodes de cotation, PACS consolidé, 5.E/5.F (suivi, indicateurs, cycles) | P0/P1 |
| **L3 Pilotage** | Complétude, cohérence, tableau de bord, comptes rendus d'atelier, commentaires | P1 |
| **L4 Restitution** | Rapport HTML imprimable, export des figures, CSV/Markdown, chiffrement optionnel | P0/P1 |
| **L5 Confort** | Bibliothèques, assistants, annuler/rétablir, accessibilité, docx optionnel, fusion/diff | P2 |

Le lot **L0** peut être livré tout de suite sans refonte. Les lots **L1 et L4** sont le chemin le plus court vers l'objectif « rapport final qui agrège toute l'analyse ».

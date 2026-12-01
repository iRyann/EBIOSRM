# Risk Studio — analyse de risque EBIOS RM hors ligne

Outil d'analyse de risque **autonome** : un seul fichier HTML qui s'ouvre dans n'importe quel navigateur récent, sans installation, sans serveur et **sans aucune connexion réseau**. Les données restent sur le poste.

Méthodes prises en charge :

- **EBIOS Risk Manager**, selon le guide ANSSI **version 1.5 (septembre 2024, ANSSI-PA-048)** ;
- **Obérisk** (v8, Thales / Club EBIOS) : approche agile et graphique d'EBIOS RM, menée en séances courtes autour d'affiches de notes adhésives (voir [ci-dessous](#obérisk)).

L'architecture accueille d'autres méthodes sous forme de modules (voir [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).

![Tableau de bord](docs/img/tableau-de-bord.png)

## Utilisation

1. Télécharger [`dist/risk-studio.html`](dist/risk-studio.html).
2. L'ouvrir dans le navigateur (double-clic). C'est tout.

L'étude est enregistrée automatiquement dans le stockage du navigateur. Pour la conserver, la transmettre ou l'archiver, utiliser **💾 Exporter** (fichier `.json`). Le stockage du navigateur peut être effacé (nettoyage, navigation privée) : exportez régulièrement.

Pour découvrir l'outil, chargez une **étude d'exemple** depuis l'accueil. Les exemples EBIOS RM et Obérisk portent sur le même cas fil rouge du guide ANSSI (société de biotechnologie fabriquant des vaccins), ce qui permet de comparer les deux approches.

## Fonctionnalités

**Conduite des ateliers**
- Les 5 ateliers et leurs étapes A à F, avec pour chacun les objectifs, les participants, les données d'entrée et de sortie, la durée indicative et un état (brouillon, en revue, validé).
- **Objectif de l'étude** choisi à la création (étude complète, préliminaire, socle, écosystème, audit, SOC…) selon la grille d'usages du guide.
- **Séances de travail** : présents, ordre du jour, décisions, points ouverts.

**Saisie didactique et exhaustive**
- Modèle complet du guide v1.5 :
  - atelier 1 : missions, valeurs métier, biens supports et propriétaires ; événements redoutés (critères, impacts, seuil, gravité justifiée) ; socle (référentiels, état d'application, écarts justifiés, décision de poursuite) ;
  - atelier 2 : SR/OV avec motivation, ressources, activité et pertinence ; SR/OV prioritaires ou secondaires ; croisement OV/ER ;
  - atelier 3 : parties prenantes et dangerosité, choix justifié des parties prenantes critiques, chemins d'attaque avec événements intermédiaires, mesures sur l'écosystème (seules celles mises en œuvre réduisent la dangerosité) ;
  - atelier 4 : un scénario opérationnel par chemin d'attaque, actions élémentaires sur les biens supports, opérateurs **ET / OU**, écarts du socle exploités, techniques MITRE ; vraisemblance **par actions élémentaires** (mode opératoire de moindre effort) ou **expresse** ;
  - atelier 5 : évaluation des risques, matrice de couverture des ER, stratégie de traitement, **plan de traitement du risque** (catégorie, responsable, freins, coût, échéance, statut, priorité), **fiches de risque résiduel**, indicateurs de suivi, comité, déclencheurs de surveillance.
- Aide contextuelle à chaque étape (questions à se poser, volumétrie conseillée, renvoi aux pages du guide), échelles décrites au survol des niveaux.
- **Échelles paramétrables**, pré-remplies avec celles du guide : gravité, vraisemblance, pertinence, dangerosité et seuils, matrice des niveaux de risque, acceptation.

**Graphes et figures**, exportables en SVG et PNG :
- radar de couverture du socle ;
- cartographie des sources de risque ;
- cartographie de dangerosité initiale et résiduelle ;
- schémas des scénarios stratégiques ;
- graphes d'attaque avec mise en évidence du mode opératoire de moindre effort ;
- cartographies du risque initial et résiduel.

![Scénario opérationnel](docs/img/scenario-operationnel.png)

**Commentaires et contexte** : fil de commentaires sur chaque élément et chaque étape (auteur, date, résolution), page de synthèse des points ouverts, justification attendue pour chaque cotation.

**Avancement** : contrôles de complétude et de cohérence dérivés des données de sortie du guide, avancement par étape et par atelier, tableau de bord des points d'attention avec lien vers l'élément concerné.

**Export / import**
- Fichier JSON **versionné**, validé à l'import, avec migrations et nettoyage des références orphelines.
- Exports **CSV** des registres pour les tableurs : ER, SR/OV, parties prenantes, risques, plan de traitement.
- Annuler / rétablir (Ctrl+Z / Ctrl+Y).

**Rapport final** : agrège toute l'analyse (synthèse pour la décision avec cartographies initiale et résiduelle, cadre, échelles, ateliers 1 à 5, traçabilité, séances, points ouverts). Il s'imprime en PDF depuis le navigateur ou se télécharge en HTML autonome.

## Obérisk

La méthode se choisit à la création de l'étude. Le module Obérisk reproduit la démarche des affiches. Les notes reprennent le code couleur de la méthode et se déplacent à la souris sur leurs axes ; un formulaire synchronisé accompagne chaque affiche.

- **Atelier 1** :
  - objectifs, missions et itérations ;
  - valeurs métier placées sur l'axe des besoins de sécurité (C, I, D, P) ;
  - événements redoutés générés automatiquement, un par besoin ;
  - impacts placés sur l'axe de sévérité ;
  - biens supports sur le schéma d'architecture importé, avec les éléments « bien support ou partie prenante ? » en attente de décision ;
  - socle de sécurité en grille de conformité, et vue par bien support.
- **Atelier 2** :
  - sources de risque externes, internes, accidentelles ou exclues, placées selon leur vraisemblance de passage à l'acte ;
  - couples SR/OV retenus, reportés ou exclus, identifiés R1, R2… ;
  - catalogues de sources de risque (dont un extrait du catalogue ministériel 2023) et d'objectifs visés (dont ceux propres à l'IA).
- **Atelier 3** :
  - cartographie de l'écosystème en losange (exposition × fiabilité cyber), une par état ou mode du système, avec les zones de danger calculées et des flèches vers la position visée ;
  - chemins d'attaque R1a, R1b… ;
  - **hypothèses** sur l'écosystème, de V1 à V4 ;
  - socle de sécurité de l'écosystème.
- **Atelier 4** : kill chain à 4 phases (ANSSI) ou 5 phases. Pour chaque phase : acteurs de la menace, mesures en place, actions élémentaires, mesures proposées, et vraisemblance cumulée de gauche à droite.
- **Atelier 5** :
  - registre des risques initiaux, dont la vraisemblance combine la source de risque, les hypothèses et le scénario opérationnel ;
  - cartographies initiale (avec pistes de traitement) et résiduelle ;
  - traitement en quatre colonnes, conformes à l'ISO 27005, avec reprise des mesures proposées aux ateliers 3 et 4 ;
  - registre des risques résiduels (RRx) ;
  - synthèse par atelier.
- **Rapport** : périmètre du document, méthodologie, toutes les affiches, registres et synthèse. Comme le recommande Obérisk, les noms des participants sont masqués par défaut.

![Obérisk — scénario opérationnel](docs/img/oberisk-kill-chain.png)

Obérisk est une création de Thales, diffusée par le Club EBIOS sous licence CC BY-NC-SA. Ce module en transpose la démarche sans reprendre le modèle PowerPoint ni les textes du guide (voir [src/methods/oberisk/NOTICE.md](src/methods/oberisk/NOTICE.md)).

## Sécurité et confidentialité

- Aucune requête réseau : une politique de sécurité (`connect-src 'none'`) l'interdit dans le fichier livré.
- Aucun contenu saisi ou importé n'est interprété comme du HTML (protection contre les fichiers piégés).
- Aucun lien de partage contenant les données : l'échange se fait par fichier.

## Développement

```bash
npm install
```

```bash
npm run dev        # serveur de développement (ouvre /app.html)
```

```bash
npm test           # tests unitaires (calculs, format de fichier, étude d'exemple)
```

```bash
npm run build      # produit dist/risk-studio.html (fichier unique)
```

```bash
npm run test:e2e   # parcours complet dans Chromium sur le fichier livré (nécessite Playwright)
```

Pile : TypeScript, Preact, Immer (historique d'annulation), Zod (validation des fichiers), Vite + vite-plugin-singlefile.

## Historique

L'outil d'origine (`legacy/ebios-rm-graph.html`, dérivé de seb1k/EBIOS-RM-Graph) est conservé pour référence. L'évaluation qui a motivé la refonte est disponible dans [docs/EVALUATION_ET_FEUILLE_DE_ROUTE.md](docs/EVALUATION_ET_FEUILLE_DE_ROUTE.md).

EBIOS est une marque déposée du SGDSN. L'étude d'exemple et les textes d'aide s'appuient sur le guide de l'ANSSI, publié sous Licence Ouverte / Open Licence (Etalab v1).

# Architecture

## Principes

1. **Un seul fichier, aucun réseau.** Le build produit `dist/risk-studio.html` (JS et CSS embarqués). Une politique de sécurité `connect-src 'none'` garantit qu'aucune donnée ne sort du poste. Le fichier fonctionne en `file://`.
2. **L'état est un objet JSON unique**, jamais le DOM. Les vues sont dérivées de l'état ; les figures sont des fonctions pures `données → SVG`, réutilisées à l'écran et dans le rapport.
3. **Liens par identifiant**, jamais par position. Les références orphelines sont nettoyées automatiquement (`normalize`).
4. **Noyau générique + méthodes en modules.** Le noyau ne connaît que le contrat `MethodPlugin` : il gère navigation, avancement, commentaires, séances, historique, persistance, import/export et rapport, quelle que soit la méthode.
5. **Format versionné.** Enveloppe de fichier (`formatVersion`) et données de méthode (`methodDataVersion`) migrent indépendamment.
6. **Aucun texte utilisateur interprété en HTML** (rendu Preact, pas d'`innerHTML`).

## Arborescence

```
src/
  core/                    noyau générique (indépendant de toute méthode)
    study.ts               modèle commun : étude, participants, commentaires, séances
    method.ts              contrat MethodPlugin
    registry.ts            registre des méthodes
    store.ts               état, historique annuler/rétablir (patches Immer), autosauvegarde
    persistence.ts         IndexedDB → localStorage → mémoire
    envelope.ts            format de fichier, validation, migrations
    download.ts            téléchargements locaux, CSV
  ui/                      composants réutilisables (champs, listes, commentaires, figures)
  app/                     coque : accueil, navigation, tableau de bord, séances, rapport
  figures/                 figures communes (matrice des risques, notes adhésives, glisser-déposer)
  methods/
    index.ts               enregistrement des méthodes
    oberisk/               module Obérisk (schema, calc, normalize, rules, boards/, views/, report, example)
    ebios-rm/
      schema.ts            modèle de données (Zod → types TypeScript)
      defaults.ts          échelles du guide v1.5
      calc.ts              calculs purs (pertinence, dangerosité, vraisemblance ET/OU, niveaux)
      normalize.ts         invariants (risques dérivés des chemins, références orphelines)
      rules.ts             contrôles de complétude et de cohérence
      views/               écrans des étapes 1.A → 5.F et des échelles
      figures/             figures SVG
      report.tsx           sections du rapport
      example.ts           étude d'exemple (cas fil rouge du guide)
      index.ts             définition du module (ateliers, aide, profils, CSV)
tests/
  unit/                    calculs, format de fichier, étude d'exemple (Vitest)
  e2e/smoke.mjs            parcours complet dans Chromium sur le fichier livré
```

## Ajouter une méthode

Une méthode est un objet `MethodPlugin<D>` (voir `src/core/method.ts`), où `D` est le type de ses données :

| Élément | Rôle |
|---|---|
| `id`, `label`, `reference` | Identification et référentiel méthodologique suivi |
| `dataVersion`, `createData()`, `parseData(raw, fromVersion)` | Création, migration et validation des données |
| `normalize(draft)` | Invariants réappliqués après chaque modification (facultatif) |
| `profiles` | Objectifs d'étude et ateliers ou phases à conduire |
| `workshops[].steps[]` | Phases et étapes : titre, aide, vue (`View`), détection de démarrage |
| `check(study)` | Règles de complétude et de cohérence, alimentant l'avancement et le tableau de bord |
| `report` | Sections du rapport final |
| `csvTables`, `describeTarget`, `settings`, `example` | Exports tabulaires, libellés des éléments commentés, pages de paramétrage, étude d'exemple |

Étapes :

1. Créer `src/methods/<id>/` sur le modèle de `ebios-rm/`.
2. Définir le schéma Zod des données ; les types en sont dérivés.
3. Écrire les vues avec les composants de `src/ui/` (`EntityList`, `Field`, `LevelPicker`, `MultiPick`, `Figure`, `CommentButton`…). Ils gèrent déjà les commentaires, la suppression confirmée et l'historique.
4. Enregistrer le module dans `src/methods/index.ts`.

Les composants et figures génériques (matrice gravité × vraisemblance, cartographie radiale, graphe en colonnes) sont réutilisables d'une méthode à l'autre.

### Méthodes disponibles et envisagées

- **EBIOS RM** (`methods/ebios-rm`) : saisie par formulaires et cotations, conforme au guide ANSSI v1.5.
- **Obérisk** (`methods/oberisk`) : modèle de données propre, fondé sur des positions relatives sur des axes (0-100, ramenées à G1-G4 / V1-V4), des hypothèses sur l'écosystème et une vraisemblance par phase de kill chain. Les affiches (`boards/`) sont des SVG interactifs. Les notes se déplacent par glisser-déposer (`figures/drag.ts`), et un déplacement compte pour une seule étape d'annulation, grâce au regroupement de l'historique par clé. Le module réutilise la matrice des risques partagée (`figures/RiskMatrix.tsx`) et les notes adhésives (`figures/sticky.tsx`).
- **FEROS** (fiche d'expression rationnelle des objectifs de sécurité) : un module dont les phases suivent la structure de la fiche (contexte, besoins de sécurité, menaces, objectifs de sécurité).
- **Passerelle Obérisk → EBIOS RM** : Obérisk est très proche d'EBIOS RM. Une conversion d'étude permettrait de passer d'une première itération agile à un suivi détaillé.
- **Réutilisation entre méthodes** : si plusieurs méthodes doivent partager le périmètre (valeurs métier, biens supports) ou le plan de traitement, ces éléments pourront être remontés dans le noyau sous forme de référentiels communs. On pourra aussi ajouter une fonction de conversion d'une étude vers une autre méthode. Le format de fichier le permet sans rupture (nouvelle `formatVersion` avec migration).

## Évolutions envisagées

- Cartographies résiduelles par jalon du plan de traitement (T0+3 mois, T0+6 mois…).
- Instantanés de cycle et comparaison entre deux versions de l'étude.
- Bibliothèques importables : mesures ISO 27002, guide d'hygiène ANSSI, MITRE ATT&CK.
- Édition du graphe d'attaque par glisser-déposer.
- Chiffrement optionnel des fichiers exportés (WebCrypto).
- Import des fichiers de l'outil d'origine (`legacy/`).

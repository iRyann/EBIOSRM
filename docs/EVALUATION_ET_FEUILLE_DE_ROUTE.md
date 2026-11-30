# EBIOS RM Graph : évaluation de l'existant et feuille de route

> **Suite donnée** : plutôt que de corriger l'outil existant (lot L0), le choix a été de repartir sur une base propre. Risk Studio (voir le [README](../README.md) et [ARCHITECTURE.md](ARCHITECTURE.md)) couvre les lots L1, L2, L3 et l'essentiel de L4, avec une architecture multi-méthodes. L'outil d'origine est conservé dans `legacy/`.

> **Périmètre** : `ebios-rm-graph.html` (fichier unique d'environ 7 700 lignes, dérivé de seb1k/EBIOS-RM-Graph).
> **Référentiel** : *EBIOS Risk Manager, Le Guide*, ANSSI, **version 1.5, septembre 2024** (ANSSI-PA-048, collection « Gestion des risques cyber », diffusion de janvier 2025). Les numéros de page « p. N » renvoient à ce document.
> **Cible** : outil **autonome, hors ligne, mono-fichier, utilisable dans tout navigateur récent**, couvrant toute la méthode jusqu'au rapport final.

---

## 0. Ce que change le guide v1.5 (2024) par rapport à l'édition 2018

D'après la section « Évolutions » (p. 96) et la lecture des ateliers :

- **Conformité ISO/IEC 27005:2022** affirmée ; nombreuses précisions dans chaque atelier.
- **Vocabulaire** :
  - *Plan d'amélioration continue de la sécurité (PACS)* → **Plan de traitement du risque (PTR)** ;
  - *Entité ou personne responsable* → **Propriétaire** ;
  - *Synthèse des scénarios de risque* → **Évaluation des risques**.
- **Atelier 1** : périmètre explicitement composé de **missions → valeurs métier → biens supports**, avec un **propriétaire interne/externe** (p. 20-23). L'étape de cadrage impose d'identifier **la personne qui accepte les risques résiduels** et de fixer la **durée des cycles** (communément 3 ans pour le cycle stratégique et 1 an pour le cycle opérationnel en homologation, p. 19). Le socle de sécurité se décline en **exigences applicables, état d'application, écarts justifiés, mesures complémentaires et décision de poursuivre** (p. 28-31).
- **Atelier 2** : production de couples SR/OV **prioritaires** et **secondaires à surveiller**, plus une **cartographie des sources de risque** (p. 34) ; **croisement OV/ER** obligatoire, chaque OV héritant de la gravité des ER associés (p. 40).
- **Atelier 3** : la sélection des **parties prenantes critiques (PPC)** est une **décision justifiée**, qui peut s'écarter des zones de la cartographie (p. 47). Les scénarios stratégiques distinguent **événements intermédiaires** (écosystème) et **événements redoutés** (p. 48). Les mesures sur l'écosystème ne réduisent la dangerosité **que si elles sont effectivement mises en œuvre** (p. 53, note 26).
- **Atelier 4** : en général, **un scénario opérationnel par chemin d'attaque stratégique** (p. 60). Le modèle de séquence est libre (kill chain ou autre ; l'exemple utilise Connaître / Rentrer / Trouver / Exploiter). Les **biens supports critiques** sont identifiés, les actions sont reliées par des **opérateurs ET / OU** (p. 63) et les modes opératoires doivent **éprouver les limites du socle**. La vraisemblance s'évalue soit **par action élémentaire puis globalement** (par exemple sur le mode opératoire de moindre effort), soit **en méthode expresse** par une estimation directe (p. 65). Les itérations entre ateliers 3 et 4 sont limitées à deux (p. 68).
- **Atelier 5** : six étapes A à F (p. 71). Il faut une **matrice de couverture ER ↔ scénarios de risque** (p. 73). Le PTR porte, pour chaque mesure : catégorie (**Gouvernance / Protection / Défense / Résilience**), risques associés, responsable, **freins et difficultés**, coût/complexité (+, ++, +++), charge estimée, échéance, **statut**, **priorité** (p. 77). Le guide fournit une **fiche type de risque résiduel « RR0x »** (p. 78), des **cartographies résiduelles par jalon** (T0+3 mois, T0+6 mois…), des **indicateurs de pilotage**, un **comité de pilotage** semestriel puis annuel (p. 81), et un **cadre de surveillance avec déclencheurs** répartis dans l'organisation (p. 82).
- **Usages** (p. 14-15) : une grille relie **l'objectif de l'étude** (socle seul, étude préliminaire, étude complète, orientation d'audit ou de SOC…) aux **ateliers à conduire**.

---

## 1. Synthèse

| Axe | État actuel | Note |
|---|---|---|
| Portabilité / autonomie | Fichier HTML unique, aucune dépendance externe, ouverture en `file://` | 🟢 Très bon socle |
| Couverture méthode v1.5 (2024) | Ateliers 1 à 5.D présents ; biens supports, missions, PPC, PTR complet, 5.E et 5.F absents ; atelier 4 simplifié ; vocabulaire 2018 | 🟠 Partielle |
| Ergonomie / didactique | Infobulles ponctuelles, exemples SR/OV et valeurs métier, échelles affichées ; pas de guidage pas à pas | 🟠 |
| Graphes et figures | Radars SR/OV, cartographie de dangerosité, schéma stratégique, graphe opérationnel, matrice de risques : bons rendus mais non exportables | 🟢/🟠 |
| Commentaires / contexte | Un champ « Notes » global et une justification par SR/OV ; aucune justification ailleurs, alors que le guide la demande à chaque cotation | 🔴 |
| Suivi de l'avancement | Aucun indicateur de complétude, aucune validation | 🔴 |
| Export / import | JSON par téléchargement + lien `#autoload` compressé ; pas d'autosauvegarde ni de versionnement du format | 🟠 |
| Rapport final | Inexistant | 🔴 |
| Robustesse / sécurité | État stocké dans le DOM ; injections HTML ; calcul de vraisemblance erroné | 🔴 |

**Recommandation** : conserver la promesse « un seul fichier HTML hors ligne », mais **refondre le cœur en modèle de données explicite** (état JSON unique, versionné, rendu dérivé). C'est le prérequis de toutes les autres améliorations, rapport final compris : aujourd'hui, aucune vue ne peut lire « l'analyse » sans parcourir le DOM d'une autre vue.

---

## 2. Évaluation détaillée de l'existant

### 2.1 Points forts à préserver
- **Zéro dépendance** : CSS/JS inline, LZString embarqué, base MITRE ATT&CK traduite et rangée selon les phases Connaître / Rentrer / Trouver / Exploiter.
- **Saisie visuelle** : glisser-déposer des actions élémentaires (4.A), flèches entre bulles, redimensionnement des colonnes.
- **Calculs automatiques** : dangerosité des parties prenantes `(Dépendance × Pénétration) / (Maturité × Confiance)`, seuils paramétrables, propagation de la gravité ER → scénario stratégique → risque.
- **Figures natives SVG** : radars de pertinence SR/OV, cartographie de dangerosité en cercles concentriques, matrice gravité × vraisemblance.
- **Référentiels d'aide** : exemples de valeurs métier et de SR/OV, échelles de cotation dans les popups, RACI par atelier, tableau d'acceptabilité conforme à la p. 74.

### 2.2 Défauts structurels (bloquants pour la suite)

| # | Constat | Localisation | Impact |
|---|---|---|---|
| S1 | **L'état vit dans le DOM** (`dataset`, `innerText`, index de lignes/cellules). `saveJSON()` sérialise des cellules par position (`tr.cells[5]`…) ; `loadJSON()` rejoue des clics simulés. | `saveJSON` l.1057, `loadJSON` l.1327 | Fragile : tout changement d'UI casse le format ; impossible de générer un rapport ou des contrôles de cohérence sans dupliquer la logique. |
| S2 | **Atelier 3.C sauvegardé en `innerHTML` brut**, puis réinjecté au chargement. | l.1176, l.1532 | Injection de script via un fichier JSON importé. |
| S3 | **Textes saisis réinjectés en `innerHTML`** (SR, OV, valeurs métier, synthèse 3.B, 3.C…). | l.2214-2237, 3064, 3135, 3386, 3825… | XSS stocké. Combiné à `#autoload=` (chargement automatique depuis l'URL), **un lien piégé exécute du code** à l'ouverture. |
| S4 | **Lien de partage** : en `file://`, l'URL générée pointe vers `seb1k.github.io` (site tiers) et embarque toute l'analyse dans l'URL. | `clickiconshare` l.6584 | Contraire à l'objectif d'autonomie ; données sensibles exposées dans l'historique, les messageries et les journaux de proxy. |
| S5 | **Format JSON non versionné**, accès sans garde (`savedata.at1a.divppl.forEach`…). | `loadJSON` | Un ancien fichier ou un fichier partiel fait planter le chargement. |
| S6 | **Pas d'autosauvegarde** : un F5 ou une fermeture d'onglet perd tout le travail. | — | Risque de perte de données en atelier. |
| S7 | Identifiants générés par `Math.random().toString(36)` et références croisées par sélecteur CSS sur ces id. | multiples | Collisions possibles, sélecteurs cassés si un id commence par un chiffre. |

### 2.3 Écarts avec le guide v1.5 (2024)

**Atelier 1 : Cadrage et socle de sécurité (p. 17-31)**

| Exigence du guide | Outil | Écart |
|---|---|---|
| Objectifs de l'étude, RACI, **personne qui accepte les risques résiduels**, durée des **cycles stratégique et opérationnel**, planning, **hypothèses et contraintes** (p. 19-20) | Organisation, nom, date, version, notes, RACI | Pas d'objectifs structurés, pas de décideur d'acceptation, pas de cycles, pas d'hypothèses et contraintes |
| **Missions** → **valeurs métier** (nature processus/information, description, **propriétaire**, besoins de sécurité facultatifs) → **biens supports** (description, **propriétaire interne/externe**) (p. 20-23) | Valeurs métier : simple libellé | Missions, nature, description, propriétaire et biens supports absents |
| ER par valeur métier, avec **impacts** par catégorie, **gravité**, **justification du niveau le plus grave** et **seuil de dégradation** pour la disponibilité (p. 24-27) | ER, impacts en texte libre, gravité 1-4 | Pas de critère (D/I/C/traçabilité), pas de justification, échelle G1-G4 non éditable et sans libellés |
| Socle : type et nom de référentiel, **état d'application** (vert/orange/rouge), **écarts**, **justification**, mesures complémentaires, **décision de poursuivre**, radar de couverture (p. 28-31) | Liste de socles, statut, texte libre | Pas de liste d'écarts, pas de lien vers le PTR, pas de radar |

**Atelier 2 : Sources de risque (p. 33-40)**
- Motivation / ressources / activité → pertinence, couple retenu, justification : **présents** ✅.
- Manquent : statut **secondaire à surveiller** (p. 34), qui alimente l'étape 5.F ; **cartographie des sources de risque** comme livrable nommé.
- Croisement OV/ER (2.C) : un **seul** ER par couple (bouton radio) ; le guide demande que **chaque ER soit relié à au moins un couple SR/OV et réciproquement** (p. 40). Il faut donc un lien multiple et un contrôle de couverture.

**Atelier 3 : Scénarios stratégiques (p. 41-55)**
- Cartographie de dangerosité et seuils : **présents** ✅. Les bornes d'affichage `<3` (exposition) et `<4` (fiabilité) de la légende p. 47 manquent.
- Manquent : **catégorie de partie prenante** (Clients / Partenaires / Prestataires, interne/externe), **sélection explicite des PPC** avec justification (le guide écarte P1 et F1 malgré leur zone, p. 47), **justification de chaque cotation** (p. 45).
- Scénarios : chemins d'attaque saisis en texte ; aucune distinction entre **événement intermédiaire** et **ER**, ni lien vers les PPC concernées.
- Mesures sur l'écosystème : la menace résiduelle est calculée ✅. Manquent : un indicateur « mesure mise en œuvre », car seules celles-ci réduisent la dangerosité (note 26) ; la **cartographie initial / résiduel** côte à côte (p. 55) ; la reprise dans le PTR.

**Atelier 4 : Scénarios opérationnels (p. 57-68)**
- **Un seul canevas global** : le guide attend **un scénario opérationnel par chemin d'attaque stratégique**. Le rattachement se fait aujourd'hui à un couple SR/OV, pas au chemin d'attaque 3.B.
- **Bug de calcul de vraisemblance** (`at4b_pathbulleID`, l.5432) : `vmax` n'est jamais mis à jour et `vmaxSTD` reçoit la valeur du nœud courant à chaque tour. La vraisemblance affichée est donc celle de **l'avant-dernière action**, au lieu du résultat du mode opératoire de moindre effort. Les valeurs sont en plus comparées comme des chaînes.
- La probabilité 0-4 par action ne se convertit pas explicitement en échelle **V1-V4** (p. 66).
- Manquent : **opérateurs ET / OU** ; **biens supports critiques** portés par les actions ; **méthode expresse** (cotation globale directe) ; **justification** de la vraisemblance ; contrôle de cohérence avec la pertinence SR/OV (p. 65) ; lien vers les **écarts du socle** éprouvés ; choix du **modèle de séquence**.

**Atelier 5 : Traitement du risque (p. 69-82)**

| Étape | Outil | Écart |
|---|---|---|
| A Synthèse, cartographie du risque initial, vues par SR/OV, **matrice de couverture ER** (p. 71-73) | Matrice G×V, liste des risques | Pas de vue par SR/OV, pas de matrice de couverture, pas d'insertion des risques non intentionnels issus du socle (note 35) |
| B Stratégie de traitement, seuils et acceptabilité (p. 74) | Tableau d'acceptabilité statique | Acceptabilité non calculée par risque, seuils non paramétrables, pas de décision tracée |
| C **Plan de traitement du risque** (p. 76-77) | Mesure, risques, responsable, coût, échéance | Manquent catégorie G/P/D/R, freins et difficultés, charge, **statut**, **priorité**, consolidation des mesures 1.D, 3.C et 4 |
| D Risques résiduels, **fiche RR0x**, cartographies par jalon (p. 78-80) | Réévaluation G/V manuelle | Pas de fiche (vulnérabilités résiduelles, facteurs aggravants, ER, mesures, gestion), pas de cartographie résiduelle ni de jalons |
| E Cadre de suivi : indicateurs, comité (p. 81) | Menu désactivé | Absent |
| F Surveillance : cycles, déclencheurs (p. 82) | Menu désactivé | Absent |

**Transverse**
- Vocabulaire 2018 à mettre à jour : « Synthèse » → **Évaluation des risques** ; **Plan de traitement du risque** ; **Propriétaire**.
- Pas de **profil d'étude** permettant de choisir les ateliers selon l'objectif (grille p. 14).
- Aucun contrôle de cohérence, aucune progression, aucun rapport, aucune feuille d'impression (`@media print` absent), pas d'annuler/rétablir, navigation à la souris seulement (`onmousedown`), information portée par la couleur seule.

---

## 3. Propositions d'amélioration par fonctionnalité

Priorités : **P0** = socle indispensable, **P1** = forte valeur, **P2** = confort.

### 3.1 Conduite des ateliers
- **P0** : modèle de données unique (§4) et navigation pilotée par l'état.
- **P1** : **profil d'étude** à la création (étude complète / homologation, étude préliminaire, socle seul, orientation audit ou SOC…). Les ateliers et étapes à conduire sont activés selon la grille p. 14.
- **P1** : **fiche d'atelier** reprenant la structure du guide : objectifs, participants attendus (pré-remplis depuis le RACI), **données d'entrée** (liens vers les éléments des ateliers précédents), étapes A/B/C…, **données de sortie** attendues avec cases cochées automatiquement, durée indicative.
- **P1** : **compte rendu de séance** : date, présents, éléments créés ou modifiés, décisions (par exemple « PPC retenues », « poursuite malgré écarts du socle »), points ouverts.
- **P1** : **cycles** : durées des cycles stratégique et opérationnel saisies en 1.A, prochaines échéances de revue calculées, historique des cycles (instantanés de l'étude) et comparaison entre deux cycles.
- **P2** : suivi des itérations entre ateliers 3 et 4 (deux maximum, p. 68), mode présentation pour animer en salle.

### 3.2 Saisie didactique et exhaustive
- **P0** : compléter le métamodèle selon le guide (voir §2.3) :
  - missions ; valeurs métier (nature, description, propriétaire, besoins D/I/C/T) ; biens supports (type numérique / physique / organisationnel, propriétaire interne/externe) ;
  - ER avec critère, catégories d'impact, justification et seuil de dégradation ; socle : exigences, état, écarts, justification, décision ;
  - SR/OV prioritaire ou secondaire ; liens multiples OV ↔ ER ;
  - parties prenantes avec catégorie, interne/externe, justification, statut PPC ;
  - chemins d'attaque avec événements intermédiaires et ER ;
  - scénarios opérationnels par chemin, actions élémentaires ↔ biens supports, opérateurs ET / OU ;
  - mesures avec catégorie G/P/D/R, origine (1.D, 3.C, 4, 5), statut, priorité, freins, charge.
- **P0** : corriger la vraisemblance. Calcul par actions élémentaires : **min le long d'une séquence ET, max entre branches OU**, ce qui donne le mode opératoire de moindre effort. Ajouter la **méthode expresse** (V1-V4 saisi directement) et une justification obligatoire.
- **P1** : **échelles paramétrables** (gravité G1-G4, vraisemblance V1-V4, pertinence, dangerosité et seuils, acceptabilité), pré-remplies avec les grilles du guide (p. 26, 66, 74) et reprises telles quelles dans le rapport.
- **P1** : **aide contextuelle** sur chaque champ : définition (glossaire p. 85-94), question à poser (« À quoi sert l'objet de l'étude ? »…), exemple issu du cas de la société de biotechnologie, volumétrie conseillée (5 à 10 valeurs métier, 3 à 6 SR/OV, 1 à 3 chemins par SR/OV, 1 à 3 biens supports par valeur métier).
- **P1** : **étude exemple** chargeable : le cas fil rouge du guide (biotechnologie / vaccins), pour l'apprentissage et la démonstration.
- **P1** : **bibliothèques** importables en JSON : catégories de SR/OV, parties prenantes types, référentiels du socle (guide d'hygiène en 42 mesures, ISO 27002:2022), mesures, MITRE ATT&CK (déjà présent).
- **P1** : **assistants** : scénario stratégique depuis un SR/OV retenu (choix de la valeur métier, de l'ER et des PPC) ; scénario opérationnel pré-créé pour chaque chemin d'attaque.
- **P2** : annuler/rétablir, raccourcis clavier, recherche globale.

### 3.3 Production des graphes et figures
- **P0** : figures produites par des fonctions pures `état → SVG`, réutilisées à l'écran et dans le rapport.
- **P1** : **export SVG et PNG** de chaque figure (sérialisation SVG ; PNG via `<canvas>`, sans dépendance).
- **P1** : figures prévues par le guide et absentes :
  - **radar de couverture du socle** (Kiviat, p. 29) ;
  - **cartographie des sources de risque** (p. 34) ;
  - **cartographie de dangerosité initiale et résiduelle** (p. 55) ;
  - **graphe de scénario stratégique** (SR → PPC → événements intermédiaires → valeurs métier / ER, p. 50-51) ;
  - **graphe d'attaque opérationnel** par chemin, avec ET / OU ;
  - **cartographie du risque initial et résiduel** en grille, radar ou **diagramme de Farmer**, et **par jalon** du PTR (p. 72, 79-80) ;
  - **matrice de couverture ER ↔ risques** (p. 73).
- **P1** : figures de pilotage : avancement du PTR par statut, **planning du PTR** (Gantt par échéance), traçabilité valeur métier → bien support → ER → SR/OV → scénario → risque → mesure.
- **P2** : thème d'impression noir et blanc, motifs en plus des couleurs (accessibilité).

### 3.4 Commentaires et contexte
- **P0** : champ **justification** sur chaque cotation, comme le demande le guide à chaque atelier (gravité p. 27, pertinence p. 39, dangerosité p. 45, PPC p. 47, vraisemblance p. 67), et champ **notes** sur chaque entité.
- **P1** : **fil de commentaires** horodaté avec auteur (choisi parmi les participants), statut ouvert / résolu et filtre « points ouverts » (par exemple « canal caché préexistant : reste à approfondir », p. 64).
- **P1** : **contexte de l'étude** structuré : objet, objectifs, périmètre et hors-périmètre, hypothèses, contraintes, références (cartographie du SI, études antérieures intégrées au socle, p. 31), niveau de sensibilité de l'étude.
- **P2** : pièces jointes légères (schémas, vue écosystème de la cartographie du SI) encodées en base64 avec une limite de taille.

### 3.5 Avancement
- **P0** : **règles de complétude** dérivées des « données de sortie » de chaque atelier, par exemple :
  - 1 : chaque valeur métier a au moins un bien support et un propriétaire ; chaque ER a une gravité justifiée ; chaque écart du socle a une décision ;
  - 2 : chaque ER est couvert par un SR/OV et réciproquement ;
  - 3 : chaque SR/OV retenu a de 1 à 3 chemins d'attaque ; chaque PPC est justifiée ;
  - 4 : chaque chemin retenu a un scénario opérationnel coté ;
  - 5 : chaque risque a une acceptabilité ; chaque risque non acceptable a au moins une mesure ; chaque mesure a un responsable et une échéance.
- **P1** : barre de progression par atelier dans le menu, **tableau de bord** (compteurs, alertes, éléments orphelins), état « brouillon / en revue / validé » par atelier.
- **P1** : **contrôles de cohérence** cliquables : vraisemblance éloignée de la pertinence SR/OV, mesure 3.C non mise en œuvre mais prise en compte dans la dangerosité, ER de gravité forte absent de tout scénario.

### 3.6 Export et import
- **P0** : **autosauvegarde** locale (IndexedDB, repli sur `localStorage`), liste des études récentes, restauration après fermeture inattendue.
- **P0** : format JSON **versionné** (`schemaVersion`) avec **migrations**, dont l'import des fichiers produits par la version actuelle. Validation à l'import avec rapport d'erreurs, et suppression de tout `innerHTML` alimenté par des données.
- **P0** : supprimer la dépendance à `seb1k.github.io` ; désactiver `#autoload` par défaut et le remplacer par l'export de fichier, avec un avertissement de confidentialité s'il est conservé.
- **P1** : export **CSV** des registres (ER, SR/OV, parties prenantes, risques, **PTR**) pour tableur ou outil de suivi existant, puisque le guide recommande de réutiliser le formalisme de suivi de l'organisation (p. 78). Export **Markdown** de l'étude.
- **P1** : **chiffrement optionnel** du fichier exporté (WebCrypto AES-GCM + PBKDF2, natif au navigateur) pour les études sensibles.
- **P2** : fusion de deux fichiers (ateliers menés en parallèle) ; comparaison entre deux versions ou deux cycles.

### 3.7 Rapport final agrégé
- **P0** : générateur de **rapport HTML imprimable** : feuille `@media print`, sauts de page, en-têtes et pieds de page, table des matières, numérotation. La sortie PDF passe par « Imprimer en PDF » du navigateur, sans aucune dépendance.
- Structure proposée, calquée sur les données de sortie de chaque atelier du guide :
  1. **Page de garde** (organisation, objet, version, date, sensibilité), historique des versions, liste de diffusion.
  2. **Synthèse pour la direction / commission d'homologation** : cartographies du risque initial et résiduel, risques non acceptables, décisions d'acceptation et **signataire** (identifié en 1.A), mesures prioritaires du PTR.
  3. **Cadre de l'étude** : objectifs, profil d'étude et ateliers conduits, RACI, cycles, calendrier des séances, hypothèses et contraintes, **échelles utilisées**.
  4. **Atelier 1** : missions, valeurs métier et biens supports (fiches type p. 22-23), ER et gravité, socle (tableau et radar), écarts et décisions.
  5. **Atelier 2** : SR/OV, évaluation et justification, SR/OV prioritaires et secondaires, cartographie des SR, croisement OV/ER.
  6. **Atelier 3** : cartographie de dangerosité, PPC retenues et justification, scénarios stratégiques (graphes et tableau de synthèse p. 52), mesures sur l'écosystème et dangerosité résiduelle.
  7. **Atelier 4** : scénarios opérationnels (graphes), tableau de vraisemblance globale justifiée (p. 67).
  8. **Atelier 5** : évaluation des risques et matrice de couverture ER, stratégie de traitement, **plan de traitement du risque**, **fiches RR**, cartographies résiduelles par jalon, **cadre de suivi** (indicateurs, comité) et **surveillance** (cycles, déclencheurs).
  9. **Annexes** : registres complets, traçabilité, commentaires ouverts, comptes rendus de séance, glossaire.
- **P1** : options de génération (sections incluses, niveau de détail, logo, mention de classification), et **rapport de cycle** limité aux évolutions depuis la revue précédente.
- **P2** : export **.docx / .odt** pour retouche. Il faut alors embarquer une bibliothèque volumineuse ; à proposer en module optionnel. Le HTML imprimable reste la voie par défaut.

---

## 4. Architecture cible (toujours un seul fichier HTML)

```
src/
  model/       schema.js (entités + schemaVersion), migrations.js, defaults.js (échelles du guide v1.5)
  store/       store.js (état unique, actions, annuler/rétablir), persist.js (IndexedDB, autosave)
  logic/       dangerosite.js, vraisemblance.js (ET/OU, expresse), acceptabilite.js, completude.js, coherence.js
  views/       at1…at5, tableau-de-bord, rapport (rendu à partir de l'état)
  figures/     radar.js, dangerosite.js, strategique.js, operationnel.js, matrice.js, farmer.js → SVG
  io/          import.js (validation + assainissement), export-json/csv/md, crypto.js
  data/        mitre-ebios.json, bibliothèques, etude-exemple-biotech.json
build/         assemblage → dist/ebios-rm.html (fichier unique)
tests/         tests unitaires (calculs, migrations) + parcours Playwright atelier 1 → rapport
```

- **Sans framework lourd** : JavaScript natif en modules, éventuellement avec une micro-bibliothèque de rendu de moins de 10 ko, assemblés par un script d'inlining en **un seul `.html`**. Ce fichier reste ouvrable en `file://`, sans réseau.
- **Sécurité** : DOM construit uniquement par `textContent` / `createElement`. Une `<meta http-equiv="Content-Security-Policy">` interdit toute connexion sortante (`connect-src 'none'`), ce qui garantit que les données ne quittent pas le poste.
- **Compatibilité** : navigateurs « evergreen » (Chrome, Edge, Firefox, Safari des deux dernières années), testés en `file://`.

---

## 5. Feuille de route

| Lot | Contenu | Priorité |
|---|---|---|
| **L0 Correctifs immédiats** (sur le code actuel) | Calcul de vraisemblance 4.B ; échappement des `innerHTML` ; sauvegarde 3.C sans HTML ; désactivation de `#autoload` et du lien vers le site tiers ; autosauvegarde `localStorage` ; garde-fous dans `loadJSON` ; vocabulaire v1.5 (Évaluation des risques, Plan de traitement du risque, Propriétaire) ; activation de 5.E et 5.F au minimum en saisie libre | P0 |
| **L1 Socle** | Modèle de données, store, persistance, import et migration du format actuel ; reprise des vues A1 à A3 sur le store | P0 |
| **L2 Conformité v1.5** | Missions, biens supports, propriétaires ; cadrage complet ; socle avec écarts et décisions ; SR/OV secondaires et croisement OV/ER multiple ; PPC ; un scénario opérationnel par chemin avec ET / OU, biens supports et méthode expresse ; PTR complet ; fiches RR ; 5.E et 5.F ; échelles paramétrables ; profil d'étude | P0/P1 |
| **L3 Pilotage** | Complétude, cohérence, tableau de bord, comptes rendus de séance, justifications et commentaires, cycles | P1 |
| **L4 Restitution** | Rapport HTML imprimable, figures du guide, export des figures, CSV et Markdown, chiffrement optionnel | P0/P1 |
| **L5 Confort** | Étude exemple biotech, bibliothèques, assistants, annuler/rétablir, accessibilité, docx optionnel, fusion et comparaison | P2 |

Le lot **L0** peut être livré tout de suite sans refonte. Le chemin le plus court vers l'objectif « rapport final qui agrège toute l'analyse » passe par les lots **L1, L2 puis L4**.

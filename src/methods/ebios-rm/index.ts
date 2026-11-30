import type { MethodPlugin, StepDef, WorkshopDef } from '../../core/method';
import type { Study } from '../../core/study';
import { allPaths, relevance, riskLabel, riskRows, scenarioLikelihood, threatScore } from './calc';
import { defaultScales } from './defaults';
import { MEASURE_CATEGORY, MEASURE_ORIGIN, MEASURE_STATUS, SROV_STATUS, TREATMENT } from './labels';
import { normalize } from './normalize';
import { reportSections } from './report';
import { check } from './rules';
import { EbiosDataSchema, type EbiosData } from './schema';
import { BaselineView, FearedEventsView, FramingView, PerimeterView } from './views/at1';
import { SrovIdentifyView, SrovRelevanceView, SrovSelectView } from './views/at2';
import { EcosystemMeasuresView, EcosystemView, StrategicView } from './views/at3';
import { LikelihoodView, OperationalView } from './views/at4';
import { FollowUpView, ResidualRisksView, RiskEvaluationView, TreatmentPlanView, TreatmentStrategyView, SurveillanceView } from './views/at5';
import { ScalesView } from './views/scales';
import { exampleStudy } from './example';

/** Version du format des données EBIOS RM. Toute évolution ajoute une migration ci-dessous. */
const DATA_VERSION = 1;

function createData(): EbiosData {
  return EbiosDataSchema.parse({ scales: defaultScales() });
}

function parseData(raw: unknown, fromVersion: number): EbiosData {
  let data = (raw && typeof raw === 'object' ? { ...(raw as object) } : {}) as Record<string, unknown>;
  // Migrations successives : if (fromVersion < 2) { … }
  void fromVersion;
  if (!data.scales) data = { ...data, scales: defaultScales() };
  const res = EbiosDataSchema.safeParse(data);
  if (!res.success) {
    const first = res.error.issues.slice(0, 5).map((i) => `${i.path.join('.')} : ${i.message}`);
    throw new Error('Données EBIOS RM invalides — ' + first.join(' ; '));
  }
  normalize(res.data);
  return res.data;
}

const step = (s: StepDef<EbiosData>) => s;

const workshops: WorkshopDef<EbiosData>[] = [
  {
    id: 'w1',
    code: '1',
    title: 'Cadrage et socle de sécurité',
    color: '#e5157a',
    objective: 'Définir le cadre de l’étude, son périmètre métier et technique, les événements redoutés associés et le socle de sécurité.',
    participants: ['Direction', 'Métiers', 'RSSI', 'DSI'],
    inputs: ['Cartographie du système d’information', 'Études de risques antérieures', 'Référentiels applicables'],
    outputs: [
      'Éléments de cadrage : objectifs, rôles et responsabilités, cadre temporel',
      'Périmètre métier et technique : missions, valeurs métier, biens supports',
      'Événements redoutés et leur niveau de gravité',
      'Socle de sécurité : référentiels, état d’application, écarts justifiés',
    ],
    duration: '1 à 3 demi-journées',
    steps: [
      step({
        id: '1a',
        code: '1.A',
        title: 'Cadre de l’étude',
        summary: 'Objectifs, participants et rôles, personne qui accepte les risques résiduels, cadre temporel, hypothèses et contraintes.',
        help: {
          tips: [
            'Exposer l’objet et les attendus, s’accorder sur les objectifs : ils déterminent la granularité et les ateliers à conduire.',
            'Réaliser une matrice RACI par atelier ; identifier impérativement la personne qui accepte les risques résiduels.',
            'Définir la durée des cycles : communément 3 ans (stratégique) et 1 an (opérationnel) pour une homologation.',
            'Poser les hypothèses et contraintes à prendre en compte.',
          ],
          reference: 'Guide EBIOS RM v1.5, p. 19-20',
        },
        View: FramingView,
        isStarted: (d) => !!(d.framing.objectives || d.framing.studyObject),
      }),
      step({
        id: '1b',
        code: '1.B',
        title: 'Périmètre métier et technique',
        summary: 'Missions, valeurs métier (processus ou informations) et biens supports, avec leurs propriétaires.',
        help: {
          tips: [
            'À quoi sert l’objet de l’étude ? Quelles sont ses missions principales ?',
            'Quels processus et informations majeurs lui permettent de réaliser ses missions ?',
            'Quels services numériques, applications, réseaux, structures, personnes, locaux supportent ces processus ?',
            '5 à 10 valeurs métier constituent généralement une base suffisante ; 1 à 3 biens supports par valeur métier à ce stade.',
            'Un bien dont la sécurité ne dépend pas de l’objet étudié relève plutôt d’une partie prenante (atelier 3).',
          ],
          reference: 'Guide EBIOS RM v1.5, p. 20-24',
        },
        View: PerimeterView,
        isStarted: (d) => d.missions.length + d.businessValues.length + d.supportingAssets.length > 0,
      }),
      step({
        id: '1c',
        code: '1.C',
        title: 'Événements redoutés',
        summary: 'Atteintes à la disponibilité, l’intégrité, la confidentialité ou la traçabilité des valeurs métier, et gravité de leurs impacts.',
        help: {
          tips: [
            'Pour chaque valeur métier, rechercher les effets néfastes d’une atteinte à sa disponibilité, son intégrité, sa confidentialité, sa traçabilité.',
            'Considérer tous les types d’impacts : internes, externes, directs, indirects.',
            'Pour la disponibilité, préciser le seuil de dégradation (ex. indisponibilité > 2 h).',
            'Conserver la justification de la cotation de l’impact le plus grave.',
          ],
          reference: 'Guide EBIOS RM v1.5, p. 24-27',
        },
        View: FearedEventsView,
        isStarted: (d) => d.fearedEvents.length > 0,
      }),
      step({
        id: '1d',
        code: '1.D',
        title: 'Socle de sécurité',
        summary: 'Référentiels applicables, état d’application, écarts justifiés et décision de poursuite.',
        help: {
          tips: [
            'Identifier les référentiels : hygiène informatique, PSSI, exigences de tiers, normes, réglementation.',
            'Évaluer l’état d’application (appliqué, avec restrictions, non appliqué) et identifier clairement les écarts et leurs causes.',
            'Décider : renforcer d’abord le socle si les écarts sont trop significatifs, ou poursuivre en les considérant.',
            'Les mesures du socle font partie intégrante du plan de traitement du risque.',
          ],
          reference: 'Guide EBIOS RM v1.5, p. 28-31',
        },
        View: BaselineView,
        isStarted: (d) => d.baseline.frameworks.length > 0,
      }),
    ],
  },
  {
    id: 'w2',
    code: '2',
    title: 'Sources de risque',
    color: '#6d2163',
    objective: 'Identifier qui ou quoi pourrait porter atteinte aux missions et valeurs métier, et dans quels buts ; retenir les couples SR/OV les plus pertinents.',
    participants: ['Direction (au moins en fin d’atelier)', 'Métiers', 'RSSI', 'Spécialiste de la menace (éventuellement)'],
    inputs: ['Missions et valeurs métier (atelier 1)', 'Veille sur la menace du secteur'],
    outputs: ['Couples SR/OV prioritaires retenus', 'Couples SR/OV secondaires à surveiller', 'Cartographie des sources de risque'],
    duration: '2 heures à une journée',
    steps: [
      step({
        id: '2a',
        code: '2.A',
        title: 'Identifier les SR/OV',
        summary: 'Sources de risque et objectifs visés en termes d’effets recherchés.',
        help: {
          tips: [
            'Passer en revue les catégories de sources de risque et, pour chacune, les objectifs qu’elle pourrait chercher à atteindre.',
            'Rechercher des couples variés et ne pas laisser d’angle mort sur les valeurs métier.',
            'Une même source de risque peut générer plusieurs couples avec des objectifs différents.',
          ],
          reference: 'Guide EBIOS RM v1.5, p. 36-37',
        },
        View: SrovIdentifyView,
        isStarted: (d) => d.srovs.length > 0,
      }),
      step({
        id: '2b',
        code: '2.B',
        title: 'Évaluer la pertinence',
        summary: 'Motivation, ressources et activité de chaque source de risque.',
        help: {
          tips: [
            'Ne pas confondre l’objectif visé et la motivation de la source de risque.',
            'Garder une trace de la justification des cotations pour les réévaluer au prochain cycle.',
          ],
          reference: 'Guide EBIOS RM v1.5, p. 38-40',
        },
        View: SrovRelevanceView,
        isStarted: (d) => d.srovs.some((s) => s.motivation != null || s.resources != null || s.activity != null),
      }),
      step({
        id: '2c',
        code: '2.C',
        title: 'Sélectionner les SR/OV',
        summary: 'Couples retenus et secondaires, croisement des objectifs visés avec les événements redoutés.',
        help: {
          tips: [
            '3 à 6 couples suffisamment distincts, impactant différentes valeurs métier et biens supports.',
            'Vérifier que chaque ER est relié à un couple SR/OV et réciproquement : l’OV hérite de la gravité des ER associés.',
          ],
          reference: 'Guide EBIOS RM v1.5, p. 38-40',
        },
        View: SrovSelectView,
        isStarted: (d) => d.srovs.some((s) => s.status !== 'candidate'),
      }),
    ],
  },
  {
    id: 'w3',
    code: '3',
    title: 'Scénarios stratégiques',
    color: '#00a7a2',
    objective: 'Disposer d’une vision claire de l’écosystème, identifier les parties prenantes critiques et bâtir des scénarios de haut niveau.',
    participants: ['Métiers', 'Achats / juridique', 'Architectes fonctionnels', 'RSSI', 'Spécialiste cybersécurité (éventuellement)'],
    inputs: ['Missions, valeurs métier, ER et gravité (atelier 1)', 'SR/OV retenus (atelier 2)', 'Vue écosystème de la cartographie du SI'],
    outputs: ['Cartographie de dangerosité et parties prenantes critiques', 'Scénarios stratégiques et événements redoutés', 'Mesures de sécurité sur l’écosystème'],
    duration: '1 à 3 demi-journées',
    steps: [
      step({
        id: '3a',
        code: '3.A',
        title: 'Cartographie de l’écosystème',
        summary: 'Dangerosité des parties prenantes et sélection des parties prenantes critiques.',
        help: {
          tips: [
            'Évaluer l’exposition (dépendance, pénétration) et la fiabilité cyber (maturité, confiance) de chaque partie prenante.',
            'Privilégier des critères objectifs et opposables, et justifier chaque estimation.',
            'La sélection des parties prenantes critiques est une décision : elle peut s’écarter des zones pour des raisons contextuelles.',
          ],
          reference: 'Guide EBIOS RM v1.5, p. 44-47',
        },
        View: EcosystemView,
        isStarted: (d) => d.stakeholders.length > 0,
      }),
      step({
        id: '3b',
        code: '3.B',
        title: 'Scénarios stratégiques',
        summary: 'Chemins d’attaque de chaque couple SR/OV retenu, à travers l’écosystème, jusqu’aux événements redoutés.',
        help: {
          tips: [
            'Pour chaque SR/OV : quelles valeurs métier viser ? Quelles parties prenantes critiques attaquer pour faciliter l’attaque ?',
            'Les atteintes aux valeurs métier sont des ER ; les événements sur l’écosystème sont des événements intermédiaires.',
            'La gravité du scénario découle des événements redoutés.',
            '1 à 3 chemins par couple SR/OV ; varier les parties prenantes et les valeurs métier ; ne pas trop détailler.',
          ],
          reference: 'Guide EBIOS RM v1.5, p. 48-52',
        },
        View: StrategicView,
        isStarted: (d) => d.strategicScenarios.length > 0,
      }),
      step({
        id: '3c',
        code: '3.C',
        title: 'Mesures sur l’écosystème',
        summary: 'Réduire la dangerosité des parties prenantes critiques ou agir sur les scénarios stratégiques.',
        help: {
          tips: [
            'Rechercher des pistes de réduction du danger : moins de dépendance, moins de pénétration, plus de maturité ou de confiance.',
            'Ne réduire la dangerosité que pour les mesures effectivement mises en œuvre avant la suite de l’analyse.',
            'Ces mesures peuvent nécessiter des arbitrages de la direction.',
          ],
          reference: 'Guide EBIOS RM v1.5, p. 53-55',
        },
        View: EcosystemMeasuresView,
        isStarted: (d) => d.ecosystemMeasures.length > 0,
      }),
    ],
  },
  {
    id: 'w4',
    code: '4',
    title: 'Scénarios opérationnels',
    color: '#a88f00',
    objective: 'Construire les modes opératoires que pourraient mettre en œuvre les sources de risque pour réaliser les scénarios stratégiques, et estimer leur vraisemblance.',
    participants: ['RSSI', 'DSI', 'Spécialiste cybersécurité (éventuellement)'],
    inputs: ['Biens supports et socle (atelier 1)', 'SR/OV retenus (atelier 2)', 'Scénarios stratégiques (atelier 3)', 'Vues applicatives et infrastructure de la cartographie du SI'],
    outputs: ['Scénarios opérationnels et leur vraisemblance'],
    duration: '1 à 3 demi-journées',
    steps: [
      step({
        id: '4a',
        code: '4.A',
        title: 'Scénarios opérationnels',
        summary: 'Un graphe d’attaque par chemin d’attaque retenu : actions élémentaires sur les biens supports.',
        help: {
          tips: [
            'À chaque chemin d’attaque retenu correspond en général un scénario opérationnel.',
            'Structurer selon une séquence d’attaque type (Connaître, Rentrer, Trouver, Exploiter, ou cyber kill chain).',
            'Identifier les biens supports critiques : vecteurs d’entrée, relais de propagation, cibles d’exploitation.',
            'Intégrer les mesures du socle et en éprouver les limites et non-conformités.',
            'Privilégier les modes opératoires de moindre effort ; ajuster la granularité au besoin.',
          ],
          reference: 'Guide EBIOS RM v1.5, p. 59-64',
        },
        View: OperationalView,
        isStarted: (d) => d.operationalScenarios.length > 0,
      }),
      step({
        id: '4b',
        code: '4.B',
        title: 'Vraisemblance',
        summary: 'Vraisemblance globale de chaque scénario, par actions élémentaires ou en méthode expresse.',
        help: {
          tips: [
            'Coter la vraisemblance élémentaire de chaque action : ressources et motivation de la source contre socle et vulnérabilités de l’écosystème.',
            'La vraisemblance globale peut porter sur le mode opératoire de moindre effort.',
            'La méthode expresse estime directement la vraisemblance globale, au prix de la précision.',
            'Rapprocher vraisemblance et pertinence du couple SR/OV pour vérifier la cohérence.',
          ],
          reference: 'Guide EBIOS RM v1.5, p. 65-68',
        },
        View: LikelihoodView,
        isStarted: (d) => d.operationalScenarios.some((o) => scenarioLikelihood(o) != null),
      }),
    ],
  },
  {
    id: 'w5',
    code: '5',
    title: 'Traitement du risque',
    color: '#e3394a',
    objective: 'Synthétiser les risques, définir la stratégie de traitement et le plan de traitement, évaluer les risques résiduels et mettre en place le suivi.',
    participants: ['Direction', 'Métiers', 'RSSI', 'DSI'],
    inputs: ['Socle de sécurité (atelier 1)', 'Scénarios stratégiques et mesures sur l’écosystème (atelier 3)', 'Scénarios opérationnels (atelier 4)'],
    outputs: ['Stratégie de traitement du risque', 'Synthèse des risques résiduels', 'Plan de traitement du risque', 'Cadre du suivi des risques'],
    duration: '2 à 4 demi-journées',
    steps: [
      step({
        id: '5a',
        code: '5.A',
        title: 'Évaluation des risques',
        summary: 'Cartographie du risque initial et couverture des événements redoutés.',
        help: {
          tips: [
            'Un scénario de risque associe un chemin d’attaque et son scénario opérationnel.',
            'Positionner les risques selon gravité et vraisemblance ; proposer d’autres angles (par SR/OV).',
            'Vérifier que les ER de gravité importante sont couverts ; sinon, itérer sur les ateliers 2 à 4.',
          ],
          reference: 'Guide EBIOS RM v1.5, p. 71-73',
        },
        View: RiskEvaluationView,
        isStarted: (d) => d.risks.some((r) => !!r.label),
      }),
      step({
        id: '5b',
        code: '5.B',
        title: 'Stratégie de traitement',
        summary: 'Seuils d’acceptation et décision de traitement pour chaque risque.',
        help: {
          tips: ['Pour chaque scénario de risque, s’accorder sur l’acceptabilité et le niveau de sécurité à atteindre en cas de non-acceptation.'],
          reference: 'Guide EBIOS RM v1.5, p. 74-75',
        },
        View: TreatmentStrategyView,
        isStarted: (d) => d.risks.some((r) => !!r.treatment),
      }),
      step({
        id: '5c',
        code: '5.C',
        title: 'Plan de traitement du risque',
        summary: 'Mesures issues de tous les ateliers : responsable, freins, coût, échéance, statut, priorité.',
        help: {
          tips: [
            'Parcourir chaque scénario : quelles actions élémentaires ou nœuds renforcer pour rendre l’attaque plus difficile ?',
            'Sécuriser en priorité les actions les plus vraisemblables et les biens supports critiques.',
            'Associer à chaque mesure un responsable, les freins et difficultés, un coût ou une complexité et une échéance.',
          ],
          reference: 'Guide EBIOS RM v1.5, p. 76-78',
        },
        View: TreatmentPlanView,
        isStarted: (d) => d.measures.length > 0,
      }),
      step({
        id: '5d',
        code: '5.D',
        title: 'Risques résiduels',
        summary: 'Fiches de risque résiduel et cartographie du risque résiduel.',
        help: {
          tips: [
            'Documenter vulnérabilités résiduelles, facteurs aggravants, ER concernés, mesures et gestion du risque résiduel.',
            'Représenter le risque résiduel comme le risque initial, éventuellement par jalon du plan (T0+3 mois, T0+6 mois…).',
          ],
          reference: 'Guide EBIOS RM v1.5, p. 78-81',
        },
        View: ResidualRisksView,
        isStarted: (d) => d.risks.some((r) => r.residualGravity != null || r.residualLikelihood != null || !!r.residualDescription),
      }),
      step({
        id: '5e',
        code: '5.E',
        title: 'Cadre de suivi',
        summary: 'Indicateurs de pilotage, comité de pilotage et amélioration continue.',
        help: {
          tips: ['Définir des indicateurs de pilotage et un comité se réunissant tous les 6 mois (montée en puissance) puis 12 mois (croisière).'],
          reference: 'Guide EBIOS RM v1.5, p. 81',
        },
        View: FollowUpView,
        isStarted: (d) => d.monitoring.indicators.length > 0 || !!d.monitoring.committee,
      }),
      step({
        id: '5f',
        code: '5.F',
        title: 'Surveillance',
        summary: 'Cycles de mise à jour et déclencheurs.',
        help: {
          tips: [
            'Mettre à jour l’étude selon les cycles stratégique et opérationnel.',
            'Identifier les déclencheurs (nouvelle menace, évolution de l’écosystème, vulnérabilités…) et les répartir dans l’organisation.',
          ],
          reference: 'Guide EBIOS RM v1.5, p. 82',
        },
        View: SurveillanceView,
        isStarted: (d) => d.monitoring.triggers.length > 0,
      }),
    ],
  },
];

function csvTables(study: Study<EbiosData>) {
  const d = study.data;
  const rows = riskRows(d);
  const code = (id: string) => d.risks.find((r) => r.id === id)?.code ?? '';
  return [
    {
      id: 'evenements-redoutes',
      label: 'Événements redoutés',
      header: ['Valeur métier', 'Événement redouté', 'Critères', 'Gravité', 'Justification'],
      rows: d.fearedEvents.map((f) => [d.businessValues.find((b) => b.id === f.businessValueId)?.name ?? '', f.label, f.criteria.join(''), f.gravity ?? '', f.justification]),
    },
    {
      id: 'srov',
      label: 'Sources de risque / objectifs visés',
      header: ['Source de risque', 'Objectif visé', 'Motivation', 'Ressources', 'Activité', 'Pertinence', 'Décision', 'Justification'],
      rows: d.srovs.map((s) => [s.source, s.objective, s.motivation ?? '', s.resources ?? '', s.activity ?? '', relevance(s, d.scales) ?? '', SROV_STATUS[s.status], s.justification]),
    },
    {
      id: 'parties-prenantes',
      label: 'Parties prenantes',
      header: ['Partie prenante', 'Catégorie', 'Dépendance', 'Pénétration', 'Maturité', 'Confiance', 'Dangerosité', 'Critique'],
      rows: d.stakeholders.map((s) => [
        s.name,
        s.category,
        s.dependency ?? '',
        s.penetration ?? '',
        s.maturity ?? '',
        s.trust ?? '',
        threatScore(s)?.threat.toFixed(2).replace('.', ',') ?? '',
        s.critical == null ? '' : s.critical ? 'oui' : 'non',
      ]),
    },
    {
      id: 'risques',
      label: 'Scénarios de risque',
      header: ['Réf.', 'Risque', 'Gravité', 'Vraisemblance', 'Niveau', 'Traitement', 'Gravité résiduelle', 'Vraisemblance résiduelle', 'Niveau résiduel'],
      rows: rows.map((r) => [
        r.risk.code,
        riskLabel(r),
        r.gravity ?? '',
        r.likelihood ?? '',
        r.level ? d.scales.acceptance[r.level].label : '',
        TREATMENT[r.risk.treatment],
        r.residualGravity ?? '',
        r.residualLikelihood ?? '',
        r.residualLevel ? d.scales.acceptance[r.residualLevel].label : '',
      ]),
    },
    {
      id: 'plan-de-traitement',
      label: 'Plan de traitement du risque',
      header: ['Mesure', 'Catégorie', 'Origine', 'Risques', 'Responsable', 'Freins et difficultés', 'Coût (0-3)', 'Charge', 'Échéance', 'Statut', 'Priorité'],
      rows: d.measures.map((m) => [
        m.label,
        MEASURE_CATEGORY[m.category],
        MEASURE_ORIGIN[m.origin],
        m.riskIds.map(code).join(', '),
        m.owner,
        m.obstacles,
        m.cost,
        m.effort,
        m.dueDate,
        MEASURE_STATUS[m.status],
        m.priority,
      ]),
    },
  ];
}

function describeTarget(d: EbiosData, id: string): { label: string; stepId: string } | null {
  const find = <T extends { id: string }>(arr: T[]) => arr.find((x) => x.id === id);
  let x: { name?: string; label?: string; source?: string; title?: string; description?: string } | undefined;
  if ((x = find(d.missions))) return { label: `Mission « ${x.name} »`, stepId: '1b' };
  if ((x = find(d.businessValues))) return { label: `Valeur métier « ${x.name} »`, stepId: '1b' };
  if ((x = find(d.supportingAssets))) return { label: `Bien support « ${x.name} »`, stepId: '1b' };
  if ((x = find(d.fearedEvents))) return { label: `ER « ${x.label} »`, stepId: '1c' };
  if ((x = find(d.baseline.frameworks))) return { label: `Référentiel « ${x.name} »`, stepId: '1d' };
  if (find(d.baseline.gaps)) return { label: 'Écart du socle', stepId: '1d' };
  if ((x = find(d.srovs))) return { label: `SR/OV « ${x.source} »`, stepId: '2b' };
  if ((x = find(d.stakeholders))) return { label: `Partie prenante « ${x.name} »`, stepId: '3a' };
  if ((x = find(d.strategicScenarios))) return { label: `Scénario stratégique « ${x.title} »`, stepId: '3b' };
  const p = allPaths(d).find((r) => r.path.id === id);
  if (p) return { label: `Chemin « ${p.path.label} »`, stepId: '3b' };
  if (find(d.ecosystemMeasures)) return { label: 'Mesure sur l’écosystème', stepId: '3c' };
  if (find(d.operationalScenarios)) return { label: 'Scénario opérationnel', stepId: '4a' };
  const r = d.risks.find((y) => y.id === id);
  if (r) return { label: `Risque ${r.code}`, stepId: '5a' };
  if ((x = find(d.measures))) return { label: `Mesure « ${(x.label ?? '').slice(0, 40)} »`, stepId: '5c' };
  if ((x = find(d.monitoring.indicators))) return { label: `Indicateur « ${x.label} »`, stepId: '5e' };
  if ((x = find(d.monitoring.triggers))) return { label: `Déclencheur « ${x.label} »`, stepId: '5f' };
  return null;
}

export const ebiosRm: MethodPlugin<EbiosData> = {
  id: 'ebios-rm',
  label: 'EBIOS Risk Manager',
  shortLabel: 'EBIOS RM',
  description: 'Méthode d’appréciation et de traitement du risque numérique de l’ANSSI, en 5 ateliers.',
  reference: 'ANSSI, EBIOS Risk Manager — Le Guide, version 1.5, septembre 2024 (ANSSI-PA-048)',
  dataVersion: DATA_VERSION,
  createData,
  parseData,
  normalize,
  profiles: [
    { id: 'full', label: 'Étude de risque complète et fine', description: 'Par exemple pour un produit de sécurité ou l’homologation d’un système.', workshopIds: ['w1', 'w2', 'w3', 'w4', 'w5'] },
    {
      id: 'preliminary',
      label: 'Étude préliminaire de risque',
      description: 'Identifier les axes prioritaires d’amélioration de la sécurité (atelier 1 allégé, vraisemblance estimée simplement).',
      workshopIds: ['w1', 'w2', 'w3', 'w5'],
    },
    { id: 'baseline', label: 'Socle de sécurité et conformité', description: 'Identifier le socle adapté et être en conformité avec les référentiels.', workshopIds: ['w1', 'w5'] },
    { id: 'ecosystem', label: 'Menace de l’écosystème', description: 'Évaluer le niveau de menace de l’écosystème vis-à-vis de l’objet de l’étude (étape 3.A).', workshopIds: ['w3'] },
    { id: 'strategic', label: 'Scénarios de haut niveau', description: 'Identifier et analyser les scénarios de haut niveau intégrant l’écosystème.', workshopIds: ['w2', 'w3'] },
    { id: 'audit', label: 'Orienter un audit ou un test d’intrusion', description: 'Ateliers 3 et 4.', workshopIds: ['w3', 'w4'] },
    { id: 'soc', label: 'Orienter la détection et la réaction (SOC)', description: 'Ateliers 3 et 4.', workshopIds: ['w3', 'w4'] },
  ],
  workshops,
  check,
  report: reportSections,
  csvTables,
  describeTarget,
  settings: [{ id: 'scales', title: 'Échelles de cotation', View: ScalesView }],
  example: exampleStudy,
};

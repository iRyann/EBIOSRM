import { newId, nowIso } from '../../core/ids';
import type { Study } from '../../core/study';
import { CTRE_PHASES, defaultScales } from './defaults';
import { normalize } from './normalize';
import { EbiosDataSchema, type EbiosData, type Measure } from './schema';

/**
 * Étude d'exemple : cas fil rouge du guide EBIOS RM v1.5 (société de
 * biotechnologie fabriquant des vaccins), sous Licence Ouverte Etalab.
 * Les cotations que le guide ne détaille pas (critères des parties
 * prenantes, vraisemblances élémentaires, positions résiduelles) sont
 * illustratives et choisies pour retrouver les résultats du guide.
 */
export function exampleStudy(): Study<EbiosData> {
  const id = (p: string) => newId(p);
  const P = { dg: id('ppl'), rd: id('ppl'), rssi: id('ppl'), dsi: id('ppl'), prod: id('ppl') };
  const mission = id('mis');
  const V = { rd: id('vm'), fab: id('vm'), trace: id('vm') };
  const A = { srvInt: id('bs'), srvExt: id('bs'), antigen: id('bs'), prod: id('bs'), postes: id('bs') };
  const E = { lossRd: id('er'), altRd: id('er'), leakRd: id('er'), testStop: id('er'), leakKnow: id('er'), prodStop: id('er'), qcAlt: id('er') };
  const REF = id('ref');
  const G = { r8: id('gap'), r37: id('gap') };
  const S = { sabot: id('srov'), steal: id('srov'), leakAnimal: id('srov'), ransom: id('srov') };
  const PP = { c1: id('pp'), c2: id('pp'), c3: id('pp'), p1: id('pp'), p2: id('pp'), p3: id('pp'), f1: id('pp'), f2: id('pp'), f3: id('pp') };
  const SC = { steal: id('ss'), sabot: id('ss') };
  const PA = { direct: id('path'), lab: id('path'), presta: id('path'), maint: id('path'), label: id('path') };

  const data = EbiosDataSchema.parse({ scales: defaultScales() });

  data.framing = {
    ...data.framing,
    studyObject: 'Système d’information de la société de biotechnologie (R&D, production et contrôle qualité des vaccins).',
    objectives: 'Apprécier et traiter les risques numériques pesant sur les activités de R&D et de production, en vue de définir un plan de traitement du risque.',
    scopeIn: 'Activités de R&D, de fabrication et de contrôle qualité, et leur écosystème (clients, partenaires, prestataires).',
    scopeOut: 'Filiales étrangères.',
    hypotheses: 'Niveau de maturité estimé faible en matière de sécurité du numérique. Sensibilisation basique à la prise de poste. Existence d’une charte informatique.',
    constraints: '',
    riskOwnerId: P.dg,
    strategicCycleMonths: 36,
    operationalCycleMonths: 12,
    raci: {
      '1': { [P.dg]: ['A'], [P.rd]: ['C'], [P.rssi]: ['R'], [P.dsi]: ['C'], [P.prod]: ['C'] },
      '2': { [P.dg]: ['A'], [P.rd]: ['C'], [P.rssi]: ['R'] },
      '3': { [P.rssi]: ['R'], [P.rd]: ['C'], [P.dsi]: ['C'] },
      '4': { [P.rssi]: ['R'], [P.dsi]: ['R'] },
      '5': { [P.dg]: ['A'], [P.rssi]: ['R'], [P.dsi]: ['C'], [P.rd]: ['I'], [P.prod]: ['I'] },
    },
    planning: '',
  };
  data.missions = [{ id: mission, name: 'Identifier et fabriquer des vaccins', description: '' }];
  data.businessValues = [
    {
      id: V.rd,
      name: 'Recherche & développement (R&D)',
      nature: 'process',
      description: 'Activité de recherche et développement des vaccins : identification et production des antigènes, évaluation préclinique, développement clinique.',
      missionIds: [mission],
      owner: 'Pharmacien',
      needs: { C: 3, I: 3, D: 2 },
      notes: '',
    },
    {
      id: V.fab,
      name: 'Fabriquer des vaccins',
      nature: 'process',
      description: 'Remplissage de seringues (stérilisation, remplissage, étiquetage) et conditionnement (étiquetage et emballage).',
      missionIds: [mission],
      owner: 'Responsable production',
      needs: { D: 3, I: 3 },
      notes: '',
    },
    {
      id: V.trace,
      name: 'Traçabilité et contrôle',
      nature: 'information',
      description: 'Informations permettant d’assurer le contrôle qualité et la libération de lot.',
      missionIds: [mission],
      owner: 'Responsable qualité',
      needs: { I: 3, T: 3 },
      notes: '',
    },
  ];
  data.supportingAssets = [
    { id: A.srvInt, name: 'Serveurs bureautiques (internes)', kind: 'digital', description: 'Stockent les données de R&D, de traçabilité et de contrôle.', owner: 'DSI', ownerExternal: false, businessValueIds: [V.rd, V.trace], notes: '' },
    { id: A.srvExt, name: 'Serveurs bureautiques (externes)', kind: 'digital', description: 'Stockent une partie des données de R&D.', owner: 'Laboratoires', ownerExternal: true, businessValueIds: [V.rd], notes: '' },
    { id: A.antigen, name: 'Systèmes de production des antigènes', kind: 'digital', description: 'Machines et équipements informatiques de production des antigènes.', owner: 'Laboratoires', ownerExternal: true, businessValueIds: [V.rd], notes: '' },
    { id: A.prod, name: 'Systèmes de production', kind: 'digital', description: 'Machines et équipements de fabrication des vaccins à grande échelle.', owner: 'DSI + fournisseurs de matériel', ownerExternal: false, businessValueIds: [V.fab], notes: '' },
    { id: A.postes, name: 'Postes de travail R&D et RH', kind: 'digital', description: 'Postes bureautiques connectés à Internet.', owner: 'DSI', ownerExternal: false, businessValueIds: [V.rd], notes: '' },
  ];
  const fe = (fid: string, bv: string, label: string, criteria: ('D' | 'I' | 'C' | 'T')[], impacts: EbiosData['fearedEvents'][number]['impacts'], gravity: number, threshold = '') => ({
    id: fid,
    businessValueId: bv,
    label,
    criteria,
    impacts,
    impactDetail: '',
    threshold,
    gravity,
    justification: '',
  });
  data.fearedEvents = [
    fe(E.lossRd, V.rd, 'Perte ou destruction des informations d’études et recherches, avec un fort impact sur les futures autorisations de mise sur le marché', ['D'], ['missions', 'financial', 'governance'], 3),
    fe(E.altRd, V.rd, 'Altération des informations d’études et recherches aboutissant à une formule de vaccin erronée', ['I'], ['humans', 'image', 'legal', 'governance'], 3),
    fe(E.leakRd, V.rd, 'Fuite des informations d’études et recherches de l’entreprise', ['C'], ['financial', 'governance'], 3),
    fe(E.testStop, V.rd, 'Interruption des phases de tests des vaccins pendant plus d’une semaine', ['D'], ['missions', 'financial'], 2, 'Plus d’une semaine'),
    fe(E.leakKnow, V.fab, 'Fuite du savoir-faire concernant le processus de fabrication des vaccins et de leurs tests qualité', ['C'], ['financial'], 2),
    fe(E.prodStop, V.fab, 'Interruption de la production ou de la distribution de vaccins pendant plus d’une semaine pendant un pic d’épidémie', ['D'], ['humans', 'image', 'financial'], 4, 'Plus d’une semaine, en pic d’épidémie'),
    fe(E.qcAlt, V.trace, 'Altération des résultats des contrôles qualité aboutissant à une non-conformité sanitaire', ['I'], ['humans', 'image', 'legal'], 4),
  ];
  data.fearedEvents[5]!.justification = 'Cas le plus défavorable : incident survenant lors d’un pic d’épidémie et durant au-delà d’une semaine.';

  data.baseline = {
    frameworks: [{ id: REF, type: 'hygiene', name: 'Guide d’hygiène informatique de l’ANSSI', status: 'restricted', coverage: 60, notes: '' }],
    gaps: [
      {
        id: G.r8,
        frameworkId: REF,
        requirement: 'Règle 8 : identifier nommément chaque personne accédant au système et distinguer les rôles',
        description: 'Existence d’un compte administrateur non nominatif pour l’administration de l’ERP.',
        justification: 'Solution propriétaire ne permettant pas l’administration par un autre compte.',
        unintentionalRisk: false,
        gravity: null,
        likelihood: null,
      },
      {
        id: G.r37,
        frameworkId: REF,
        requirement: 'Règle 37 : définir et appliquer une politique de sauvegarde des composants critiques',
        description: 'Politique de sauvegarde absente.',
        justification: 'Politique en cours de rédaction par un groupe de travail.',
        unintentionalRisk: true,
        gravity: 3,
        likelihood: 2,
      },
    ],
    decision: 'continue',
    decisionJustification: 'Les écarts ne sont pas suffisamment significatifs pour suspendre l’étude ; les scénarios exploiteront ces fragilités.',
  };

  const srov = (sid: string, source: string, cat: string, objective: string, m: number, r: number, a: number, status: EbiosData['srovs'][number]['status'], fes: string[], just: string) => ({
    id: sid,
    source,
    sourceCategory: cat,
    objective,
    motivation: m,
    resources: r,
    activity: a,
    relevanceOverride: null,
    status,
    justification: just,
    fearedEventIds: fes,
  });
  data.srovs = [
    srov(S.sabot, 'Activiste', 'Activiste idéologique', 'Saboter la prochaine campagne nationale de vaccination en perturbant la production ou la distribution des vaccins', 3, 2, 2, 'priority', [E.prodStop], 'Regain d’activité médiatique de groupes d’activistes « anti-vaccins » à la reprise du calendrier de vaccination.'),
    srov(S.steal, 'Concurrent', 'Concurrent', 'Voler des informations en espionnant les travaux de R&D en vue d’obtenir un avantage concurrentiel', 4, 3, 4, 'priority', [E.leakRd], 'Dernière publication scientifique annonçant l’aboutissement imminent des recherches sur un vaccin très concurrentiel.'),
    srov(S.leakAnimal, 'Activiste', 'Activiste idéologique', 'Divulguer au grand public des informations sur les tests animaliers', 2, 1, 1, 'rejected', [E.leakKnow], 'Deux intrusions d’activistes dans des abattoirs l’an passé, aucune dans un laboratoire.'),
    srov(S.ransom, 'Cybercriminel', 'Crime organisé / cybercriminel', 'Menacer d’altérer la composition de vaccins pour extorquer une rançon', 1, 2, 2, 'secondary', [E.qcAlt], 'Hausse des attaques par rançongiciel, peu de cas avérés sur des systèmes industriels. Menace placée sous surveillance par la direction.'),
  ];

  const pp = (pid: string, name: string, category: string, d: number, p: number, m: number, c: number, critical: boolean, cj = '') => ({
    id: pid,
    name,
    category,
    internal: false,
    dependency: d,
    penetration: p,
    maturity: m,
    trust: c,
    justification: '',
    critical,
    criticalJustification: cj,
  });
  data.stakeholders = [
    pp(PP.c1, 'C1 – Établissements de santé', 'Clients', 2, 1, 2, 3, false),
    pp(PP.c2, 'C2 – Pharmacies', 'Clients', 1, 1, 2, 3, false),
    pp(PP.c3, 'C3 – Dépositaires et grossistes répartiteurs', 'Clients', 2, 1, 2, 3, false),
    pp(PP.p1, 'P1 – Universités', 'Partenaires', 2, 2, 2, 2, false, 'Zone de contrôle, mais non retenue compte tenu du contexte et des sources de risque en jeu.'),
    pp(PP.p2, 'P2 – Régulateurs', 'Partenaires', 2, 1, 3, 4, false),
    pp(PP.p3, 'P3 – Laboratoires', 'Partenaires', 3, 3, 2, 2, true, 'Détient une partie des travaux de R&D.'),
    pp(PP.f1, 'F1 – Fournisseurs industriels chimistes', 'Prestataires', 3, 2, 2, 3, false, 'Zone de contrôle, mais non retenue compte tenu du contexte et des sources de risque en jeu.'),
    pp(PP.f2, 'F2 – Fournisseurs de matériel de production', 'Prestataires', 4, 3, 2, 3, true, 'Maintenance des équipements de production.'),
    pp(PP.f3, 'F3 – Prestataire informatique', 'Prestataires', 3, 4, 2, 2, true, 'Droits d’accès élevés et sécurité faible.'),
  ];

  const path = (pid: string, label: string, sh: string[], ev: string[], fes: string[]) => ({ id: pid, label, description: '', stakeholderIds: sh, intermediateEvents: ev, fearedEventIds: fes, retained: true });
  data.strategicScenarios = [
    {
      id: SC.steal,
      srovId: S.steal,
      title: 'Un concurrent vole des travaux de recherche',
      description: 'Le concurrent vole les travaux de recherche en créant un canal d’exfiltration de données.',
      paths: [
        path(PA.direct, 'Canal d’exfiltration portant directement sur le SI de la R&D', [], [], [E.leakRd]),
        path(PA.lab, 'Canal d’exfiltration sur le SI du laboratoire, qui détient une partie des travaux', [PP.p3], ['Création d’un canal d’exfiltration sur le SI du laboratoire'], [E.leakRd]),
        path(PA.presta, 'Canal d’exfiltration passant par le prestataire informatique', [PP.f3], ['Compromission du SI du prestataire informatique'], [E.leakRd]),
      ],
    },
    {
      id: SC.sabot,
      srovId: S.sabot,
      title: 'Un activiste perturbe la production ou la distribution de vaccins',
      description: '',
      paths: [
        path(PA.maint, 'Arrêt de la production industrielle par compromission de l’équipement de maintenance du fournisseur de matériel', [PP.f2], ['Compromission de l’outil de maintenance'], [E.prodStop]),
        path(PA.label, 'Modification de l’étiquetage des vaccins', [], ['Altération de l’étiquetage'], [E.prodStop]),
      ],
    },
  ];

  const resid = (d: number | null, p: number | null, m: number | null, c: number | null) => ({ dependency: d, penetration: p, maturity: m, trust: c });
  data.ecosystemMeasures = [
    { id: id('meco'), stakeholderId: PP.f2, pathIds: [PA.maint], description: 'Dotation de matériels de maintenance administrés par la DSI et mis à disposition du prestataire sur site (pénétration 3 → 2).', implemented: false, residual: resid(null, 2, null, null), measureId: '' },
    { id: id('meco'), stakeholderId: PP.f3, pathIds: [PA.presta], description: 'Accroître la maturité cyber du prestataire (2 → 3) : audit de sécurité inclus au contrat, suivi du plan d’action interne.', implemented: false, residual: resid(null, null, 3, null), measureId: '' },
    { id: id('meco'), stakeholderId: PP.p3, pathIds: [PA.lab], description: 'Limiter les données transmises au laboratoire au juste besoin (pénétration 3 → 2).', implemented: true, residual: resid(null, 2, null, null), measureId: '' },
  ];

  // Scénario opérationnel détaillé du chemin « direct » (guide p. 63), les autres en méthode expresse (p. 67).
  const act = (label: string, phaseId: string, likelihood: number, assets: string[] = [], gaps: string[] = [], join: 'or' | 'and' = 'or') => ({
    id: id('ae'),
    label,
    phaseId,
    description: '',
    supportingAssetIds: assets,
    likelihood,
    join,
    techniques: [] as string[],
    gapIds: gaps,
  });
  const k1 = act('Reconnaissance externe sources ouvertes', 'know', 4);
  const k2 = act('Reconnaissance externe avancée', 'know', 2);
  const e1 = act('Intrusion via mail d’hameçonnage sur service RH', 'enter', 3, [A.postes]);
  const e2 = act('Intrusion via le site du comité d’entreprise (point d’eau)', 'enter', 3, [A.postes]);
  const e3 = act('Intrusion via un canal d’accès préexistant', 'enter', 2);
  const e4 = act('Corruption d’un personnel de l’équipe R&D', 'enter', 2);
  const e5 = act('Corruption d’un prestataire d’entretien des locaux', 'enter', 2);
  const f1 = act('Reconnaissance interne réseaux bureautique & IT', 'find', 3, [A.srvInt], [G.r8]);
  const f2 = act('Latéralisation vers le réseau LAN R&D', 'find', 3, [A.srvInt]);
  const f3 = act('Clé USB piégée connectée sur un poste de R&D', 'find', 3, [A.postes]);
  const x1 = act('Création et maintien d’un canal d’exfiltration via un poste Internet', 'exploit', 3, [A.postes]);
  const x2 = act('Vol et exploitation de données de R&D', 'exploit', 4, [A.srvInt]);
  const ln = (a: { id: string }, b: { id: string }) => ({ id: id('lnk'), from: a.id, to: b.id });
  const op = (attackPathId: string, method: 'elementary' | 'express', express: number | null, justification: string) => ({
    id: id('so'),
    attackPathId,
    description: '',
    method,
    expressLikelihood: express,
    likelihoodOverride: null,
    justification,
    phases: CTRE_PHASES.map((p) => ({ ...p })),
    actions: [] as ReturnType<typeof act>[],
    links: [] as ReturnType<typeof ln>[],
  });
  const direct = op(
    PA.direct,
    'elementary',
    null,
    'Nombreuses vulnérabilités techniques et organisationnelles : utilisateurs peu sensibilisés, site du comité d’entreprise exposé, maintien en condition de sécurité quasi inexistant, réseaux non cloisonnés, flux sortants non supervisés.',
  );
  direct.description =
    'L’attaquant s’introduit par hameçonnage du service RH, par le site du comité d’entreprise piégé ou par un canal préexistant, accède aux données de R&D faute de cloisonnement puis les exfiltre. Variantes : corruption d’un salarié R&D, ou d’un agent d’entretien branchant une clé USB piégée.';
  direct.actions = [k1, k2, e1, e2, e3, e4, e5, f1, f2, f3, x1, x2];
  direct.links = [ln(k1, e1), ln(k1, e2), ln(e1, f1), ln(e2, f1), ln(e3, f1), ln(f1, f2), ln(f2, x1), ln(x1, x2), ln(k2, e4), ln(e4, x2), ln(k2, e5), ln(e5, f3), ln(f3, x1)];
  data.operationalScenarios = [
    direct,
    op(PA.lab, 'express', 2, 'Le laboratoire détient une partie des travaux ; sa sécurité est moyenne.'),
    op(PA.presta, 'express', 4, 'Le prestataire dispose de droits d’accès élevés et la sécurité de son SI est faible : intrusion et exfiltration très faciles.'),
    op(PA.maint, 'express', 2, ''),
    op(PA.label, 'express', 1, ''),
  ];

  normalize(data); // crée les risques R1…R5 dans l'ordre des chemins

  const rk = (pathId: string) => data.risks.find((r) => r.attackPathId === pathId)!;
  const setRisk = (pathId: string, label: string, treatment: EbiosData['risks'][number]['treatment'], rg: number | null, rv: number | null, extra: Partial<EbiosData['risks'][number]> = {}) =>
    Object.assign(rk(pathId), { label, treatment, residualGravity: rg, residualLikelihood: rv, ...extra });
  setRisk(PA.direct, 'Un concurrent vole des informations de R&D grâce à un canal d’exfiltration direct', 'reduce', null, 2);
  setRisk(PA.lab, 'Un concurrent vole des informations de R&D en exfiltrant celles détenues par le laboratoire', 'reduce', null, 1);
  setRisk(PA.presta, 'Un concurrent vole des informations de R&D grâce à un canal d’exfiltration via le prestataire informatique', 'reduce', null, 3, {
    decision: 'La direction maintient le risque à un niveau résiduel élevé : le prestataire est opposé aux mesures. Pistes : entrer à son capital ou changer de prestataire.',
    residualManagement: 'Suivi trimestriel en comité ; étude de changement de prestataire.',
  });
  setRisk(PA.maint, 'Un activiste provoque un arrêt de la production des vaccins en compromettant l’équipement de maintenance du fournisseur de matériel', 'reduce', null, 1);
  setRisk(PA.label, 'Un activiste perturbe la distribution de vaccins en modifiant leur étiquetage', 'reduce', null, 1);

  const R = (pathId: string) => rk(pathId).id;
  const mes = (label: string, category: Measure['category'], risks: string[], owner: string, obstacles: string, cost: number, effort: string, status: Measure['status'], priority: Measure['priority'] = ''): Measure => ({
    id: id('mes'),
    label,
    category,
    origin: 'treatment',
    riskIds: risks,
    gapIds: [],
    owner,
    obstacles,
    cost,
    effort,
    dueDate: '',
    status,
    priority,
    notes: '',
  });
  data.measures = [
    mes('Sensibilisation renforcée à l’hameçonnage par un prestataire spécialisé', 'governance', [R(PA.direct)], 'RSSI', 'Validation du CHSCT', 1, '6 mois', 'in_progress'),
    mes('Audit de sécurité technique et organisationnel de l’ensemble du SI bureautique par un PASSI', 'governance', [R(PA.direct), R(PA.label)], 'RSSI', '', 2, '10 j/h', 'todo', 'P1'),
    mes('Clause de garantie d’un niveau de sécurité satisfaisant dans les contrats avec les prestataires et laboratoires', 'governance', [R(PA.lab), R(PA.presta), R(PA.maint)], 'Équipe juridique', 'Effectué au fil de l’eau à la renégociation des contrats', 2, '18 mois', 'in_progress'),
    mes('Procédure de signalement de tout incident de sécurité ayant lieu chez un prestataire ou un laboratoire', 'governance', [R(PA.lab), R(PA.presta), R(PA.maint)], 'RSSI / équipe juridique', '', 2, '5 j/h', 'todo', 'P2'),
    mes('Audit de sécurité organisationnel des prestataires et laboratoires clés, et suivi des plans d’action', 'governance', [R(PA.lab), R(PA.presta), R(PA.maint)], 'RSSI', 'Acceptation de la démarche par les prestataires et laboratoires', 2, '6 mois', 'todo'),
    mes('Limitation des données transmises aux laboratoires au juste besoin', 'governance', [R(PA.lab)], 'Équipe R&D', '', 1, '3 mois', 'done'),
    mes('Protection renforcée des données de R&D sur le SI (chiffrement, cloisonnement)', 'protection', [R(PA.direct), R(PA.presta)], 'DSI', '', 3, '9 mois', 'in_progress'),
    mes('Renforcement du contrôle d’accès physique au bureau R&D', 'protection', [R(PA.direct)], 'Équipe sûreté', '', 2, '3 mois', 'done'),
    mes('Renforcement de la sécurité du système industriel selon les recommandations de l’ANSSI', 'protection', [R(PA.maint), R(PA.label)], 'RSSI / DSI', 'Stratégie et plan d’action à définir et valider', 0, '12 mois', 'todo'),
    mes('Chiffrement des échanges de données avec les laboratoires', 'protection', [R(PA.lab)], '', '', 3, '9 mois', 'todo'),
    mes('Surveillance renforcée des flux entrants et sortants (sonde IDS) et analyse outillée des journaux', 'defense', [R(PA.direct)], 'DSI', 'Achat d’un outil, budget à provisionner', 2, '9 mois', 'todo'),
    mes('Renforcement du plan de continuité d’activité', 'resilience', [R(PA.maint), R(PA.label)], 'Équipe continuité d’activité', '', 2, '6 mois', 'in_progress'),
  ];
  data.measures.push({ ...mes('Rédiger et appliquer la politique de sauvegarde des composants critiques', 'protection', [], 'DSI', 'Groupe de travail en cours', 1, '3 mois', 'in_progress', 'P1'), origin: 'baseline', gapIds: [G.r37] });

  data.monitoring = {
    indicators: [
      { id: id('ind'), label: 'Les comités de pilotage SSI ont lieu aux échéances prévues', target: '100 %', frequency: 'Semestrielle', owner: 'RSSI' },
      { id: id('ind'), label: 'Pourcentage de mesures passées « En cours » ou « Terminé »', target: '80 % à 12 mois', frequency: 'Trimestrielle', owner: 'RSSI' },
      { id: id('ind'), label: 'Nombre d’écarts du socle réduits', target: 'Tous à 18 mois', frequency: 'Semestrielle', owner: 'DSI' },
    ],
    committee: 'Direction générale, RSSI, DSI, responsables R&D et production.',
    committeeFrequencyMonths: 6,
    triggers: [
      { id: id('trg'), label: 'Évolution de la réglementation sanitaire ou cyber', owner: 'Service juridique' },
      { id: id('trg'), label: 'Nouvelle vulnérabilité sur un bien support', owner: 'Service informatique' },
      { id: id('trg'), label: 'Hausse des attaques par rançongiciel contre des systèmes industriels (menace cybercriminelle sous surveillance)', owner: 'RSSI' },
    ],
    continuousImprovement: '',
  };
  normalize(data);

  const now = nowIso();
  return {
    id: newId('study'),
    title: 'Exemple — Société de biotechnologie (guide ANSSI)',
    organization: 'BioTech (fictive)',
    version: '1.0',
    classification: 'Exemple pédagogique',
    createdAt: now,
    updatedAt: now,
    methodId: 'ebios-rm',
    methodDataVersion: 1,
    profileId: 'full',
    participants: [
      { id: P.dg, name: 'Direction générale', role: 'Direction', organization: 'BioTech', email: '' },
      { id: P.rd, name: 'Responsable R&D', role: 'Métier', organization: 'BioTech', email: '' },
      { id: P.rssi, name: 'RSSI', role: 'RSSI', organization: 'BioTech', email: '' },
      { id: P.dsi, name: 'DSI', role: 'DSI', organization: 'BioTech', email: '' },
      { id: P.prod, name: 'Responsable production', role: 'Métier', organization: 'BioTech', email: '' },
    ],
    comments: [],
    sessions: [],
    workshopStates: {},
    data,
  };
}

import { newId, nowIso } from '../../core/ids';
import type { Study } from '../../core/study';
import { defaultScales } from './defaults';
import { normalize } from './normalize';
import { OberiskDataSchema, type OberiskData } from './schema';

/**
 * Étude d'exemple Obérisk : transposition du cas fil rouge du guide ANSSI
 * EBIOS RM v1.5 (société de biotechnologie fabriquant des vaccins), pour
 * comparer les deux approches sur un même sujet. Positions et cotations illustratives.
 */
export function exampleStudy(): Study<OberiskData> {
  const id = newId;
  const d = OberiskDataSchema.parse({ scales: defaultScales() });
  const M = { m1: id('mis') };
  const A = { rd: id('vm'), fab: id('vm'), qc: id('vm') };
  d.scope = {
    identification: 'Analyse de risques de cybersécurité — SI R&D et production',
    context: 'Société de biotechnologie fabriquant des vaccins ; maturité cyber estimée faible.',
    purpose: 'Identifier les risques numériques et les exigences de sécurité prioritaires.',
    overview: '',
    applicableDocuments: 'Charte informatique',
    referencedDocuments: 'ANSSI, EBIOS Risk Manager — Le Guide, v1.5 (2024) ; Club EBIOS, Obérisk',
  };
  d.framing = {
    ...d.framing,
    objectives: ['Identifier les risques pesant sur la R&D et la production', 'Définir un plan de traitement priorisé'],
    missions: [{ id: M.m1, label: 'Identifier et fabriquer des vaccins' }],
    commonOwner: '',
    standards: ['ANSSI hygiène de base', 'ISO 27002'],
    abbreviations: [{ id: id('abr'), term: 'R&D', meaning: 'Recherche et développement' }],
  };
  d.businessAssets = [
    { id: A.rd, name: 'Travaux de R&D', kind: 'information', needs: [{ id: id('need'), criteria: ['C'], sensitivity: 85 }], owner: 'Pharmacien', composite: false, components: '', missionIds: [M.m1], notes: '' },
    { id: A.fab, name: 'Fabrication des vaccins', kind: 'function', needs: [{ id: id('need'), criteria: ['D'], sensitivity: 90 }], owner: 'Responsable production', composite: false, components: '', missionIds: [M.m1], notes: '' },
    { id: A.qc, name: 'Traçabilité et contrôle qualité', kind: 'information', needs: [{ id: id('need'), criteria: ['I'], sensitivity: 75 }], owner: 'Responsable qualité', composite: false, components: '', missionIds: [M.m1], notes: '' },
  ];
  normalize(d);
  const fe = (assetId: string) => d.fearedEvents.find((f) => f.assetId === assetId)!.id;
  d.fearedEvents.find((f) => f.assetId === A.rd)!.label = 'Fuite des travaux de R&D';
  d.fearedEvents.find((f) => f.assetId === A.fab)!.label = 'Arrêt de la production > 1 semaine en pic d’épidémie';
  d.fearedEvents.find((f) => f.assetId === A.qc)!.label = 'Altération des résultats de contrôle qualité';
  d.impacts = [
    { id: id('imp'), label: 'Perte d’avantage concurrentiel', severity: 65, fearedEventIds: [fe(A.rd)] },
    { id: id('imp'), label: 'Pertes financières', severity: 55, fearedEventIds: [fe(A.rd), fe(A.fab)] },
    { id: id('imp'), label: 'Santé publique mise en danger', severity: 92, fearedEventIds: [fe(A.fab), fe(A.qc)] },
    { id: id('imp'), label: 'Non-conformité sanitaire, sanctions', severity: 80, fearedEventIds: [fe(A.qc)] },
  ];
  const SA = { srv: id('bs'), postes: id('bs'), prod: id('bs'), team: id('bs'), site: id('bs'), cloud: id('bs') };
  d.supportingAssets = [
    { id: SA.team, name: 'Équipe R&D', category: 'human', status: 'asset', group: '', notes: '' },
    { id: SA.srv, name: 'Serveurs bureautiques internes', category: 'it', status: 'asset', group: '', notes: '' },
    { id: SA.postes, name: 'Postes R&D et RH', category: 'it', status: 'asset', group: '', notes: '' },
    { id: SA.prod, name: 'Systèmes de production', category: 'it', status: 'asset', group: '', notes: '' },
    { id: SA.cloud, name: 'Stockage des données de laboratoire', category: 'it', status: 'undetermined', group: '', notes: 'Hébergement interne ou chez le laboratoire partenaire : à décider.' },
    { id: SA.site, name: 'Bureau d’études', category: 'infrastructure', status: 'asset', group: '', notes: '' },
  ];
  const BM = { av: id('bm'), fw: id('bm'), patch: id('bm'), aware: id('bm'), usb: id('bm'), backup: id('bm') };
  d.baselineMeasures = [
    { id: BM.av, label: 'Antivirus sur les postes', type: 'technical', compliance: 'full', supportingAssetIds: [SA.postes] },
    { id: BM.fw, label: 'Pare-feu périmétrique', type: 'technical', compliance: 'full', supportingAssetIds: [SA.srv] },
    { id: BM.usb, label: 'Restriction des ports USB', type: 'technical', compliance: 'none', supportingAssetIds: [SA.postes] },
    { id: BM.aware, label: 'Sensibilisation à la prise de poste', type: 'organizational', compliance: 'partial', supportingAssetIds: [SA.team] },
    { id: BM.patch, label: 'Gestion des correctifs de sécurité', type: 'procedural', compliance: 'partial', supportingAssetIds: [SA.srv, SA.postes] },
    { id: BM.backup, label: 'Politique de sauvegarde', type: 'procedural', compliance: 'none', supportingAssetIds: [SA.srv] },
  ];
  const RO = { conc: id('sr'), act: id('sr'), crim: id('sr'), insider: id('sr'), virus: id('sr'), state: id('sr') };
  d.riskOrigins = [
    { id: RO.conc, label: 'Concurrent', column: 'external', likelihood: 82, justification: 'Publication récente annonçant l’aboutissement imminent des recherches.' },
    { id: RO.act, label: 'Activiste anti-vaccins', column: 'external', likelihood: 60, justification: 'Regain d’activité médiatique à la reprise de la campagne de vaccination.' },
    { id: RO.crim, label: 'Organisation criminelle', column: 'external', likelihood: 35, justification: 'Hausse des rançongiciels, peu de cas sur des systèmes industriels.' },
    { id: RO.insider, label: 'Salarié corrompu', column: 'internal', likelihood: 40, justification: 'Effectif R&D important, pas de contrôle des accès aux données.' },
    { id: RO.virus, label: 'Virus générique', column: 'accidental', likelihood: 70, justification: 'Ports USB non restreints, correctifs appliqués irrégulièrement.' },
    { id: RO.state, label: 'État étranger', column: 'excluded', likelihood: 10, justification: 'Pas d’intérêt stratégique identifié pour un État à ce stade.' },
  ];
  const PR = { steal: id('pair'), sabot: id('pair'), ransom: id('pair'), insider: id('pair') };
  d.pairs = [
    { id: PR.steal, code: '', originId: RO.conc, objective: 'Voler les travaux de R&D pour obtenir un avantage concurrentiel', status: 'retained', justification: '' },
    { id: PR.sabot, code: '', originId: RO.act, objective: 'Saboter la campagne nationale de vaccination', status: 'retained', justification: '' },
    { id: PR.ransom, code: '', originId: RO.crim, objective: 'Extorquer une rançon en menaçant la qualité des vaccins', status: 'later', justification: 'Placé sous surveillance, à traiter à la prochaine itération.' },
    { id: PR.insider, code: '', originId: RO.insider, objective: 'Revendre le savoir-faire de fabrication', status: 'excluded', justification: 'Couvert par le scénario de vol des travaux de R&D.' },
  ];
  const PP = { f3: id('pp'), p3: id('pp'), f2: id('pp'), c1: id('pp'), p2: id('pp') };
  const pp = (pid: string, name: string, quadrant: 'tl' | 'tr' | 'bl' | 'br', exposure: number, reliability: number, re: number | null = null, rr: number | null = null) => ({
    id: pid,
    name,
    quadrant,
    group: '',
    ecosystemId: '',
    exposure,
    reliability,
    dependency: null,
    penetration: null,
    maturity: null,
    trust: null,
    residualExposure: re,
    residualReliability: rr,
    justification: '',
  });
  d.stakeholders = [
    pp(PP.f3, 'Prestataire informatique', 'bl', 12, 4, null, 6),
    pp(PP.p3, 'Laboratoires partenaires', 'tr', 9, 4, 6, null),
    pp(PP.f2, 'Fournisseur de matériel de production', 'br', 12, 6, 8, null),
    pp(PP.c1, 'Établissements de santé', 'tl', 2, 6),
    pp(PP.p2, 'Régulateurs', 'tr', 2, 12),
  ];
  const H = { h1: id('hyp'), h2: id('hyp'), h3: id('hyp') };
  d.hypotheses = [
    { id: H.h1, code: '', text: 'Le concurrent a compromis le SI du prestataire informatique lui permettant d’utiliser ses accès d’administration', likelihood: 4, parentId: '', justification: 'Droits élevés et sécurité faible du prestataire.' },
    { id: H.h2, code: '', text: 'Le concurrent a infiltré le SI du laboratoire lui permettant d’accéder à une partie des travaux', likelihood: 2, parentId: '', justification: '' },
    { id: H.h3, code: '', text: 'L’activiste a piégé l’outil de maintenance du fournisseur lui permettant d’agir sur la ligne de production', likelihood: 2, parentId: '', justification: '' },
  ];
  const RT = { a: id('route'), b: id('route'), c: id('route'), sa: id('route'), sb: id('route') };
  const route = (rid: string, pairId: string, label: string, direct: boolean, sh: string[], hy: string[], fes: string[]) => ({ id: rid, pairId, suffix: '', label, direct, stakeholderIds: sh, hypothesisIds: hy, fearedEventIds: fes });
  d.routes = [
    route(RT.a, PR.steal, 'Exfiltration directe depuis le SI de R&D', true, [], [], [fe(A.rd)]),
    route(RT.b, PR.steal, 'Exfiltration via le laboratoire partenaire', false, [PP.p3], [H.h2], [fe(A.rd)]),
    route(RT.c, PR.steal, 'Exfiltration via le prestataire informatique', false, [PP.f3], [H.h1], [fe(A.rd)]),
    route(RT.sa, PR.sabot, 'Modification de l’étiquetage des vaccins', true, [], [], [fe(A.fab)]),
    route(RT.sb, PR.sabot, 'Arrêt de la production via l’outil de maintenance', false, [PP.f2], [H.h3], [fe(A.fab)]),
  ];
  d.ecosystemMeasures = [
    { id: id('meco'), label: 'Audit de sécurité contractuel et suivi du plan d’action du prestataire', stakeholderIds: [PP.f3], hypothesisIds: [H.h1] },
    { id: id('meco'), label: 'Limiter les données transmises aux laboratoires au juste besoin', stakeholderIds: [PP.p3], hypothesisIds: [H.h2] },
    { id: id('meco'), label: 'Matériels de maintenance administrés par la DSI', stakeholderIds: [PP.f2], hypothesisIds: [H.h3] },
  ];
  normalize(d);
  const ph = (likelihood: number | null, actors: string[] = [], existing: string[] = [], proposed: string[] = []) => ({ likelihood, actors, existingMeasureIds: existing, existingFree: [], proposed });
  const act = (label: string, phase: number) => ({ id: id('ae'), label, phase, note: '' });
  const a1 = act('Recherche en sources ouvertes', 0);
  const a2 = act('Hameçonnage ciblé du service RH', 1);
  const a3 = act('Point d’eau sur le site du comité d’entreprise', 1);
  const a4 = act('Cartographie du réseau bureautique', 2);
  const a5 = act('Latéralisation vers le LAN R&D', 3);
  const a6 = act('Exfiltration des travaux par un canal chiffré', 4);
  const ln = (x: { id: string }, y: { id: string }) => ({ id: id('lnk'), from: x.id, to: y.id });
  d.operationalScenarios = [
    {
      id: id('so'),
      routeId: RT.a,
      model: 'thales5',
      stateMode: 'Emploi opérationnel (y c. maintenance)',
      phases: [
        ph(4, ['Concurrent']),
        ph(3, ['Concurrent'], [BM.av], ['Sensibilisation renforcée à l’hameçonnage']),
        ph(3, ['Maliciel'], [BM.patch]),
        ph(3, ['Maliciel'], [BM.fw], ['Cloisonnement du réseau R&D']),
        ph(3, ['Maliciel'], [], ['Surveillance des flux sortants (sonde)']),
      ],
      actions: [a1, a2, a3, a4, a5, a6],
      links: [ln(a1, a2), ln(a1, a3), ln(a2, a4), ln(a3, a4), ln(a4, a5), ln(a5, a6)],
      likelihoodOverride: null,
      justification: 'Utilisateurs peu sensibilisés, réseaux non cloisonnés, flux sortants non supervisés.',
    },
    { id: id('so'), routeId: RT.b, model: 'anssi4', stateMode: 'Emploi opérationnel (y c. maintenance)', phases: [ph(3), ph(2), ph(3), ph(3)], actions: [], links: [], likelihoodOverride: null, justification: '' },
    { id: id('so'), routeId: RT.c, model: 'anssi4', stateMode: 'Soutien industriel (y c. évolutif)', phases: [ph(4), ph(4, ['Administrateur du prestataire']), ph(4), ph(4, [], [], ['Chiffrement des données de R&D'])], actions: [], links: [], likelihoodOverride: null, justification: 'Accès d’administration du prestataire.' },
    { id: id('so'), routeId: RT.sa, model: 'anssi4', stateMode: 'Production', phases: [ph(2), ph(1), ph(2), ph(2)], actions: [], links: [], likelihoodOverride: null, justification: '' },
    { id: id('so'), routeId: RT.sb, model: 'anssi4', stateMode: 'Emploi opérationnel (y c. maintenance)', phases: [ph(3), ph(2), ph(3), ph(3, [], [], ['Renforcement de la sécurité du système industriel'])], actions: [], links: [], likelihoodOverride: null, justification: '' },
  ];
  normalize(d);
  const risk = (rid: string) => d.risks.find((r) => r.routeId === rid)!;
  const describe: [string, string, string, OberiskData['risks'][number]['treatment']][] = [
    [RT.a, 'Un concurrent, très motivé, compromet un poste RH par hameçonnage ou point d’eau, se propage faute de cloisonnement jusqu’au LAN R&D et exfiltre les travaux de R&D (fuite, sévérité importante). L’antivirus et le pare-feu ne gênent pas une attaque ciblée.', 'RSSI', 'modify'],
    [RT.b, 'Un concurrent infiltre le SI d’un laboratoire partenaire (hypothèse H2) et y récupère la partie des travaux de R&D qui lui est transmise, provoquant une fuite partielle des travaux.', 'Responsable R&D', 'modify'],
    [RT.c, 'Un concurrent compromet le prestataire informatique (hypothèse H1, évidente) et utilise ses accès d’administration pour exfiltrer l’ensemble des travaux de R&D, sans détection compte tenu de l’absence de supervision.', 'DSI', 'share'],
    [RT.sa, 'Un activiste anti-vaccins modifie l’étiquetage des vaccins pour perturber la distribution pendant la campagne nationale ; l’impact sanitaire et médiatique est critique mais l’attaque est difficile.', 'Responsable production', 'accept'],
    [RT.sb, 'Un activiste piège l’outil de maintenance du fournisseur de matériel (hypothèse H3) pour arrêter la ligne de production plus d’une semaine en pic d’épidémie.', 'Responsable production', 'modify'],
  ];
  for (const [rid, description, owner, treatment] of describe) Object.assign(risk(rid), { description, owner, treatment });
  Object.assign(risk(RT.a), { residualDescription: 'Exfiltration directe résiduelle après sensibilisation, cloisonnement et supervision des flux sortants.', residualLikelihood: 2 });
  Object.assign(risk(RT.b), { residualDescription: 'Fuite limitée aux seules données transmises au juste besoin, chiffrées.', residualLikelihood: 1 });
  Object.assign(risk(RT.c), { residualDescription: 'Risque partagé contractuellement avec le prestataire ; reste élevé tant que sa maturité n’a pas progressé.', residualLikelihood: 3 });
  Object.assign(risk(RT.sb), { residualDescription: 'Arrêt de production résiduel après administration des outils de maintenance par la DSI.', residualLikelihood: 1 });
  d.treatmentActions = [
    { id: id('ta'), label: 'Sensibilisation renforcée à l’hameçonnage', kind: 'measure', dueDate: '', riskIds: [risk(RT.a).id], origin: 'operational' },
    { id: id('ta'), label: 'Cloisonnement du réseau R&D et surveillance des flux sortants', kind: 'measure', dueDate: '', riskIds: [risk(RT.a).id, risk(RT.c).id], origin: 'operational' },
    { id: id('ta'), label: 'Chiffrement des données de R&D', kind: 'measure', dueDate: '', riskIds: [risk(RT.b).id, risk(RT.c).id], origin: 'operational' },
    { id: id('ta'), label: 'Clause de sécurité et audit contractuel du prestataire informatique', kind: 'share', dueDate: '', riskIds: [risk(RT.c).id], origin: 'ecosystem' },
    { id: id('ta'), label: 'Matériels de maintenance administrés par la DSI', kind: 'measure', dueDate: '', riskIds: [risk(RT.sb).id], origin: 'ecosystem' },
  ];
  d.synthesis = {
    ...d.synthesis,
    w1: 'Trois valeurs métier essentielles ; le socle présente des écarts sur la restriction des ports USB, les correctifs et les sauvegardes.',
    conclusion: 'Le vol des travaux de R&D via le prestataire informatique reste le risque prioritaire ; son traitement passe par une évolution contractuelle et le renforcement de la maturité du prestataire.',
  };
  normalize(d);
  const now = nowIso();
  return {
    id: newId('study'),
    title: 'Exemple Obérisk — Société de biotechnologie',
    organization: 'BioTech (fictive)',
    version: '1.0',
    classification: 'Exemple pédagogique',
    createdAt: now,
    updatedAt: now,
    methodId: 'oberisk',
    methodDataVersion: 1,
    profileId: 'full',
    participants: [
      { id: id('ppl'), name: 'Animateur Obérisk', role: 'Animateur', organization: '', email: '' },
      { id: id('ppl'), name: 'RSSI', role: 'RSSI', organization: 'BioTech', email: '' },
      { id: id('ppl'), name: 'DSI', role: 'DSI', organization: 'BioTech', email: '' },
    ],
    comments: [],
    sessions: [],
    workshopStates: {},
    data: d,
  };
}

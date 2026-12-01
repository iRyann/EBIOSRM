import type { MethodPlugin, StepDef, WorkshopDef } from '../../core/method';
import type { Study } from '../../core/study';
import { feLabel, feSeverity, riskRows } from './calc';
import { defaultScales } from './defaults';
import { exampleStudy } from './example';
import { ACTION_KIND, CRITERIA, ORIGIN_COLUMN, PAIR_STATUS, TREATMENT } from './labels';
import { normalize } from './normalize';
import { reportSections } from './report';
import { check } from './rules';
import { OberiskDataSchema, type OberiskData } from './schema';
import { AssetsView, BaselineView, FearedEventsView, FramingView, SupportingAssetsView } from './views/w1';
import { EcosystemMeasuresView, EcosystemView, HypothesesView, OriginsView, PairsView, StrategicView } from './views/w23';
import { InitialRegistryView, OperationalView, ResidualRegistryView, RiskMapsView, SynthesisView, TreatmentView } from './views/w45';

const DATA_VERSION = 1;
const step = (s: StepDef<OberiskData>) => s;
const REF = 'Guide de l’animateur Obérisk v8.1';

const workshops: WorkshopDef<OberiskData>[] = [
  {
    id: 'ow1',
    code: '1',
    title: 'Cadrage et socle de sécurité',
    color: '#e5157a',
    objective: 'Poser le cadre, identifier les valeurs métier et leurs besoins de sécurité, évaluer les impacts des événements redoutés, recenser les biens supports et le socle de sécurité.',
    participants: ['Direction', 'Experts métier', 'RSSI', 'DSI', 'Animateur Obérisk'],
    inputs: ['Description de la solution', 'Schéma d’architecture', 'Référentiels applicables'],
    outputs: ['Objectifs, missions, itérations', 'Valeurs métier et besoins de sécurité', 'Événements redoutés, impacts et sévérité', 'Biens supports', 'Socle de sécurité et conformité'],
    duration: 'une ou deux séances courtes',
    steps: [
      step({
        id: 'o1a',
        code: '1.1',
        title: 'Cadre de l’étude',
        summary: 'Objectifs (notes roses), missions (notes bleu ciel), itérations, référentiels et identification du document.',
        help: {
          tips: ['2 ou 3 objectifs et 2 ou 3 missions au plus.', 'Les séances (dates, objectifs, participants) se saisissent dans Étude › Séances de travail.'],
          reference: `${REF}, § 2.3 et 3.1`,
        },
        View: FramingView,
        isStarted: (d) => d.framing.objectives.length + d.framing.missions.length > 0,
      }),
      step({
        id: 'o1b',
        code: '1.2a',
        title: 'Valeurs métier et besoins',
        summary: 'Valeurs métier (notes mauves) placées sur l’axe des besoins de sécurité : fonctions au-dessus, informations en dessous.',
        help: {
          tips: [
            'Indiquer pour chaque valeur métier les critères en jeu : C, I, D, P (vie privée), éventuellement T.',
            'Seule la position relative compte : plus à droite, besoin plus élevé.',
            'Éviter les besoins redondants en les portant sur l’actif au cycle de vie le plus long.',
            '10 valeurs métier au plus ; regrouper au besoin en valeurs composites.',
          ],
          reference: `${REF}, § 3.1, activité 1-2`,
        },
        View: AssetsView,
        isStarted: (d) => d.businessAssets.length > 0,
      }),
      step({
        id: 'o1c',
        code: '1.2b',
        title: 'Événements redoutés et impacts',
        summary: 'Un événement redouté (¬C, ¬I, ¬D…) par besoin ; impacts (notes orange) placés sur l’axe de sévérité.',
        help: {
          tips: ['Un impact commun à plusieurs événements redoutés peut être partagé.', 'Placer les impacts identiques au même niveau de sévérité.'],
          reference: `${REF}, § 3.1, activité 1-3`,
        },
        View: FearedEventsView,
        isStarted: (d) => d.impacts.length > 0,
      }),
      step({
        id: 'o1d',
        code: '1.3',
        title: 'Architecture et biens supports',
        summary: 'Biens supports humains, informatiques et d’infrastructure, sur le schéma d’architecture.',
        help: {
          tips: [
            'Traiter les biens supports après les événements redoutés : ils servent surtout à l’atelier 4.',
            'Signaler les éléments dont l’appartenance au périmètre n’est pas tranchée (bien support ou partie prenante).',
          ],
          reference: `${REF}, § 3.1`,
        },
        View: SupportingAssetsView,
        isStarted: (d) => d.supportingAssets.length > 0,
      }),
      step({
        id: 'o1e',
        code: '1.4',
        title: 'Socle de sécurité',
        summary: 'Mesures techniques, organisationnelles et procédurales, et leur niveau de conformité ; mesures par bien support.',
        help: { tips: ['Les mesures partiellement ou non implémentées sont des fragilités à exploiter dans les scénarios de l’atelier 4.'], reference: `${REF}, § 3.1, activité 1-4` },
        View: BaselineView,
        isStarted: (d) => d.baselineMeasures.length > 0,
      }),
    ],
  },
  {
    id: 'ow2',
    code: '2',
    title: 'Sources de risque',
    color: '#6d2163',
    objective: 'Identifier les sources de risque, évaluer leur vraisemblance de passage à l’acte et retenir les couples source de risque / objectif visé.',
    participants: ['Direction', 'Experts métier', 'RSSI', 'Animateur Obérisk'],
    inputs: ['Valeurs métier (atelier 1)', 'Connaissance de la menace'],
    outputs: ['Sources de risque évaluées (et exclues, justifiées)', 'Couples SR/OV retenus, reportés et exclus, identifiés R1, R2…'],
    steps: [
      step({
        id: 'o2a',
        code: '2.1',
        title: 'Sources de risque',
        summary: 'Sources externes, internes, accidentelles ou exclues, placées selon leur vraisemblance de passage à l’acte (notes vertes).',
        help: {
          tips: [
            'Obérisk évalue la source de risque indépendamment de ses objectifs : simplification assumée.',
            'Une colonne « externe » ou « interne » vide doit interroger.',
            'Les sources non malveillantes (erreur, virus générique) aident à imaginer des scénarios exploitant une situation anormale.',
            'Documenter les justifications, y compris des exclusions.',
          ],
          reference: `${REF}, § 3.2`,
        },
        View: OriginsView,
        isStarted: (d) => d.riskOrigins.length > 0,
      }),
      step({
        id: 'o2b',
        code: '2.2',
        title: 'Couples SR/OV',
        summary: 'Objectifs visés (notes roses) identifiés R1, R2… ; retenus maintenant, plus tard ou exclus.',
        help: { tips: ['Les identifiants assurent la traçabilité jusqu’aux risques (R1 → R1a, R1b…).'], reference: `${REF}, § 3.2` },
        View: PairsView,
        isStarted: (d) => d.pairs.length > 0,
      }),
    ],
  },
  {
    id: 'ow3',
    code: '3',
    title: 'Scénarios stratégiques',
    color: '#00a7a2',
    objective: 'Cartographier la dangerosité de l’écosystème, construire les chemins d’attaque, formaliser les hypothèses et proposer le socle de sécurité de l’écosystème.',
    participants: ['Experts métier', 'Achats / juridique', 'Architectes', 'RSSI', 'Animateur Obérisk'],
    inputs: ['Événements redoutés (atelier 1)', 'Couples SR/OV retenus (atelier 2)', 'Vue écosystème'],
    outputs: ['Cartographie de dangerosité', 'Chemins d’attaque R1a, R1b…', 'Hypothèses sur l’écosystème', 'Mesures proposées sur l’écosystème'],
    steps: [
      step({
        id: 'o3a',
        code: '3.1',
        title: 'Écosystème',
        summary: 'Parties prenantes (notes grises) placées selon l’exposition du système et leur fiabilité cyber ; une cartographie par état ou mode si besoin.',
        help: {
          tips: [
            'Le centre de la carte concentre le danger (exposition forte, fiabilité faible).',
            'Les critères ANSSI (dépendance, pénétration, maturité, confiance) peuvent guider le placement.',
            'Seule la position relative compte : elle fixe les priorités de sécurisation.',
          ],
          reference: `${REF}, § 3.3, activité 3-1`,
        },
        View: EcosystemView,
        isStarted: (d) => d.stakeholders.length > 0,
      }),
      step({
        id: 'o3b',
        code: '3.2',
        title: 'Scénarios stratégiques',
        summary: 'Pour chaque couple retenu : chemins d’attaque depuis la source de risque, à travers l’écosystème, jusqu’aux événements redoutés.',
        help: { tips: ['Réserver « a » (ou « d ») à l’attaque directe.', 'La sévérité du scénario découle des événements redoutés.'], reference: `${REF}, § 3.3, activité 3-2` },
        View: StrategicView,
        isStarted: (d) => d.routes.length > 0,
      }),
      step({
        id: 'o3c',
        code: '3.3',
        title: 'Hypothèses',
        summary: 'Hypothèses sur l’écosystème (notes vert clair), classées de « tirée par les cheveux » à « évidente ».',
        help: {
          tips: [
            'Facultatif, mais utile : la vraisemblance d’une attaque passant par l’écosystème est souvent mal prise en compte.',
            'Forme : « <attaquant> a <action> sur <partie prenante> lui permettant de <capacité> ».',
          ],
          reference: `${REF}, § 3.3`,
        },
        View: HypothesesView,
        isStarted: (d) => d.hypotheses.length > 0,
      }),
      step({
        id: 'o3d',
        code: '3.4',
        title: 'Socle de l’écosystème',
        summary: 'Mesures proposées sur les parties prenantes et leur effet sur la cartographie (flèches).',
        help: { tips: ['Les mesures restent des propositions jusqu’à l’atelier 5.'], reference: `${REF}, § 3.3, activité 3-3` },
        View: EcosystemMeasuresView,
        isStarted: (d) => d.ecosystemMeasures.length > 0,
      }),
    ],
  },
  {
    id: 'ow4',
    code: '4',
    title: 'Scénarios opérationnels',
    color: '#a88f00',
    objective: 'Décrire pour chaque chemin d’attaque le mode opératoire sur la kill chain et en évaluer la vraisemblance.',
    participants: ['RSSI', 'DSI', 'Architectes', 'Spécialiste cybersécurité', 'Animateur Obérisk'],
    inputs: ['Biens supports et socle (atelier 1)', 'Chemins d’attaque et hypothèses (atelier 3)'],
    outputs: ['Scénarios opérationnels', 'Vraisemblance par phase et globale', 'Mesures supplémentaires proposées'],
    steps: [
      step({
        id: 'o4',
        code: '4.1',
        title: 'Scénarios opérationnels',
        summary: 'Kill chain à 4 ou 5 phases : acteurs, mesures en place, actions élémentaires (notes rouges), mesures proposées, vraisemblance par phase.',
        help: {
          tips: [
            'Préciser l’état ou le mode du système au début de l’attaque.',
            'Noter les mesures supplémentaires dès qu’elles viennent à l’esprit ; elles seront triées à l’atelier 5.',
            'Vraisemblance cumulée de gauche à droite : la dernière valeur est celle du scénario.',
          ],
          reference: `${REF}, § 3.4`,
        },
        View: OperationalView,
        isStarted: (d) => d.operationalScenarios.length > 0,
      }),
    ],
  },
  {
    id: 'ow5',
    code: '5',
    title: 'Traitement du risque',
    color: '#e3394a',
    objective: 'Décrire et cartographier les risques initiaux, décider de leur traitement, puis décrire et cartographier les risques résiduels.',
    participants: ['Direction', 'Experts métier', 'RSSI', 'DSI', 'Animateur Obérisk'],
    inputs: ['Scénarios des ateliers 3 et 4', 'Mesures proposées'],
    outputs: ['Registre des risques initiaux', 'Cartographies initiale et résiduelle', 'Traitement (accepter, modifier, refuser, partager)', 'Registre des risques résiduels', 'Synthèse'],
    steps: [
      step({
        id: 'o5a',
        code: '5.1',
        title: 'Registre des risques initiaux',
        summary: 'Description complète de chaque scénario de risque, responsable, vraisemblance et niveau.',
        help: {
          tips: ['La vraisemblance tient compte de la source de risque, des hypothèses et du scénario opérationnel.', 'Une description de moins de trois lignes est sans doute incomplète.'],
          reference: `${REF}, § 3.5`,
        },
        View: InitialRegistryView,
        isStarted: (d) => d.risks.some((r) => !!r.description),
      }),
      step({
        id: 'o5b',
        code: '5.2',
        title: 'Synthèse des risques',
        summary: 'Cartographies des risques initiaux (avec pistes de traitement) et résiduels.',
        View: RiskMapsView,
        isStarted: (d) => d.risks.some((r) => !!r.description),
      }),
      step({
        id: 'o5c',
        code: '5.3',
        title: 'Traitement',
        summary: 'Accepter, modifier, refuser ou partager chaque risque ; mesures (notes jaunes) et changements d’activité (notes bleues) avec échéance.',
        help: { tips: ['Reprendre d’avance les mesures proposées aux ateliers 3 et 4 puis supprimer celles non retenues.'], reference: `${REF}, § 3.5` },
        View: TreatmentView,
        isStarted: (d) => d.risks.some((r) => !!r.treatment),
      }),
      step({
        id: 'o5d',
        code: '5.4',
        title: 'Registre des risques résiduels',
        summary: 'Risques renommés RRx et reformulés après traitement.',
        View: ResidualRegistryView,
        isStarted: (d) => d.risks.some((r) => !!r.residualDescription),
      }),
      step({
        id: 'o5e',
        code: '5.5',
        title: 'Synthèse de l’étude',
        summary: 'Un paragraphe par atelier et une conclusion.',
        View: SynthesisView,
        isStarted: (d) => !!(d.synthesis.conclusion || d.synthesis.w1),
      }),
    ],
  },
];

function parseData(raw: unknown, fromVersion: number): OberiskData {
  void fromVersion; // migrations futures : if (fromVersion < 2) { … }
  const obj = (raw && typeof raw === 'object' ? { ...(raw as object) } : {}) as Record<string, unknown>;
  if (!obj.scales) obj.scales = defaultScales();
  const res = OberiskDataSchema.safeParse(obj);
  if (!res.success) throw new Error('Données Obérisk invalides — ' + res.error.issues.slice(0, 5).map((i) => `${i.path.join('.')} : ${i.message}`).join(' ; '));
  normalize(res.data);
  return res.data;
}

function csvTables(study: Study<OberiskData>) {
  const d = study.data;
  const rows = riskRows(d);
  return [
    {
      id: 'evenements-redoutes',
      label: 'Événements redoutés',
      header: ['Événement redouté', 'Critère', 'Sévérité', 'Impacts'],
      rows: d.fearedEvents.map((f) => [feLabel(d, f), CRITERIA[f.criterion], feSeverity(d, f.id) ?? '', d.impacts.filter((i) => i.fearedEventIds.includes(f.id)).map((i) => i.label).join(' ; ')]),
    },
    {
      id: 'sources-de-risque',
      label: 'Sources de risque et couples SR/OV',
      header: ['Id.', 'Source de risque', 'Catégorie', 'Passage à l’acte (0-100)', 'Objectif visé', 'Décision'],
      rows: d.pairs.map((p) => {
        const o = d.riskOrigins.find((r) => r.id === p.originId);
        return [p.code, o?.label ?? '', o ? ORIGIN_COLUMN[o.column] : '', o?.likelihood ?? '', p.objective, PAIR_STATUS[p.status]];
      }),
    },
    {
      id: 'registre-risques',
      label: 'Registre des risques (initiaux et résiduels)',
      header: ['N°', 'Description', 'Sévérité', 'Vraisemblance', 'Responsable', 'Traitement', 'N° résiduel', 'Description résiduelle', 'Sévérité résiduelle', 'Vraisemblance résiduelle'],
      rows: rows.map((r) => [r.code, r.risk.description, r.severity ?? '', r.likelihood ?? '', r.risk.owner, TREATMENT[r.risk.treatment], r.residualCode, r.risk.residualDescription, r.residualSeverity ?? '', r.residualLikelihood ?? '']),
    },
    {
      id: 'traitement',
      label: 'Mesures et actions de traitement',
      header: ['Mesure ou action', 'Nature', 'Risques', 'Échéance'],
      rows: d.treatmentActions.map((a) => [a.label, ACTION_KIND[a.kind], a.riskIds.map((id) => rows.find((r) => r.risk.id === id)?.code ?? '').join(', '), a.dueDate]),
    },
  ];
}

function describeTarget(d: OberiskData, id: string): { label: string; stepId: string } | null {
  const f = <T extends { id: string }>(arr: T[]) => arr.find((x) => x.id === id);
  let x: { name?: string; label?: string; code?: string; objective?: string } | undefined;
  if ((x = f(d.businessAssets))) return { label: `Valeur métier « ${x.name} »`, stepId: 'o1b' };
  const fe = f(d.fearedEvents);
  if (fe) return { label: `Événement redouté « ${feLabel(d, fe)} »`, stepId: 'o1c' };
  if ((x = f(d.impacts))) return { label: `Impact « ${x.label} »`, stepId: 'o1c' };
  if ((x = f(d.supportingAssets))) return { label: `Bien support « ${x.name} »`, stepId: 'o1d' };
  if ((x = f(d.baselineMeasures))) return { label: `Mesure du socle « ${x.label} »`, stepId: 'o1e' };
  if ((x = f(d.riskOrigins))) return { label: `Source de risque « ${x.label} »`, stepId: 'o2a' };
  if ((x = f(d.pairs))) return { label: `Couple ${x.code} « ${x.objective} »`, stepId: 'o2b' };
  if ((x = f(d.stakeholders))) return { label: `Partie prenante « ${x.name} »`, stepId: 'o3a' };
  if ((x = f(d.hypotheses))) return { label: `Hypothèse ${x.code}`, stepId: 'o3c' };
  if ((x = f(d.ecosystemMeasures))) return { label: `Mesure sur l’écosystème « ${x.label} »`, stepId: 'o3d' };
  if (f(d.operationalScenarios)) return { label: 'Scénario opérationnel', stepId: 'o4' };
  const r = riskRows(d).find((y) => y.risk.id === id);
  if (r) return { label: `Risque ${r.code}`, stepId: 'o5a' };
  if ((x = f(d.treatmentActions))) return { label: `Action « ${x.label} »`, stepId: 'o5c' };
  return null;
}

export const oberisk: MethodPlugin<OberiskData> = {
  id: 'oberisk',
  label: 'Obérisk (EBIOS RM agile)',
  shortLabel: 'Obérisk',
  description: 'Approche agile, graphique et collaborative d’EBIOS Risk Manager, en séances courtes autour d’affiches (Thales, Club EBIOS).',
  reference: 'Obérisk v8 — Thales, publié par le Club EBIOS (licence CC BY-NC-SA) ; méthode EBIOS Risk Manager (ANSSI)',
  dataVersion: DATA_VERSION,
  createData: () => {
    const d = OberiskDataSchema.parse({ scales: defaultScales() });
    normalize(d);
    return d;
  },
  parseData,
  normalize,
  profiles: [
    { id: 'full', label: 'Itération complète (ateliers 1 à 5)', description: 'Étude complète en 4 à 7 séances courtes : avant-vente, lancement de projet, première appréciation d’un système existant.', workshopIds: ['ow1', 'ow2', 'ow3', 'ow4', 'ow5'] },
    { id: 'preliminary', label: 'Étude préliminaire', description: 'Sans scénarios opérationnels détaillés.', workshopIds: ['ow1', 'ow2', 'ow3', 'ow5'] },
    { id: 'baseline', label: 'Ateliers 1 et 5 seulement', description: 'Socle de sécurité et traitement.', workshopIds: ['ow1', 'ow5'] },
  ],
  workshops,
  check,
  report: reportSections,
  csvTables,
  describeTarget,
  hideAttendeesInReport: (s) => !s.data.synthesis.showParticipants,
  example: exampleStudy,
};

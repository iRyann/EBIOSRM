import { z } from 'zod';

/**
 * Modèle de données Obérisk : approche agile, graphique et collaborative
 * d'EBIOS Risk Manager (Thales, Club EBIOS, v8). Obérisk raisonne surtout
 * en positions relatives sur des axes (sensibilité, sévérité, vraisemblance,
 * exposition, fiabilité) plutôt qu'en cotations : ces positions sont
 * stockées sur une échelle continue de 0 à 100 (ou 1 à 16 pour l'écosystème)
 * et ramenées aux échelles G1-G4 / V1-V4 quand c'est nécessaire.
 */

const id = z.string();
const ids = z.array(z.string()).default([]);
const text = z.string().default('');
const strings = z.array(z.string()).default([]);
/** Position continue sur un axe, 0 (bas / gauche) à 100 (haut / droite). */
const position = z.number().min(0).max(100).default(50);
const level = z.number().int().min(1).max(4).nullable().default(null);

export const CriterionSchema = z.enum(['C', 'I', 'D', 'P', 'T']);
export type Criterion = z.infer<typeof CriterionSchema>;

/* ---------- Échelles (rapport, cartographies) ---------- */

export const ScaleLevelSchema = z.object({ value: z.number().int(), label: z.string(), description: text });
export const RiskLevelSchema = z.enum(['low', 'medium', 'high']);
export type RiskLevel = z.infer<typeof RiskLevelSchema>;

export const ScalesSchema = z.object({
  severity: z.array(ScaleLevelSchema),
  likelihood: z.array(ScaleLevelSchema),
  riskMatrix: z.array(z.array(RiskLevelSchema)),
  acceptance: z.object({
    low: z.object({ label: z.string(), acceptability: z.string() }),
    medium: z.object({ label: z.string(), acceptability: z.string() }),
    high: z.object({ label: z.string(), acceptability: z.string() }),
  }),
  /** Seuils de dangerosité (exposition / fiabilité) des zones de l'écosystème. */
  threatThresholds: z.object({ watch: z.number(), control: z.number(), danger: z.number() }),
});
export type Scales = z.infer<typeof ScalesSchema>;

/* ---------- Introduction : cadrage documentaire ---------- */

export const ScopeSchema = z.object({
  identification: text,
  context: text,
  purpose: text,
  overview: text,
  applicableDocuments: text,
  referencedDocuments: text,
});

/* ---------- Atelier 1 ---------- */

export const NeedSchema = z.object({
  id,
  /** Critères portés par cette note (même sensibilité). */
  criteria: z.array(CriterionSchema).default([]),
  /** Position sur l'axe des besoins de sécurité (gauche = faible, droite = élevé). */
  sensitivity: position,
});
export type Need = z.infer<typeof NeedSchema>;

export const BusinessAssetSchema = z.object({
  id,
  name: text,
  /** Au-dessus de l'axe : fonction / processus / service ; en dessous : information / donnée / savoir-faire. */
  kind: z.enum(['function', 'information']).default('function'),
  needs: z.array(NeedSchema).default([]),
  owner: text,
  composite: z.boolean().default(false),
  components: text,
  missionIds: ids,
  notes: text,
});
export type BusinessAsset = z.infer<typeof BusinessAssetSchema>;

export const FearedEventSchema = z.object({
  id,
  assetId: z.string(),
  criterion: CriterionSchema,
  label: text,
});
export type FearedEvent = z.infer<typeof FearedEventSchema>;

export const ImpactSchema = z.object({
  id,
  label: text,
  /** Position sur l'axe de sévérité (0 = faible / vert, 100 = élevé / rouge). */
  severity: position,
  /** Un même impact peut être partagé par plusieurs événements redoutés. */
  fearedEventIds: ids,
});
export type Impact = z.infer<typeof ImpactSchema>;

export const SupportingAssetSchema = z.object({
  id,
  name: text,
  category: z.enum(['human', 'it', 'infrastructure']).default('it'),
  /** Bien support, partie prenante de l'écosystème, ou décision en attente. */
  status: z.enum(['asset', 'stakeholder', 'undetermined']).default('asset'),
  group: text,
  notes: text,
});
export type SupportingAsset = z.infer<typeof SupportingAssetSchema>;

export const BaselineMeasureSchema = z.object({
  id,
  label: text,
  type: z.enum(['technical', 'organizational', 'procedural']).default('technical'),
  compliance: z.enum(['full', 'partial', 'none']).default('full'),
  supportingAssetIds: ids,
});
export type BaselineMeasure = z.infer<typeof BaselineMeasureSchema>;

export const AbbreviationSchema = z.object({ id, term: text, meaning: text });

export const FramingSchema = z.object({
  objectives: strings,
  missions: z.array(z.object({ id, label: text })).default([]),
  strategicCycle: z.string().default('3 ans'),
  operationalCycle: z.string().default('1 an'),
  /** Dépositaire commun à toutes les valeurs métier (si unique). */
  commonOwner: text,
  standards: strings,
  otherStandards: strings,
  abbreviations: z.array(AbbreviationSchema).default([]),
  /** Schéma d'architecture (image en data URL), affiché en fond des biens supports. */
  architectureImage: text,
});

/* ---------- Atelier 2 ---------- */

export const RiskOriginSchema = z.object({
  id,
  label: text,
  column: z.enum(['external', 'internal', 'accidental', 'excluded']).default('external'),
  /** Vraisemblance de passage à l'acte (0 = peu vraisemblable, 100 = très vraisemblable). */
  likelihood: position,
  justification: text,
});
export type RiskOrigin = z.infer<typeof RiskOriginSchema>;

export const PairSchema = z.object({
  id,
  /** Identifiant de traçabilité R1, R2… (proposé par Obérisk). */
  code: text,
  originId: text,
  objective: text,
  status: z.enum(['retained', 'later', 'excluded']).default('retained'),
  justification: text,
});
export type Pair = z.infer<typeof PairSchema>;

/* ---------- Atelier 3 ---------- */

export const EcosystemViewSchema = z.object({ id, stateMode: text });

export const StakeholderSchema = z.object({
  id,
  name: text,
  /** Quadrant de la cartographie, utilisé pour regrouper par type. */
  quadrant: z.enum(['tl', 'tr', 'bl', 'br']).default('tr'),
  group: text,
  ecosystemId: text,
  /** Exposition du système à la partie prenante (1 = faible … 16 = forte). */
  exposure: z.number().min(1).max(16).default(4),
  /** Fiabilité cyber de la partie prenante (1 = faible … 16 = forte). */
  reliability: z.number().min(1).max(16).default(8),
  /** Critères ANSSI facultatifs : s'ils sont tous renseignés, ils fixent exposition et fiabilité. */
  dependency: level,
  penetration: level,
  maturity: level,
  trust: level,
  /** Position visée après application des mesures (flèche). */
  residualExposure: z.number().min(1).max(16).nullable().default(null),
  residualReliability: z.number().min(1).max(16).nullable().default(null),
  justification: text,
});
export type Stakeholder = z.infer<typeof StakeholderSchema>;

export const HypothesisSchema = z.object({
  id,
  code: text,
  text,
  /** V1 tirée par les cheveux … V4 évidente. */
  likelihood: level,
  parentId: text,
  justification: text,
});
export type Hypothesis = z.infer<typeof HypothesisSchema>;

export const AttackRouteSchema = z.object({
  id,
  pairId: z.string(),
  /** Suffixe : a, b, c… (« a » ou « d » conventionnellement pour l'attaque directe). */
  suffix: text,
  label: text,
  direct: z.boolean().default(false),
  stakeholderIds: ids,
  hypothesisIds: ids,
  fearedEventIds: ids,
});
export type AttackRoute = z.infer<typeof AttackRouteSchema>;

export const EcosystemMeasureSchema = z.object({
  id,
  label: text,
  stakeholderIds: ids,
  hypothesisIds: ids,
});
export type EcosystemMeasure = z.infer<typeof EcosystemMeasureSchema>;

/* ---------- Atelier 4 ---------- */

export const PhaseDataSchema = z.object({
  likelihood: level,
  actors: strings,
  existingMeasureIds: ids,
  existingFree: strings,
  proposed: strings,
});
export type PhaseData = z.infer<typeof PhaseDataSchema>;

export const OpActionSchema = z.object({ id, label: text, phase: z.number().int().min(0).default(0), note: text });
export type OpAction = z.infer<typeof OpActionSchema>;

export const OperationalScenarioSchema = z.object({
  id,
  routeId: z.string(),
  /** anssi4 : Connaître / Rentrer / Trouver / Exploiter ; thales5 : reconnaissance externe, intrusion, reconnaissance interne, mouvement latéral, exploitation. */
  model: z.enum(['anssi4', 'thales5']).default('thales5'),
  stateMode: text,
  phases: z.array(PhaseDataSchema).default([]),
  actions: z.array(OpActionSchema).default([]),
  links: z.array(z.object({ id, from: z.string(), to: z.string() })).default([]),
  likelihoodOverride: level,
  justification: text,
});
export type OperationalScenario = z.infer<typeof OperationalScenarioSchema>;

/* ---------- Atelier 5 ---------- */

export const RiskSchema = z.object({
  id,
  routeId: z.string(),
  description: text,
  owner: text,
  comments: text,
  likelihoodOverride: level,
  treatment: z.enum(['', 'accept', 'modify', 'avoid', 'share']).default(''),
  residualCode: text,
  residualDescription: text,
  residualOwner: text,
  residualComments: text,
  residualSeverity: level,
  residualLikelihood: level,
});
export type Risk = z.infer<typeof RiskSchema>;

export const TreatmentActionSchema = z.object({
  id,
  label: text,
  /** measure : nouvelle mesure de sécurité ; change : changement d'activité ou de conditions ; share : modalité de partage. */
  kind: z.enum(['measure', 'change', 'share']).default('measure'),
  dueDate: text,
  riskIds: ids,
  origin: z.enum(['new', 'ecosystem', 'operational']).default('new'),
});
export type TreatmentAction = z.infer<typeof TreatmentActionSchema>;

export const SynthesisSchema = z.object({
  w1: text,
  w2: text,
  w3: text,
  w4: text,
  w5: text,
  conclusion: text,
  /** Le guide masque par défaut la liste nominative des participants dans le rapport. */
  showParticipants: z.boolean().default(false),
});

/* ---------- Agrégat ---------- */

export const OberiskDataSchema = z.object({
  scales: ScalesSchema,
  scope: ScopeSchema.default(ScopeSchema.parse({})),
  framing: FramingSchema.default(FramingSchema.parse({})),
  businessAssets: z.array(BusinessAssetSchema).default([]),
  fearedEvents: z.array(FearedEventSchema).default([]),
  impacts: z.array(ImpactSchema).default([]),
  supportingAssets: z.array(SupportingAssetSchema).default([]),
  baselineMeasures: z.array(BaselineMeasureSchema).default([]),
  riskOrigins: z.array(RiskOriginSchema).default([]),
  pairs: z.array(PairSchema).default([]),
  ecosystems: z.array(EcosystemViewSchema).default([]),
  stakeholders: z.array(StakeholderSchema).default([]),
  hypotheses: z.array(HypothesisSchema).default([]),
  routes: z.array(AttackRouteSchema).default([]),
  ecosystemMeasures: z.array(EcosystemMeasureSchema).default([]),
  operationalScenarios: z.array(OperationalScenarioSchema).default([]),
  risks: z.array(RiskSchema).default([]),
  treatmentActions: z.array(TreatmentActionSchema).default([]),
  synthesis: SynthesisSchema.default(SynthesisSchema.parse({})),
});
export type OberiskData = z.infer<typeof OberiskDataSchema>;

import { z } from 'zod';

/**
 * Modèle de données EBIOS Risk Manager — guide ANSSI v1.5 (septembre 2024).
 * Chaque collection est une liste d'entités à identifiant stable ; les liens
 * entre ateliers sont des références d'identifiants (jamais de positions).
 * Les valeurs par défaut (.default) rendent l'import tolérant aux fichiers partiels.
 */

const id = z.string();
const ids = z.array(z.string()).default([]);
const text = z.string().default('');
/** Niveau sur une échelle 1..n, ou null si non coté. */
const level = z.number().int().min(0).max(10).nullable().default(null);

/* ---------- Échelles (paramétrables, pré-remplies avec le guide) ---------- */

export const ScaleLevelSchema = z.object({
  value: z.number().int(),
  label: z.string(),
  description: text,
});
export type ScaleLevel = z.infer<typeof ScaleLevelSchema>;

export const RiskLevelSchema = z.enum(['low', 'medium', 'high']);
export type RiskLevel = z.infer<typeof RiskLevelSchema>;

export const ScalesSchema = z.object({
  gravity: z.array(ScaleLevelSchema),
  likelihood: z.array(ScaleLevelSchema),
  /** Vraisemblance élémentaire des actions d'un scénario opérationnel. */
  elementaryLikelihood: z.array(ScaleLevelSchema),
  motivation: z.array(ScaleLevelSchema),
  resources: z.array(ScaleLevelSchema),
  activity: z.array(ScaleLevelSchema),
  relevance: z.array(ScaleLevelSchema),
  securityNeed: z.array(ScaleLevelSchema),
  dependency: z.array(ScaleLevelSchema),
  penetration: z.array(ScaleLevelSchema),
  maturity: z.array(ScaleLevelSchema),
  trust: z.array(ScaleLevelSchema),
  /** Seuils de dangerosité (zone de veille / contrôle / danger). */
  threatThresholds: z.object({ watch: z.number(), control: z.number(), danger: z.number() }),
  /** Matrice niveau de risque [gravité-1][vraisemblance-1]. */
  riskMatrix: z.array(z.array(RiskLevelSchema)),
  acceptance: z.object({
    low: z.object({ label: z.string(), acceptability: z.string(), actions: z.string() }),
    medium: z.object({ label: z.string(), acceptability: z.string(), actions: z.string() }),
    high: z.object({ label: z.string(), acceptability: z.string(), actions: z.string() }),
  }),
});
export type Scales = z.infer<typeof ScalesSchema>;

/* ---------- Atelier 1 : cadrage et socle ---------- */

export const RaciSchema = z.enum(['R', 'A', 'C', 'I']);
export type Raci = z.infer<typeof RaciSchema>;

export const FramingSchema = z.object({
  studyObject: text,
  objectives: text,
  scopeIn: text,
  scopeOut: text,
  hypotheses: text,
  constraints: text,
  /** Participant qui accepte les risques résiduels (p. 19). */
  riskOwnerId: text,
  strategicCycleMonths: z.number().int().min(1).default(36),
  operationalCycleMonths: z.number().int().min(1).default(12),
  /** RACI : atelier → participant → rôles. */
  raci: z.record(z.string(), z.record(z.string(), z.array(RaciSchema))).default({}),
  planning: text,
});

export const MissionSchema = z.object({ id, name: text, description: text });

export const SecurityCriterionSchema = z.enum(['D', 'I', 'C', 'T']);
export type SecurityCriterion = z.infer<typeof SecurityCriterionSchema>;

export const BusinessValueSchema = z.object({
  id,
  name: text,
  nature: z.enum(['process', 'information']).default('process'),
  description: text,
  missionIds: ids,
  owner: text,
  needs: z.partialRecord(SecurityCriterionSchema, z.number().int().nullable()).default({}),
  notes: text,
});

export const SupportingAssetSchema = z.object({
  id,
  name: text,
  kind: z.enum(['digital', 'physical', 'organizational']).default('digital'),
  description: text,
  owner: text,
  ownerExternal: z.boolean().default(false),
  businessValueIds: ids,
  notes: text,
});

export const ImpactCategorySchema = z.enum([
  'missions',
  'humans',
  'governance',
  'financial',
  'legal',
  'image',
  'environment',
  'other',
]);
export type ImpactCategory = z.infer<typeof ImpactCategorySchema>;

export const FearedEventSchema = z.object({
  id,
  businessValueId: text,
  label: text,
  criteria: z.array(SecurityCriterionSchema).default([]),
  impacts: z.array(ImpactCategorySchema).default([]),
  impactDetail: text,
  /** Seuil de dégradation pour les atteintes à la disponibilité (p. 25). */
  threshold: text,
  gravity: level,
  justification: text,
});

export const FrameworkSchema = z.object({
  id,
  type: z
    .enum(['hygiene', 'internal', 'third_party', 'standard', 'regulation', 'other'])
    .default('hygiene'),
  name: text,
  status: z.enum(['unknown', 'applied', 'restricted', 'not_applied', 'not_applicable']).default('unknown'),
  /** Taux d'application estimé (0-100), pour le radar de couverture. */
  coverage: z.number().min(0).max(100).nullable().default(null),
  notes: text,
});

export const GapSchema = z.object({
  id,
  frameworkId: text,
  requirement: text,
  description: text,
  justification: text,
  /** Risque non intentionnel exprimé en mode express (p. 31). */
  unintentionalRisk: z.boolean().default(false),
  gravity: level,
  likelihood: level,
});

export const BaselineSchema = z.object({
  frameworks: z.array(FrameworkSchema).default([]),
  gaps: z.array(GapSchema).default([]),
  decision: z.enum(['', 'continue', 'reinforce_first']).default(''),
  decisionJustification: text,
});

/* ---------- Atelier 2 : sources de risque ---------- */

export const SrovSchema = z.object({
  id,
  source: text,
  sourceCategory: text,
  objective: text,
  motivation: level,
  resources: level,
  activity: level,
  /** Pertinence retenue ; null = valeur calculée. */
  relevanceOverride: level,
  status: z.enum(['candidate', 'priority', 'secondary', 'rejected']).default('candidate'),
  justification: text,
  /** Croisement OV/ER (p. 40). */
  fearedEventIds: ids,
});

/* ---------- Atelier 3 : scénarios stratégiques ---------- */

export const StakeholderSchema = z.object({
  id,
  name: text,
  category: text,
  internal: z.boolean().default(false),
  dependency: level,
  penetration: level,
  maturity: level,
  trust: level,
  justification: text,
  /** Partie prenante critique : décision (p. 47). null = non décidé. */
  critical: z.boolean().nullable().default(null),
  criticalJustification: text,
});

export const AttackPathSchema = z.object({
  id,
  label: text,
  description: text,
  stakeholderIds: ids,
  /** Événements intermédiaires sur l'écosystème (p. 48). */
  intermediateEvents: z.array(z.string()).default([]),
  fearedEventIds: ids,
  retained: z.boolean().default(true),
});
export type AttackPath = z.infer<typeof AttackPathSchema>;

export const StrategicScenarioSchema = z.object({
  id,
  srovId: text,
  title: text,
  description: text,
  paths: z.array(AttackPathSchema).default([]),
});

export const EcosystemMeasureSchema = z.object({
  id,
  stakeholderId: text,
  pathIds: ids,
  description: text,
  /** Seules les mesures effectivement mises en œuvre réduisent la dangerosité (note 26). */
  implemented: z.boolean().default(false),
  residual: z
    .object({ dependency: level, penetration: level, maturity: level, trust: level })
    .default({ dependency: null, penetration: null, maturity: null, trust: null }),
  measureId: text,
});

/* ---------- Atelier 4 : scénarios opérationnels ---------- */

export const PhaseSchema = z.object({ id, label: z.string() });

export const ElementaryActionSchema = z.object({
  id,
  label: text,
  phaseId: text,
  description: text,
  supportingAssetIds: ids,
  likelihood: level,
  /** Combinaison des actions entrantes : OU (l'une suffit) / ET (toutes requises), p. 63. */
  join: z.enum(['or', 'and']).default('or'),
  /** Références techniques (ex. MITRE ATT&CK T1566). */
  techniques: z.array(z.string()).default([]),
  /** Écarts du socle exploités. */
  gapIds: ids,
});
export type ElementaryAction = z.infer<typeof ElementaryActionSchema>;

export const ActionLinkSchema = z.object({ id, from: z.string(), to: z.string() });
export type ActionLink = z.infer<typeof ActionLinkSchema>;

export const OperationalScenarioSchema = z.object({
  id,
  attackPathId: text,
  description: text,
  /** elementary : cotation par action ; express : cotation globale directe (p. 65). */
  method: z.enum(['elementary', 'express']).default('elementary'),
  expressLikelihood: level,
  likelihoodOverride: level,
  justification: text,
  phases: z.array(PhaseSchema).default([]),
  actions: z.array(ElementaryActionSchema).default([]),
  links: z.array(ActionLinkSchema).default([]),
});
export type OperationalScenario = z.infer<typeof OperationalScenarioSchema>;

/* ---------- Atelier 5 : traitement du risque ---------- */

export const RiskSchema = z.object({
  /** Un risque = un chemin d'attaque et son scénario opérationnel (p. 10). */
  id,
  attackPathId: text,
  code: text,
  label: text,
  treatment: z.enum(['', 'reduce', 'accept', 'avoid', 'share']).default(''),
  decision: text,
  residualGravity: level,
  residualLikelihood: level,
  residualDescription: text,
  residualVulnerabilities: text,
  aggravatingFactors: text,
  residualManagement: text,
});
export type Risk = z.infer<typeof RiskSchema>;

export const MeasureSchema = z.object({
  id,
  label: text,
  category: z.enum(['governance', 'protection', 'defense', 'resilience']).default('protection'),
  origin: z.enum(['baseline', 'ecosystem', 'operational', 'treatment']).default('treatment'),
  riskIds: ids,
  gapIds: ids,
  owner: text,
  obstacles: text,
  cost: z.number().int().min(0).max(3).default(0),
  effort: text,
  dueDate: text,
  status: z.enum(['todo', 'in_progress', 'done', 'abandoned']).default('todo'),
  priority: z.enum(['', 'P1', 'P2', 'P3']).default(''),
  notes: text,
});
export type Measure = z.infer<typeof MeasureSchema>;

export const IndicatorSchema = z.object({ id, label: text, target: text, frequency: text, owner: text });
export const TriggerSchema = z.object({ id, label: text, owner: text });

export const MonitoringSchema = z.object({
  indicators: z.array(IndicatorSchema).default([]),
  committee: text,
  committeeFrequencyMonths: z.number().int().min(1).default(6),
  triggers: z.array(TriggerSchema).default([]),
  continuousImprovement: text,
});

/* ---------- Agrégat ---------- */

export const EbiosDataSchema = z.object({
  scales: ScalesSchema,
  framing: FramingSchema.default(FramingSchema.parse({})),
  missions: z.array(MissionSchema).default([]),
  businessValues: z.array(BusinessValueSchema).default([]),
  supportingAssets: z.array(SupportingAssetSchema).default([]),
  fearedEvents: z.array(FearedEventSchema).default([]),
  baseline: BaselineSchema.default(BaselineSchema.parse({})),
  srovs: z.array(SrovSchema).default([]),
  stakeholders: z.array(StakeholderSchema).default([]),
  strategicScenarios: z.array(StrategicScenarioSchema).default([]),
  ecosystemMeasures: z.array(EcosystemMeasureSchema).default([]),
  operationalScenarios: z.array(OperationalScenarioSchema).default([]),
  risks: z.array(RiskSchema).default([]),
  measures: z.array(MeasureSchema).default([]),
  monitoring: MonitoringSchema.default(MonitoringSchema.parse({})),
});

export type EbiosData = z.infer<typeof EbiosDataSchema>;
export type Mission = z.infer<typeof MissionSchema>;
export type BusinessValue = z.infer<typeof BusinessValueSchema>;
export type SupportingAsset = z.infer<typeof SupportingAssetSchema>;
export type FearedEvent = z.infer<typeof FearedEventSchema>;
export type Framework = z.infer<typeof FrameworkSchema>;
export type Gap = z.infer<typeof GapSchema>;
export type Srov = z.infer<typeof SrovSchema>;
export type Stakeholder = z.infer<typeof StakeholderSchema>;
export type StrategicScenario = z.infer<typeof StrategicScenarioSchema>;
export type EcosystemMeasure = z.infer<typeof EcosystemMeasureSchema>;
export type Indicator = z.infer<typeof IndicatorSchema>;
export type Trigger = z.infer<typeof TriggerSchema>;

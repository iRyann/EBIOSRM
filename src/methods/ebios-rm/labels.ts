import type { ImpactCategory, Measure, RiskLevel, SecurityCriterion } from './schema';

export const CRITERIA: Record<SecurityCriterion, string> = {
  D: 'Disponibilité',
  I: 'Intégrité',
  C: 'Confidentialité',
  T: 'Traçabilité',
};

export const IMPACTS: Record<ImpactCategory, string> = {
  missions: 'Missions et services de l’organisme',
  humans: 'Sécurité ou santé des personnes',
  governance: 'Gouvernance de l’organisme',
  financial: 'Financiers',
  legal: 'Juridiques',
  image: 'Image et confiance',
  environment: 'Environnement',
  other: 'Autre',
};

export const NATURE = { process: 'Processus', information: 'Information' } as const;
export const ASSET_KIND = { digital: 'Numérique', physical: 'Physique', organizational: 'Organisationnel' } as const;

export const FRAMEWORK_TYPE = {
  hygiene: 'Hygiène et bonnes pratiques',
  internal: 'Règles internes (PSSI…)',
  third_party: 'Exigences de tiers',
  standard: 'Norme',
  regulation: 'Réglementation',
  other: 'Autre',
} as const;

export const FRAMEWORK_STATUS = {
  unknown: 'Non évalué',
  applied: 'Appliqué sans restriction',
  restricted: 'Appliqué avec restrictions',
  not_applied: 'Non appliqué',
  not_applicable: 'Non applicable',
} as const;

export const SROV_STATUS = {
  candidate: 'À évaluer',
  priority: 'Retenu (prioritaire)',
  secondary: 'Secondaire (à surveiller)',
  rejected: 'Non retenu',
} as const;

export const MEASURE_CATEGORY: Record<Measure['category'], string> = {
  governance: 'Gouvernance',
  protection: 'Protection',
  defense: 'Défense',
  resilience: 'Résilience',
};

export const MEASURE_ORIGIN: Record<Measure['origin'], string> = {
  baseline: 'Socle (atelier 1)',
  ecosystem: 'Écosystème (atelier 3)',
  operational: 'Scénarios opérationnels (atelier 4)',
  treatment: 'Traitement (atelier 5)',
};

export const MEASURE_STATUS: Record<Measure['status'], string> = {
  todo: 'À lancer',
  in_progress: 'En cours',
  done: 'Terminé',
  abandoned: 'Abandonné',
};

export const TREATMENT = {
  '': '—',
  reduce: 'Réduire',
  accept: 'Accepter',
  avoid: 'Refuser / éviter',
  share: 'Transférer / partager',
} as const;

export const RISK_COLORS: Record<RiskLevel, string> = {
  low: '#9fd8a4',
  medium: '#ffd27a',
  high: '#f08a8a',
};

export const RACI_LABEL = {
  R: 'Réalisateur',
  A: 'Approbateur',
  C: 'Consulté',
  I: 'Informé',
} as const;

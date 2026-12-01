import type { BaselineMeasure, Criterion, Pair, RiskOrigin, Risk, SupportingAsset, TreatmentAction } from './schema';

/** Code couleur des notes adhésives Obérisk. */
export const NOTE = {
  objective: '#f9c6dd',
  mission: '#b9e3f6',
  asset: '#b8a6dc',
  assetComposite: '#d9cff0',
  owner: '#fff2a1',
  impact: '#f6a453',
  supportingAsset: '#bfe3ee',
  stakeholder: '#bcc0c8',
  standard: '#fff59d',
  origin: '#a6e3a1',
  objectiveTarget: '#f7b9c9',
  hypothesis: '#dcf7a6',
  action: '#e53935',
  measure: '#fff59d',
  change: '#bfe3ee',
} as const;

export const CRITERIA: Record<Criterion, string> = {
  C: 'Confidentialité',
  I: 'Intégrité',
  D: 'Disponibilité',
  P: 'Vie privée',
  T: 'Traçabilité',
};

export const SA_CATEGORY: Record<SupportingAsset['category'], string> = {
  human: 'Organisation (structure, ressources humaines)',
  it: 'Informatique (matériels, logiciels, réseaux)',
  infrastructure: 'Infrastructure (locaux, biens physiques)',
};

export const SA_STATUS: Record<SupportingAsset['status'], string> = {
  asset: 'Bien support',
  stakeholder: 'Partie prenante de l’écosystème',
  undetermined: 'Bien support ou partie prenante ? (décision en attente)',
};

export const MEASURE_TYPE: Record<BaselineMeasure['type'], string> = {
  technical: 'Mesures techniques',
  organizational: 'Mesures organisationnelles',
  procedural: 'Mesures procédurales',
};

export const COMPLIANCE: Record<BaselineMeasure['compliance'], string> = {
  full: 'Complètement implémentée',
  partial: 'Partiellement implémentée ou option',
  none: 'Non implémentée',
};

export const ORIGIN_COLUMN: Record<RiskOrigin['column'], string> = {
  external: 'Humaine, intentionnelle et malveillante (externe)',
  internal: 'Humaine, intentionnelle et malveillante (interne)',
  accidental: 'Accidentelle ou négligente (naturelle ou humaine)',
  excluded: 'Sources de risque exclues',
};

export const PAIR_STATUS: Record<Pair['status'], string> = {
  retained: 'Retenu (à prendre en compte maintenant)',
  later: 'Retenu pour une itération ultérieure',
  excluded: 'Exclu',
};

export const TREATMENT: Record<Risk['treatment'], string> = {
  '': '—',
  accept: 'Risque accepté',
  modify: 'Risque modifié',
  avoid: 'Risque refusé',
  share: 'Risque partagé',
};

export const ACTION_KIND: Record<TreatmentAction['kind'], string> = {
  measure: 'Nouvelle mesure de sécurité',
  change: 'Changement d’activité ou de conditions',
  share: 'Modalité de partage du risque',
};

export const QUADRANT = { tl: 'En haut à gauche', tr: 'En haut à droite', bl: 'En bas à gauche', br: 'En bas à droite' } as const;

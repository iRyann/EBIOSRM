import type { Scales } from './schema';

/** Échelles proposées par la matrice Obérisk (registre des risques initiaux). */
export function defaultScales(): Scales {
  return {
    severity: [
      { value: 1, label: 'Mineur', description: '' },
      { value: 2, label: 'Significatif', description: '' },
      { value: 3, label: 'Important', description: '' },
      { value: 4, label: 'Critique', description: '' },
    ],
    likelihood: [
      { value: 1, label: 'Peu vraisemblable', description: 'La source de risque a peu de chance d’atteindre son objectif visé selon l’un des modes opératoires envisagés.' },
      { value: 2, label: 'Vraisemblable', description: 'La source de risque est susceptible d’atteindre son objectif visé selon l’un des modes opératoires envisagés.' },
      { value: 3, label: 'Très vraisemblable', description: 'La source de risque va probablement atteindre son objectif visé selon l’un des modes opératoires envisagés.' },
      { value: 4, label: 'Certain ou déjà produit', description: 'La source de risque va certainement atteindre son objectif visé selon l’un des modes opératoires envisagés.' },
    ],
    riskMatrix: [
      ['low', 'low', 'medium', 'medium'],
      ['low', 'medium', 'medium', 'high'],
      ['medium', 'medium', 'high', 'high'],
      ['medium', 'high', 'high', 'high'],
    ],
    acceptance: {
      low: { label: 'Faible', acceptability: 'Acceptable en l’état' },
      medium: { label: 'Moyen', acceptability: 'Tolérable sous contrôle' },
      high: { label: 'Élevé', acceptability: 'Inacceptable' },
    },
    threatThresholds: { watch: 0.2, control: 0.9, danger: 2.5 },
  };
}

export const KILL_CHAINS = {
  anssi4: ['Connaître', 'Rentrer', 'Trouver', 'Exploiter'],
  thales5: ['Reconnaissance externe', 'Intrusion', 'Reconnaissance interne', 'Mouvement latéral', 'Exploitation'],
} as const;

/** Référentiels proposés en cases à cocher par la matrice (modifiable). */
export const STANDARDS = [
  'ANSSI hygiène de base',
  'ANSSI PSSIE',
  'IGI 1300',
  'IM 900',
  'ISA/IEC 62443-3-3',
  'ISO 27002',
  'NIST SP800-53',
  'Référentiel général de sécurité (RGS)',
  'Recommandations de sécurité pour un système d’IA générative (ANSSI)',
];

export const STATE_MODES = [
  'Développement / qualification',
  'Production',
  'Déploiement / installation sur site',
  'Formation',
  'Soutien industriel (y c. évolutif)',
  'Emploi opérationnel (y c. maintenance)',
];

/** Catalogues d'aide à la saisie (atelier 2). */
export const GENERIC_ORIGINS = [
  'État étranger',
  'Organisation criminelle',
  'Hacktiviste',
  'Hacker',
  'Vengeur',
  'Organisation terroriste',
  'Acteur extérieur (ONG, presse, agence de communication…)',
  'Concurrent',
  'Officine spécialisée',
  'Malveillant pathologique',
  '(Ex-)employé « en colère »',
  'Virus générique',
  'Erreur d’utilisation / négligence',
];

export const MINISTRY_ORIGINS = [
  'Acteur étatique — État étranger (ACT.1.1)',
  'Acteur étatique — Coalition (ACT.1.2)',
  'Acteur étatique — Milice (ACT.1.3)',
  'Acteur étatique — Proxy (ACT.1.4)',
  'Groupe terroriste (ACT.2.1)',
  'Groupe extrémiste (ACT.2.2)',
  'Groupe activiste (ACT.2.3)',
  'Criminel (ACT.3.1)',
  'Délinquant (ACT.3.2)',
  'Groupe anomique (ACT.3.3)',
  'Déséquilibré (ACT.3.4)',
  'Entreprise concurrente (ACT.4.1)',
  'Organisation criminelle (ACT.4.2)',
  'Société militaire privée (ACT.4.3)',
  'Lobby (ACT.4.4)',
];

export const GENERIC_OBJECTIVES = [
  'Pré-positionnement stratégique',
  'Influence, déstabilisation',
  'Discréditer',
  'Entrave au fonctionnement',
  'Espionnage, vol de données',
  'Gain financier (lucratif)',
  'Chantage, extorsion',
  'Perturber les affaires',
  'Vengeance',
  'Prestige',
  'Jeu, défi',
];

export const AI_OBJECTIVES = [
  'Extraction de modèle',
  'Inversion de modèle',
  'Extraction de prompt',
  'Injection de prompt',
  'Empoisonnement',
  'Évasion ciblée',
  'Évasion non ciblée',
  'Ajout d’une porte dérobée',
  'Déni de service',
];

import type { Scales } from './schema';

/**
 * Échelles par défaut, reprises du guide EBIOS RM v1.5 (2024) quand il les
 * fournit (gravité p. 26, vraisemblance p. 66, acceptabilité p. 74, seuils
 * de l'exemple p. 47). Toutes sont modifiables dans l'étude et reprises
 * telles quelles dans le rapport.
 */
export function defaultScales(): Scales {
  return {
    gravity: [
      { value: 1, label: 'Mineure', description: 'Aucun impact opérationnel ni sur les performances de l’activité ni sur la sécurité des personnes et des biens. L’organisation surmontera la situation sans trop de difficultés (consommation des marges).' },
      { value: 2, label: 'Significative', description: 'Dégradation des performances de l’activité sans impact sur la sécurité des personnes et des biens. L’organisation surmontera la situation malgré quelques difficultés (fonctionnement en mode dégradé).' },
      { value: 3, label: 'Grave', description: 'Forte dégradation des performances de l’activité, avec d’éventuels impacts significatifs sur la sécurité des personnes et des biens. L’organisation surmontera la situation avec de sérieuses difficultés (fonctionnement en mode très dégradé).' },
      { value: 4, label: 'Critique', description: 'Incapacité pour l’organisation d’assurer tout ou partie de son activité, avec d’éventuels impacts graves sur la sécurité des personnes et des biens. L’organisation ne surmontera vraisemblablement pas la situation (sa survie est menacée).' },
    ],
    likelihood: [
      { value: 1, label: 'Peu vraisemblable', description: 'La source de risque a peu de chance d’atteindre son objectif visé selon l’un des modes opératoires envisagés. La vraisemblance du scénario est faible.' },
      { value: 2, label: 'Vraisemblable', description: 'La source de risque est susceptible d’atteindre son objectif visé selon l’un des modes opératoires envisagés. La vraisemblance du scénario est significative.' },
      { value: 3, label: 'Très vraisemblable', description: 'La source de risque va probablement atteindre son objectif visé selon l’un des modes opératoires envisagés. La vraisemblance du scénario est élevée.' },
      { value: 4, label: 'Quasi certain', description: 'La source de risque va certainement atteindre son objectif visé selon l’un des modes opératoires envisagés. La vraisemblance du scénario est très élevée.' },
    ],
    elementaryLikelihood: [
      { value: 1, label: 'Faible', description: 'L’action a peu de chances de réussir compte tenu des ressources de la source de risque et des mesures en place.' },
      { value: 2, label: 'Significative', description: 'L’action peut réussir.' },
      { value: 3, label: 'Élevée', description: 'L’action réussira probablement.' },
      { value: 4, label: 'Quasi certaine', description: 'L’action réussira certainement (aucune mesure efficace, vulnérabilité connue et exposée).' },
    ],
    motivation: [
      { value: 1, label: 'Faible', description: 'Peu motivée à atteindre son objectif.' },
      { value: 2, label: 'Modérée', description: 'Motivation ponctuelle ou opportuniste.' },
      { value: 3, label: 'Significative', description: 'Motivation réelle et durable.' },
      { value: 4, label: 'Importante', description: 'Très motivée, l’objectif est prioritaire pour elle.' },
    ],
    resources: [
      { value: 1, label: 'Faibles', description: 'Ressources limitées (financières, compétences, infrastructures d’attaque).' },
      { value: 2, label: 'Modérées', description: 'Ressources réelles mais limitées.' },
      { value: 3, label: 'Significatives', description: 'Ressources importantes, outillage avancé.' },
      { value: 4, label: 'Importantes', description: 'Ressources illimitées ou quasi illimitées.' },
    ],
    activity: [
      { value: 1, label: 'Faible', description: 'Pas d’activité observée dans l’industrie ou une industrie similaire.' },
      { value: 2, label: 'Modérée', description: 'Activité observée dans une industrie similaire.' },
      { value: 3, label: 'Significative', description: 'Activité observée dans l’industrie concernée ou l’écosystème.' },
      { value: 4, label: 'Importante', description: 'Activité observée sur le périmètre de l’objet de l’étude.' },
    ],
    relevance: [
      { value: 1, label: 'Faible', description: '' },
      { value: 2, label: 'Moyenne', description: '' },
      { value: 3, label: 'Élevée', description: '' },
    ],
    securityNeed: [
      { value: 1, label: 'Négligeable', description: '' },
      { value: 2, label: 'Notable', description: '' },
      { value: 3, label: 'Très important', description: '' },
    ],
    dependency: [
      { value: 1, label: 'Non nécessaire', description: 'Relation non nécessaire aux fonctions stratégiques.' },
      { value: 2, label: 'Utile', description: 'Relation utile aux fonctions stratégiques.' },
      { value: 3, label: 'Indispensable', description: 'Relation indispensable mais non exclusive.' },
      { value: 4, label: 'Indispensable et unique', description: 'Relation indispensable et unique (pas de substitution possible à court terme).' },
    ],
    penetration: [
      { value: 1, label: 'Utilisateur', description: 'Pas d’accès ou accès utilisateur aux terminaux (poste de travail, téléphone mobile…).' },
      { value: 2, label: 'Admin. terminaux', description: 'Accès administrateur aux terminaux ou accès physique aux sites de l’organisation.' },
      { value: 3, label: 'Admin. serveurs métier', description: 'Accès administrateur aux serveurs « métier » (fichiers, bases de données, web, applications…).' },
      { value: 4, label: 'Admin. infrastructure', description: 'Accès administrateur à l’infrastructure (annuaires, DNS, DHCP, commutateurs, pare-feu, hyperviseurs, baies…) ou accès physique aux salles serveurs.' },
    ],
    maturity: [
      { value: 1, label: 'Incertaine', description: 'Des règles d’hygiène informatique sont appliquées ponctuellement et non formalisées.' },
      { value: 2, label: 'Réactive', description: 'Les règles d’hygiène et la réglementation sont prises en compte, sans intégration dans une politique globale.' },
      { value: 3, label: 'Politique globale', description: 'Une politique globale est appliquée en matière de sécurité numérique.' },
      { value: 4, label: 'Proactive', description: 'La partie prenante met en œuvre une politique de management du risque.' },
    ],
    trust: [
      { value: 1, label: 'Inévaluable', description: 'Les intentions ne peuvent être évaluées.' },
      { value: 2, label: 'Neutres', description: 'Les intentions sont considérées comme neutres.' },
      { value: 3, label: 'Positives', description: 'Les intentions sont connues et probablement positives.' },
      { value: 4, label: 'Compatibles', description: 'Les intentions sont parfaitement connues et pleinement compatibles avec celles de l’organisation étudiée.' },
    ],
    threatThresholds: { watch: 0.2, control: 0.9, danger: 2.5 },
    // [gravité 1..4][vraisemblance 1..4]
    riskMatrix: [
      ['low', 'low', 'medium', 'medium'],
      ['low', 'medium', 'medium', 'high'],
      ['medium', 'medium', 'high', 'high'],
      ['medium', 'high', 'high', 'high'],
    ],
    acceptance: {
      low: { label: 'Faible', acceptability: 'Acceptable en l’état', actions: 'Aucune action n’est à entreprendre.' },
      medium: { label: 'Moyen', acceptability: 'Tolérable sous contrôle', actions: 'Un suivi en termes de gestion du risque est à mener et des actions sont à mettre en place dans le cadre d’une amélioration continue sur le moyen et long terme.' },
      high: { label: 'Élevé', acceptability: 'Inacceptable', actions: 'Des mesures de réduction du risque doivent impérativement être prises à court terme. Dans le cas contraire, tout ou partie de l’activité sera refusé.' },
    },
  };
}

/** Phases du modèle d'attaque utilisé dans l'exemple du guide (p. 63). */
export const CTRE_PHASES = [
  { id: 'know', label: 'Connaître' },
  { id: 'enter', label: 'Rentrer' },
  { id: 'find', label: 'Trouver' },
  { id: 'exploit', label: 'Exploiter' },
];

/** Exemples de sources de risque et d'objectifs visés (aide à la saisie). */
export const SOURCE_CATEGORIES = [
  'État', 'Crime organisé / cybercriminel', 'Terroriste', 'Activiste idéologique', 'Officine spécialisée',
  'Amateur', 'Vengeur', 'Malveillant pathologique', 'Concurrent', 'Ex-salarié', 'Salarié malveillant', 'Prestataire',
];

export const OBJECTIVE_EXAMPLES = [
  'Espionnage / vol d’informations', 'Prépositionnement stratégique', 'Influence / désinformation', 'Entrave au fonctionnement / sabotage',
  'Lucratif (rançon, fraude, revente)', 'Défi, amusement', 'Vengeance', 'Divulgation d’informations',
];

export const STAKEHOLDER_CATEGORIES = ['Clients', 'Partenaires', 'Prestataires', 'Fournisseurs', 'Filiales', 'Autorités / régulateurs', 'Interne'];

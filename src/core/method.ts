import type { ComponentChildren, ComponentType } from 'preact';
import type { Study } from './study';

/**
 * Contrat d'un module de méthode (EBIOS RM, et plus tard d'autres méthodes).
 * Le noyau ne connaît que cette interface : navigation, progression,
 * rapport, import/export et commentaires sont génériques.
 */

export type Severity = 'error' | 'warning' | 'info';

export interface Issue {
  ruleId: string;
  stepId: string;
  severity: Severity;
  message: string;
  /** Élément concerné, pour y naviguer. */
  targetId?: string;
}

export interface StepViewProps<D> {
  study: Study<D>;
  data: D;
  /** Modifie les données de la méthode (recette immer, annulable). */
  update: (recipe: (draft: D) => void, key?: string) => void;
  /** Modifie l'étude entière (participants, sessions…). */
  updateStudy: (recipe: (draft: Study<D>) => void, key?: string) => void;
}

export interface StepHelp {
  /** Questions à se poser, conseils, volumétrie : texte simple, une entrée par ligne. */
  tips: string[];
  /** Référence au guide (ex. « Guide v1.5, p. 20-23 »). */
  reference?: string;
}

export interface StepDef<D> {
  id: string;
  code: string;
  title: string;
  summary: string;
  help?: StepHelp;
  View: ComponentType<StepViewProps<D>>;
  /** Vrai si l'étape contient déjà une saisie. */
  isStarted: (data: D) => boolean;
}

export interface WorkshopDef<D> {
  id: string;
  code: string;
  title: string;
  color: string;
  objective: string;
  participants: string[];
  inputs: string[];
  outputs: string[];
  duration?: string;
  steps: StepDef<D>[];
}

export interface StudyProfile {
  id: string;
  label: string;
  description: string;
  /** Ateliers conduits pour ce profil (identifiants). */
  workshopIds: string[];
}

export interface ReportContext<D> {
  study: Study<D>;
  data: D;
  method: MethodPlugin<D>;
  participantName: (id: string) => string;
}

export interface ReportSection<D> {
  id: string;
  title: string;
  /** Section ignorée si le profil n'inclut pas l'atelier. */
  workshopId?: string;
  render: (ctx: ReportContext<D>) => ComponentChildren;
}

export interface CsvTable {
  id: string;
  label: string;
  header: string[];
  rows: (string | number)[][];
}

export interface MethodPlugin<D = unknown> {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  /** Référentiel méthodologique suivi (ex. guide ANSSI v1.5, 2024). */
  reference: string;
  /** Version du format des données de la méthode. */
  dataVersion: number;
  createData: () => D;
  /** Migre puis valide des données issues d'un fichier. Lève une erreur lisible en cas d'échec. */
  parseData: (raw: unknown, fromVersion: number) => D;
  /** Invariants réappliqués après chaque modification (références orphelines, éléments dérivés). */
  normalize?: (draft: D) => void;
  profiles: StudyProfile[];
  workshops: WorkshopDef<D>[];
  check: (study: Study<D>) => Issue[];
  report: ReportSection<D>[];
  csvTables?: (study: Study<D>) => CsvTable[];
  /** Libellé lisible d'une entité, pour les commentaires et la navigation. */
  describeTarget?: (data: D, targetId: string) => { label: string; stepId: string } | null;
  /** Masque les noms des présents dans l'annexe des séances du rapport (ex. Obérisk, par défaut). */
  hideAttendeesInReport?: (study: Study<D>) => boolean;
  /** Pages de paramétrage propres à la méthode (ex. échelles de cotation). */
  settings?: { id: string; title: string; View: ComponentType<StepViewProps<D>> }[];
  /** Étude d'exemple pour l'apprentissage. */
  example?: () => Study<D>;
}

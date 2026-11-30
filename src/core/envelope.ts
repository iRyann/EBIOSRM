import { z } from 'zod';
import { getMethod } from './registry';
import { StudySchema, type Study } from './study';
import { newId, nowIso } from './ids';

/**
 * Format de fichier d'échange. Toute évolution incompatible incrémente
 * FORMAT_VERSION et ajoute une migration dans `migrateEnvelope`.
 */
export const FORMAT = 'risk-studio/study';
export const FORMAT_VERSION = 1;

const EnvelopeSchema = z.object({
  format: z.literal(FORMAT),
  formatVersion: z.number().int(),
  exportedAt: z.string().optional(),
  app: z.object({ name: z.string(), version: z.string() }).optional(),
  study: z.unknown(),
});

export class ImportError extends Error {}

export function toEnvelope(study: Study): string {
  return JSON.stringify(
    {
      format: FORMAT,
      formatVersion: FORMAT_VERSION,
      exportedAt: nowIso(),
      app: { name: 'risk-studio', version: __APP_VERSION__ },
      study,
    },
    null,
    2,
  );
}

function migrateEnvelope(env: z.infer<typeof EnvelopeSchema>): unknown {
  if (env.formatVersion > FORMAT_VERSION) {
    throw new ImportError(
      `Ce fichier a été produit par une version plus récente de l'outil (format ${env.formatVersion}). Mettez l'outil à jour.`,
    );
  }
  // Aucune migration d'enveloppe à ce jour (format 1).
  return env.study;
}

/** Valide et migre une étude brute (fichier importé ou stockage local). */
export function parseStudy(raw: unknown): Study {
  const base = StudySchema.safeParse(raw);
  if (!base.success) {
    throw new ImportError('Structure d’étude invalide : ' + base.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join(' ; '));
  }
  const method = getMethod(base.data.methodId);
  if (!method) throw new ImportError(`Méthode inconnue dans ce fichier : « ${base.data.methodId} ».`);
  if (base.data.methodDataVersion > method.dataVersion) {
    throw new ImportError('Les données de la méthode proviennent d’une version plus récente de l’outil.');
  }
  const data = method.parseData(base.data.data, base.data.methodDataVersion);
  return { ...base.data, methodDataVersion: method.dataVersion, data };
}

export interface ImportOptions {
  /** Attribue un nouvel identifiant (import d'une copie). */
  asCopy?: boolean;
}

export function fromEnvelope(text: string, opts: ImportOptions = {}): Study {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new ImportError('Le fichier n’est pas un JSON valide.');
  }
  const env = EnvelopeSchema.safeParse(json);
  if (!env.success) {
    throw new ImportError('Ce fichier n’est pas une étude Risk Studio (en-tête « format » absent ou invalide).');
  }
  const study = parseStudy(migrateEnvelope(env.data));
  if (opts.asCopy) {
    study.id = newId('study');
    study.title = `${study.title} (copie)`;
  }
  return study;
}

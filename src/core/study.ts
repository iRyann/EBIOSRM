import { z } from 'zod';

/**
 * Modèle commun à toutes les méthodes : métadonnées, participants,
 * commentaires, comptes rendus de séance. Les données propres à la méthode
 * sont dans `data` et validées par le module de méthode.
 */

export const ParticipantSchema = z.object({
  id: z.string(),
  name: z.string().default(''),
  role: z.string().default(''),
  organization: z.string().default(''),
  email: z.string().default(''),
});
export type Participant = z.infer<typeof ParticipantSchema>;

export const CommentSchema = z.object({
  id: z.string(),
  /** Identifiant de l'élément commenté (entité de la méthode ou étape). */
  targetId: z.string(),
  stepId: z.string().default(''),
  authorId: z.string().default(''),
  text: z.string().default(''),
  createdAt: z.string(),
  resolved: z.boolean().default(false),
});
export type Comment = z.infer<typeof CommentSchema>;

export const SessionSchema = z.object({
  id: z.string(),
  workshopId: z.string().default(''),
  date: z.string().default(''),
  attendeeIds: z.array(z.string()).default([]),
  agenda: z.string().default(''),
  decisions: z.string().default(''),
  openPoints: z.string().default(''),
  notes: z.string().default(''),
});
export type Session = z.infer<typeof SessionSchema>;

export const WorkshopStateSchema = z.enum(['draft', 'review', 'validated']);
export type WorkshopState = z.infer<typeof WorkshopStateSchema>;

export const StudySchema = z.object({
  id: z.string(),
  title: z.string().default('Nouvelle étude'),
  organization: z.string().default(''),
  version: z.string().default('1.0'),
  classification: z.string().default(''),
  createdAt: z.string(),
  updatedAt: z.string(),
  methodId: z.string(),
  methodDataVersion: z.number().int().default(1),
  profileId: z.string().default(''),
  participants: z.array(ParticipantSchema).default([]),
  comments: z.array(CommentSchema).default([]),
  sessions: z.array(SessionSchema).default([]),
  workshopStates: z.record(z.string(), WorkshopStateSchema).default({}),
  data: z.unknown(),
});

export interface Study<D = unknown> extends Omit<z.infer<typeof StudySchema>, 'data'> {
  data: D;
}

export interface StudySummary {
  id: string;
  title: string;
  organization: string;
  methodId: string;
  updatedAt: string;
}

export function summarize(s: Study): StudySummary {
  return { id: s.id, title: s.title, organization: s.organization, methodId: s.methodId, updatedAt: s.updatedAt };
}

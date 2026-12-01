import { registerMethod } from '../core/registry';
import { ebiosRm } from './ebios-rm';
import { oberisk } from './oberisk';

/**
 * Point d'enregistrement des méthodes. Pour ajouter une méthode, créer un
 * module qui implémente MethodPlugin (voir core/method.ts) et l'enregistrer ici.
 */
export function registerMethods(): void {
  registerMethod(ebiosRm);
  registerMethod(oberisk);
}

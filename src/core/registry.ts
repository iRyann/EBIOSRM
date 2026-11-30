import type { MethodPlugin } from './method';

const methods = new Map<string, MethodPlugin<any>>();

export function registerMethod<D>(m: MethodPlugin<D>): void {
  if (methods.has(m.id)) throw new Error(`Méthode déjà enregistrée : ${m.id}`);
  methods.set(m.id, m as MethodPlugin<any>);
}

export function getMethod(id: string): MethodPlugin<any> | undefined {
  return methods.get(id);
}

export function listMethods(): MethodPlugin<any>[] {
  return [...methods.values()];
}

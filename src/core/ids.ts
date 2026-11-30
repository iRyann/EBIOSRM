/** Identifiant unique, stable, utilisable comme clé et dans le DOM. */
export function newId(prefix = 'id'): string {
  const c = globalThis.crypto;
  const raw =
    c && 'randomUUID' in c
      ? c.randomUUID().replace(/-/g, '')
      : Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join('') + Date.now().toString(16);
  return `${prefix}_${raw.slice(0, 16)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

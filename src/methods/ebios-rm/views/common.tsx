import type { LevelOption } from '../../../ui/fields';
import type { EbiosData, ScaleLevel, StrategicScenario } from '../schema';

export const GRAVITY_COLORS = ['#e9ecf2', '#c9e7c3', '#ffe08a', '#ffad72', '#f06a6a'];

export function levels(scale: ScaleLevel[]): LevelOption[] {
  return scale.map((l) => ({ value: l.value, label: l.label, description: l.description }));
}

export function levelLabel(scale: ScaleLevel[], v: number | null | undefined, prefix = ''): string {
  if (v == null) return '—';
  const l = scale.find((x) => x.value === v);
  return l ? `${prefix}${v} – ${l.label}` : `${prefix}${v}`;
}

export const gravityColor = (v: number) => GRAVITY_COLORS[v] ?? '#ddd';

export function bvName(d: EbiosData, id: string) {
  return d.businessValues.find((b) => b.id === id)?.name || 'Valeur métier sans nom';
}

export function feLabel(d: EbiosData, id: string) {
  const f = d.fearedEvents.find((x) => x.id === id);
  if (!f) return '—';
  return f.label || 'ER sans libellé';
}

export function srovLabel(d: EbiosData, id: string) {
  const s = d.srovs.find((x) => x.id === id);
  if (!s) return 'SR/OV non défini';
  return `${s.source || 'SR ?'} / ${s.objective || 'OV ?'}`;
}

export function scenarioTitle(d: EbiosData, s: StrategicScenario, i: number) {
  return s.title || `Scénario ${i + 1} — ${srovLabel(d, s.srovId)}`;
}

/** Mise à jour d'un élément d'une collection, par identifiant. */
export function patchById<T extends { id: string }>(arr: T[], id: string, fn: (x: T) => void) {
  const x = arr.find((y) => y.id === id);
  if (x) fn(x);
}

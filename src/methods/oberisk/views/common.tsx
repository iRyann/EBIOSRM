import type { StepViewProps } from '../../../core/method';
import type { OberiskData } from '../schema';

export type P = StepViewProps<OberiskData>;

export function patchById<T extends { id: string }>(arr: T[], id: string, fn: (x: T) => void) {
  const x = arr.find((y) => y.id === id);
  if (x) fn(x);
}

export const LIKELIHOOD_LEVELS = [
  { value: 1, label: 'V1' },
  { value: 2, label: 'V2' },
  { value: 3, label: 'V3' },
  { value: 4, label: 'V4' },
];

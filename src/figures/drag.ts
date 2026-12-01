import type { TargetedPointerEvent } from 'preact';

/**
 * Glisser-déposer dans un SVG : convertit la position du pointeur en
 * coordonnées du SVG (viewBox) et appelle `onMove` pendant le déplacement.
 * `onEnd` permet de valider en une seule entrée d'historique.
 */
export function startSvgDrag(
  e: TargetedPointerEvent<SVGElement>,
  onMove: (x: number, y: number) => void,
  onEnd?: () => void,
): void {
  const target = e.currentTarget as SVGElement;
  const svg = target.ownerSVGElement ?? (target as unknown as SVGSVGElement);
  const ctm = svg.getScreenCTM();
  if (!ctm) return;
  e.preventDefault();
  e.stopPropagation();
  const inv = ctm.inverse();
  const toSvg = (cx: number, cy: number) => {
    const p = svg.createSVGPoint();
    p.x = cx;
    p.y = cy;
    const r = p.matrixTransform(inv);
    return [r.x, r.y] as const;
  };
  const move = (ev: PointerEvent) => {
    const [x, y] = toSvg(ev.clientX, ev.clientY);
    onMove(x, y);
  };
  const up = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    onEnd?.();
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
}

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

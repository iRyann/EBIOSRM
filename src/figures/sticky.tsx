import type { TargetedPointerEvent } from 'preact';
import { wrap } from './svg';

/** Note adhésive SVG (texte replié, étiquette en coin, contour facultatif). */
export function Sticky(props: {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  text: string;
  tag?: string;
  tagColor?: string;
  ink?: string;
  outline?: string;
  dashed?: boolean;
  title?: string;
  rounded?: number;
  fontSize?: number;
  bold?: boolean;
  draggable?: boolean;
  selected?: boolean;
  onPointerDown?: (e: TargetedPointerEvent<SVGGElement>) => void;
  onClick?: () => void;
}) {
  const fs = props.fontSize ?? 10;
  const chars = Math.max(6, Math.floor((props.w - 10) / (fs * 0.55)));
  const maxLines = Math.max(1, Math.floor((props.h - (props.tag ? 12 : 6)) / (fs * 1.15)));
  const lines = wrap(props.text || '…', chars, maxLines);
  const top = props.y + props.h / 2 + (props.tag ? 4 : 0) - ((lines.length - 1) * fs * 1.15) / 2;
  return (
    <g
      class={props.draggable ? 'svg-drag' : props.onClick ? 'svg-click' : undefined}
      onPointerDown={props.onPointerDown}
      onClick={props.onClick}
    >
      <title>{props.title ?? props.text}</title>
      <rect x={props.x + 2} y={props.y + 2} width={props.w} height={props.h} rx={props.rounded ?? 2} fill="#0000001a" />
      <rect
        x={props.x}
        y={props.y}
        width={props.w}
        height={props.h}
        rx={props.rounded ?? 2}
        fill={props.color}
        stroke={props.selected ? '#1d5fd1' : (props.outline ?? '#00000022')}
        stroke-width={props.selected ? 3 : props.outline ? 2 : 1}
        stroke-dasharray={props.dashed ? '5 3' : undefined}
      />
      {props.tag && (
        <text x={props.x + props.w - 4} y={props.y + 10} text-anchor="end" font-size="9" font-weight="700" fill={props.tagColor ?? '#6d2163'}>
          {props.tag}
        </text>
      )}
      <text x={props.x + props.w / 2} y={top} font-size={fs} text-anchor="middle" dominant-baseline="middle" fill={props.ink ?? '#1d2433'} font-weight={props.bold ? '700' : undefined}>
        {lines.map((l, i) => (
          <tspan key={i} x={props.x + props.w / 2} dy={i === 0 ? 0 : fs * 1.15}>
            {l}
          </tspan>
        ))}
      </text>
    </g>
  );
}

/** Pastille numérotée blanche sur fond noir indiquant l'ordre de remplissage (convention Obérisk). */
export function StepDot(props: { x: number; y: number; n: string }) {
  return (
    <g>
      <circle cx={props.x} cy={props.y} r="11" fill="#1d2433" />
      <text x={props.x} y={props.y + 0.5} text-anchor="middle" dominant-baseline="middle" font-size="11" font-weight="700" fill="#fff">
        {props.n}
      </text>
    </g>
  );
}

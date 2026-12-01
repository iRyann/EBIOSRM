import { wrap } from '../../../figures/svg';

export interface RadialPoint {
  id: string;
  label: string;
  sector: string;
  /** 0 = bord extérieur, 1 = centre. */
  closeness: number;
  color: string;
  filled: boolean;
  bold?: boolean;
  title?: string;
}

export interface RadialRing {
  closeness: number;
  color: string;
  label: string;
}

/**
 * Cartographie radiale : secteurs par catégorie, anneaux de seuil,
 * l'objet de l'étude au centre (cartographie de dangerosité, des SR…).
 */
export function RadialMap(props: { points: RadialPoint[]; rings: RadialRing[]; center: string; legend?: { color: string; label: string }[]; ariaLabel: string }) {
  const size = 720;
  const c = size / 2;
  const R = 300;
  const sectors = [...new Set(props.points.map((p) => p.sector || 'Autres'))];
  const n = Math.max(sectors.length, 1);
  const angleOf = (s: string) => (sectors.indexOf(s || 'Autres') / n) * Math.PI * 2 - Math.PI / 2;
  const span = (Math.PI * 2) / n;
  return (
    <svg viewBox={`-90 0 ${size + 180} ${size + (props.legend ? 40 : 0)}`} width="100%" style={{ maxWidth: `${size + 180}px` }} role="img" aria-label={props.ariaLabel}>
      <circle cx={c} cy={c} r={R} fill="#f7f8fb" stroke="#d6dae3" />
      {props.rings.map((ring) => (
        <g key={ring.label}>
          <circle cx={c} cy={c} r={R * (1 - ring.closeness)} fill="none" stroke={ring.color} stroke-width="3" stroke-dasharray="7 5" />
          <text x={c + 4} y={c - R * (1 - ring.closeness) + 14} font-size="11" fill={ring.color} font-weight="600" stroke="#fff" stroke-width="3" paint-order="stroke">
            {ring.label}
          </text>
        </g>
      ))}
      {n > 1 &&
        sectors.map((s, i) => {
          const a = (i / n) * Math.PI * 2 - Math.PI / 2 - span / 2;
          return <line key={s} x1={c} y1={c} x2={c + R * Math.cos(a)} y2={c + R * Math.sin(a)} stroke="#c3c9d6" />;
        })}
      {sectors.map((s) => {
        const a = angleOf(s);
        const x = c + (R + 26) * Math.cos(a);
        const y = c + (R + 26) * Math.sin(a);
        return (
          <text key={s} x={x} y={y} text-anchor="middle" dominant-baseline="middle" font-size="13" font-weight="700" fill="#33405a">
            {s}
          </text>
        );
      })}
      <circle cx={c} cy={c} r="30" fill="#1d2433" />
      {wrap(props.center, 10, 2).map((l, i, arr) => (
        <text key={i} x={c} y={c + (i - (arr.length - 1) / 2) * 12} text-anchor="middle" dominant-baseline="middle" font-size="10" fill="#fff">
          {l}
        </text>
      ))}
      {sectors.map((s) => {
        const pts = props.points.filter((p) => (p.sector || 'Autres') === s);
        return pts.map((p, k) => {
          const a = angleOf(s) + (pts.length > 1 ? (k / (pts.length - 1) - 0.5) * span * 0.7 : 0);
          const r = Math.max(42, R * (1 - Math.min(Math.max(p.closeness, 0), 1)));
          const x = c + r * Math.cos(a);
          const y = c + r * Math.sin(a);
          return (
            <g key={p.id}>
              <title>{p.title ?? p.label}</title>
              <circle cx={x} cy={y} r={p.bold ? 9 : 7} fill={p.filled ? p.color : '#fff'} stroke={p.color} stroke-width="3" />
              <text x={x + 12} y={y} dominant-baseline="middle" font-size="11" font-weight={p.bold ? '700' : '400'} fill="#1d2433" stroke="#f7f8fb" stroke-width="3" paint-order="stroke">
                {p.label.length > 28 ? p.label.slice(0, 27) + '…' : p.label}
              </text>
            </g>
          );
        });
      })}
      {props.legend && (
        <g>
          {props.legend.map((l, i) => (
            <g key={l.label} transform={`translate(${-70 + props.legend!.slice(0, i).reduce((acc, x) => acc + x.label.length * 6.6 + 40, 0)}, ${size + 18})`}>
              <circle cx="6" cy="0" r="6" fill={l.color} />
              <text x="18" y="0" dominant-baseline="middle" font-size="12">
                {l.label}
              </text>
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

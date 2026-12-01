import type { Framework } from '../schema';
import { Empty } from '../../../figures/svg';

const STATUS_COVERAGE: Record<Framework['status'], number | null> = {
  unknown: null,
  applied: 100,
  restricted: 50,
  not_applied: 0,
  not_applicable: null,
};

export function frameworkCoverage(f: Framework): number | null {
  return f.coverage ?? STATUS_COVERAGE[f.status];
}

/** Radar (diagramme de Kiviat) de couverture du socle de sécurité (p. 29, note 14). */
export function Kiviat(props: { frameworks: Framework[] }) {
  const items = props.frameworks.map((f) => ({ f, v: frameworkCoverage(f) })).filter((x) => x.v != null) as { f: Framework; v: number }[];
  if (items.length < 3) return <Empty text="Le radar nécessite au moins trois référentiels évalués." />;
  const size = 560;
  const c = size / 2;
  const R = 190;
  const n = items.length;
  const pt = (i: number, r: number) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return [c + r * Math.cos(a), c + r * Math.sin(a)] as const;
  };
  const poly = items.map((x, i) => pt(i, (R * x.v) / 100).join(',')).join(' ');
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width="100%" style={{ maxWidth: `${size}px` }} role="img" aria-label="Couverture du socle de sécurité">
      {[25, 50, 75, 100].map((p) => (
        <polygon key={p} points={items.map((_, i) => pt(i, (R * p) / 100).join(',')).join(' ')} fill="none" stroke="#d6dae3" />
      ))}
      {items.map((_, i) => {
        const [x, y] = pt(i, R);
        return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="#d6dae3" />;
      })}
      <polygon points={poly} fill="#fb319944" stroke="#fb3199" stroke-width="2" />
      {items.map((x, i) => {
        const [lx, ly] = pt(i, R + 30);
        return (
          <text key={x.f.id} x={lx} y={ly} text-anchor={lx < c - 10 ? 'end' : lx > c + 10 ? 'start' : 'middle'} dominant-baseline="middle" font-size="11">
            {`${x.f.name.slice(0, 30) || 'Référentiel'} (${Math.round(x.v)} %)`}
          </text>
        );
      })}
    </svg>
  );
}

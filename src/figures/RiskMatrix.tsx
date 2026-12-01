/** Matrice gravité × vraisemblance, commune à toutes les méthodes. */

export type RiskLevel = 'low' | 'medium' | 'high';

export const RISK_COLORS: Record<RiskLevel, string> = {
  low: '#9fd8a4',
  medium: '#ffd27a',
  high: '#f08a8a',
};

export interface AxisLevel {
  value: number;
  label: string;
}

export interface MatrixItem {
  code: string;
  gravity: number | null;
  likelihood: number | null;
  title?: string;
}

export interface MatrixScales {
  gravity: AxisLevel[];
  likelihood: AxisLevel[];
  /** Niveau de risque [gravité-1][vraisemblance-1]. */
  riskMatrix: RiskLevel[][];
}

/** Cartographie des risques : gravité (ordonnée) × vraisemblance (abscisse). */
export function RiskMatrix(props: { items: MatrixItem[]; scales: MatrixScales; title?: string; gravityLabel?: string; hints?: Partial<Record<'tl' | 'tr' | 'bl' | 'br', string>> }) {
  const G = props.scales.gravity;
  const V = props.scales.likelihood;
  const cell = 120;
  const left = 150;
  const top = 20;
  const w = left + V.length * cell + 20;
  const h = top + G.length * cell + 70;
  const placed = props.items.filter((i) => i.gravity != null && i.likelihood != null);
  const gx = left + (V.length * cell) / 2;
  const gy = top + (G.length * cell) / 2;
  const hint = (k: 'tl' | 'tr' | 'bl' | 'br', x: number, y: number) =>
    props.hints?.[k] ? (
      <text x={x} y={y} text-anchor="middle" dominant-baseline="middle" font-size="11" fill="#33405a" opacity="0.7" font-style="italic" stroke="#ffffffcc" stroke-width="3" paint-order="stroke">
        {props.hints[k]}
      </text>
    ) : null;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" style={{ maxWidth: `${w}px` }} role="img" aria-label={props.title ?? 'Cartographie des risques'}>
      {G.map((g, gi) => {
        const y = top + (G.length - 1 - gi) * cell;
        return (
          <g key={g.value}>
            <text x={left - 10} y={y + cell / 2 - 7} text-anchor="end" font-size="13" font-weight="600">
              G{g.value}
            </text>
            <text x={left - 10} y={y + cell / 2 + 10} text-anchor="end" font-size="11" fill="#55607a">
              {g.label}
            </text>
            {V.map((v, vi) => {
              const lvl: RiskLevel | undefined = props.scales.riskMatrix[gi]?.[vi];
              const x = left + vi * cell;
              const here = placed.filter((i) => i.gravity === g.value && i.likelihood === v.value);
              return (
                <g key={v.value}>
                  <rect x={x} y={y} width={cell} height={cell} fill={lvl ? RISK_COLORS[lvl] : '#eee'} stroke="#fff" stroke-width="3" />
                  {here.map((it, k) => {
                    const col = k % 3;
                    const row = Math.floor(k / 3);
                    const wd = Math.max(33, it.code.length * 7 + 10);
                    return (
                      <g key={it.code + k}>
                        <title>{it.title ?? it.code}</title>
                        <rect x={x + 6 + col * 37} y={y + 8 + row * 26} width={Math.min(wd, 36)} height="21" rx="10" fill="#1d2433" />
                        <text x={x + 6 + col * 37 + Math.min(wd, 36) / 2} y={y + 19 + row * 26} text-anchor="middle" dominant-baseline="middle" font-size={it.code.length > 3 ? 9 : 11} fill="#fff" font-weight="600">
                          {it.code}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </g>
        );
      })}
      {hint('tr', left + V.length * cell * 0.75, top + G.length * cell * 0.25)}
      {hint('tl', left + V.length * cell * 0.25, top + G.length * cell * 0.25)}
      {hint('bl', left + V.length * cell * 0.25, top + G.length * cell * 0.75)}
      {hint('br', left + V.length * cell * 0.75, top + G.length * cell * 0.75)}
      {V.map((v, vi) => (
        <g key={v.value}>
          <text x={left + vi * cell + cell / 2} y={top + G.length * cell + 18} text-anchor="middle" font-size="13" font-weight="600">
            V{v.value}
          </text>
          <text x={left + vi * cell + cell / 2} y={top + G.length * cell + 34} text-anchor="middle" font-size="11" fill="#55607a">
            {v.label}
          </text>
        </g>
      ))}
      <text x={gx} y={h - 8} text-anchor="middle" font-size="12" font-weight="700">
        VRAISEMBLANCE
      </text>
      <text x="14" y={gy} text-anchor="middle" font-size="12" font-weight="700" transform={`rotate(-90 14 ${gy})`}>
        {props.gravityLabel ?? 'GRAVITÉ'}
      </text>
    </svg>
  );
}

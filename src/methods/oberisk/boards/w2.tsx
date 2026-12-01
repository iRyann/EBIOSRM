import { clamp, startSvgDrag } from '../../../figures/drag';
import { Sticky } from '../../../figures/sticky';
import { Empty, MultilineText, wrap } from '../../../figures/svg';
import { ORIGIN_COLUMN, NOTE } from '../labels';
import type { OberiskData, RiskOrigin } from '../schema';

const W = 1000;

/** Sources de risque selon la vraisemblance de passage à l'acte, en colonnes. */
export function OriginsBoard(props: { data: OberiskData; onMove?: (id: string, likelihood: number) => void }) {
  const d = props.data;
  const cols: RiskOrigin['column'][] = ['excluded', 'external', 'internal', 'accidental'];
  const colX = [0, 170, 450, 730];
  const colW = [160, 270, 270, 270];
  const top = 60;
  const axisH = 330;
  const nh = 32;
  const yOf = (l: number) => top + ((100 - l) / 100) * (axisH - nh);
  const toL = (y: number) => clamp(100 - ((y - top) / (axisH - nh)) * 100, 0, 100);
  if (!d.riskOrigins.length) return <Empty text="Ajoutez des sources de risque." />;
  return (
    <svg viewBox={`0 0 ${W} ${top + axisH + 20}`} width="100%" role="img" aria-label="Sources de risque selon la vraisemblance de passage à l’acte">
      <defs>
        <linearGradient id="ro-axis" x1="0" x2="0" y1="1" y2="0">
          <stop offset="0" stop-color="#7bc67e" />
          <stop offset="0.5" stop-color="#ffd27a" />
          <stop offset="1" stop-color="#e3394a" />
        </linearGradient>
      </defs>
      {cols.map((c, i) => {
        const items = d.riskOrigins.filter((r) => r.column === c);
        const x0 = colX[i]!;
        const w = colW[i]!;
        const lanes = Math.max(1, Math.min(2, items.length));
        const nw = c === 'excluded' ? w - 20 : (w - 50) / lanes - 6;
        return (
          <g key={c}>
            <rect x={x0} y={top - 10} width={w} height={axisH + 20} fill={c === 'excluded' ? '#f1f2f5' : '#f7f8fb'} rx="6" />
            <MultilineText x={x0 + w / 2} y={22} lines={wrap(ORIGIN_COLUMN[c], c === 'excluded' ? 22 : 40, 2)} size={10} weight="700" fill="#33405a" />
            {c !== 'excluded' && (
              <>
                <rect x={x0 + 8} y={top} width="8" height={axisH} rx="4" fill="url(#ro-axis)" />
                <text x={x0 + 20} y={top + 8} font-size="8" fill="#a33">
                  Très vraisemblable
                </text>
                <text x={x0 + 20} y={top + axisH / 2} font-size="8" fill="#8a6d00">
                  Moyennement
                </text>
                <text x={x0 + 20} y={top + axisH - 2} font-size="8" fill="#3a7d3e">
                  Peu vraisemblable
                </text>
              </>
            )}
            {items.map((r, k) => {
              const x = c === 'excluded' ? x0 + 10 : x0 + 40 + (k % lanes) * (nw + 6);
              const y = c === 'excluded' ? top + k * (nh + 8) : yOf(r.likelihood);
              return (
                <Sticky
                  key={r.id}
                  x={x}
                  y={y}
                  w={nw}
                  h={nh}
                  color={NOTE.origin}
                  text={r.label || 'Source de risque'}
                  title={`${r.label}${r.justification ? '\n' + r.justification : ''}`}
                  draggable={!!props.onMove && c !== 'excluded'}
                  onPointerDown={
                    props.onMove && c !== 'excluded'
                      ? (e) => {
                          let off: number | null = null;
                          startSvgDrag(e, (_x, yy) => {
                            off ??= yy - y;
                            props.onMove!(r.id, toL(yy - off));
                          });
                        }
                      : undefined
                  }
                />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

/** Couples {SR ; OV} retenus, reportés et exclus. */
export function PairsBoard(props: { data: OberiskData }) {
  const d = props.data;
  const origin = (id: string) => d.riskOrigins.find((r) => r.id === id)?.label || 'Source de risque';
  const zones = [
    { status: 'excluded' as const, x: 0, w: 220, title: 'Couples {SR ; OV} exclus' },
    { status: 'retained' as const, x: 230, w: 770, title: 'Couples {SR ; OV} retenus (à prendre en compte maintenant)' },
    { status: 'later' as const, x: 230, w: 770, title: 'Retenus pour une itération ultérieure' },
  ];
  const nw = 170;
  const per = (w: number) => Math.max(1, Math.floor((w - 10) / (nw + 12)));
  const heightFor = (status: string, w: number) => 40 + Math.ceil(Math.max(1, d.pairs.filter((p) => p.status === status).length) / per(w)) * 92;
  const hRet = heightFor('retained', 770);
  const hLater = heightFor('later', 770);
  const hEx = Math.max(hRet + hLater + 10, heightFor('excluded', 220));
  const total = Math.max(hEx, hRet + hLater + 10);
  if (!d.pairs.length) return <Empty text="Ajoutez des couples source de risque / objectif visé." />;
  return (
    <svg viewBox={`0 0 ${W} ${total}`} width="100%" role="img" aria-label="Couples source de risque / objectif visé">
      {zones.map((z) => {
        const y0 = z.status === 'later' ? hRet + 10 : 0;
        const h = z.status === 'excluded' ? total : z.status === 'retained' ? hRet : hLater;
        const items = d.pairs.filter((p) => p.status === z.status);
        const n = per(z.w);
        return (
          <g key={z.status}>
            <rect x={z.x} y={y0} width={z.w} height={h} fill={z.status === 'retained' ? '#f7f8fb' : '#f1f2f5'} rx="6" />
            <text x={z.x + 10} y={y0 + 18} font-size="11" font-weight="700" fill="#33405a">
              {z.title}
            </text>
            {items.map((p, k) => {
              const x = z.x + 10 + (k % n) * (nw + 12);
              const y = y0 + 30 + Math.floor(k / n) * 92;
              return (
                <g key={p.id}>
                  <Sticky x={x} y={y} w={nw} h={28} color={NOTE.origin} text={origin(p.originId)} />
                  <Sticky x={x} y={y + 32} w={nw} h={48} color={NOTE.objectiveTarget} text={p.objective || 'Objectif visé'} tag={p.code || undefined} tagColor="#b0283a" title={p.justification} />
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

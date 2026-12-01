import { clamp, startSvgDrag } from '../../../figures/drag';
import { Sticky } from '../../../figures/sticky';
import { ArrowDefs, Empty, MultilineText, wrap } from '../../../figures/svg';
import { danger, effectiveExposure, effectiveReliability, feLabel, routeCode, routeSeverity, stakeholderZone, zoneOf, type Zone } from '../calc';
import { NOTE } from '../labels';
import type { OberiskData, Pair, Stakeholder } from '../schema';

export const ZONE_COLOR: Record<Zone, string> = { out: '#8a93a8', watch: '#2e9e5b', control: '#e08a00', danger: '#e3394a' };
export const ZONE_LABEL: Record<Zone, string> = { out: 'Hors zone', watch: 'Zone de veille', control: 'Zone de contrôle', danger: 'Zone de danger' };
export const SEVERITY_COLOR = ['#8a93a8', '#2e9e5b', '#e0a000', '#e06a00', '#d4252f'];

/* ---------- 3.1 Cartographie de l'écosystème (carte de chaleur en losange) ---------- */

const S = 720;
const C = S / 2;
const R = 300;
/** Exposition 16 au centre, 1 sur les bords ; fiabilité 1 au centre, 16 sur les bords. */
const dxOf = (e: number) => ((16 - e) / 15) * R;
const dyOf = (r: number) => ((r - 1) / 15) * R;
const sign = { tl: [-1, -1], tr: [1, -1], bl: [-1, 1], br: [1, 1] } as const;

function pos(s: Stakeholder, residual: boolean) {
  const e = residual && s.residualExposure != null ? s.residualExposure : effectiveExposure(s);
  const r = residual && s.residualReliability != null ? s.residualReliability : effectiveReliability(s);
  const [sx, sy] = sign[s.quadrant];
  return { x: C + sx * dxOf(e), y: C + sy * dyOf(r), e, r };
}

function boundary(t: number): string {
  // Lieu des points où exposition / fiabilité = t, dans le quadrant haut-droit, puis symétries.
  const pts: [number, number][] = [];
  for (let r = 1; r <= 16; r += 0.25) {
    const e = t * r;
    if (e < 1 || e > 16) continue;
    pts.push([dxOf(e), dyOf(r)]);
  }
  if (!pts.length) return '';
  const quad = (sx: number, sy: number) => 'M' + pts.map(([x, y]) => `${C + sx * x},${C + sy * y}`).join(' L');
  return [quad(1, -1), quad(-1, -1), quad(1, 1), quad(-1, 1)].join(' ');
}

export function EcosystemMap(props: {
  data: OberiskData;
  ecosystemId?: string;
  showResidual?: boolean;
  onMove?: (id: string, patch: Partial<Pick<Stakeholder, 'exposure' | 'reliability' | 'quadrant'>>) => void;
  selectedId?: string;
  onSelect?: (id: string) => void;
}) {
  const d = props.data;
  const t = d.scales.threatThresholds;
  const list = d.stakeholders.filter((s) => !props.ecosystemId || s.ecosystemId === props.ecosystemId);
  const eco = d.ecosystems.find((e) => e.id === props.ecosystemId);
  const nw = 120;
  const nh = 34;
  return (
    <svg viewBox={`0 0 ${S} ${S + 30}`} width="100%" style={{ maxWidth: `${S}px` }} role="img" aria-label="Cartographie de la dangerosité de l’écosystème">
      <ArrowDefs id="eco-arrow" color="#6b7489" />
      <defs>
        <radialGradient id="eco-heat" cx="0.5" cy="0.5" r="0.6">
          <stop offset="0" stop-color="#f6b3b3" />
          <stop offset="0.45" stop-color="#ffe2a8" />
          <stop offset="1" stop-color="#d9f2dc" />
        </radialGradient>
      </defs>
      <rect x={C - R} y={C - R} width={2 * R} height={2 * R} fill="url(#eco-heat)" rx="8" />
      <line x1={C - R} y1={C} x2={C + R} y2={C} stroke="#55607a" />
      <line x1={C} y1={C - R} x2={C} y2={C + R} stroke="#55607a" />
      {(['watch', 'control', 'danger'] as const).map((k) => (
        <path key={k} d={boundary(t[k])} fill="none" stroke={ZONE_COLOR[k]} stroke-width="2" stroke-dasharray="7 5" />
      ))}
      <text x={C + R - 4} y={C - 6} text-anchor="end" font-size="10" fill="#33405a">
        Exposition faible →
      </text>
      <text x={C - R + 4} y={C - 6} font-size="10" fill="#33405a">
        ← Exposition faible
      </text>
      <text x={C + 6} y={C - R + 12} font-size="10" fill="#33405a">
        Fiabilité cyber forte ↑
      </text>
      <text x={C + 6} y={C + R - 4} font-size="10" fill="#33405a">
        Fiabilité cyber forte ↓
      </text>
      <text x={C + 8} y={C + 16} font-size="11" font-weight="700" fill="#b0283a">
        Danger
      </text>
      {eco && (
        <text x={S - 6} y="14" text-anchor="end" font-size="11" font-weight="700" fill="#33405a">
          État ou mode : {eco.stateMode}
        </text>
      )}
      {props.showResidual &&
        list
          .filter((s) => s.residualExposure != null || s.residualReliability != null)
          .map((s) => {
            const a = pos(s, false);
            const b = pos(s, true);
            return <line key={`arr-${s.id}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#6b7489" stroke-width="3" marker-end="url(#eco-arrow)" opacity="0.8" />;
          })}
      {list.map((s) => {
        const p = pos(s, false);
        const z = zoneOf(danger(p.e, p.r), t);
        const fixed = s.dependency != null && s.penetration != null && s.maturity != null && s.trust != null;
        return (
          <Sticky
            key={s.id}
            x={clamp(p.x - nw / 2, 0, S - nw)}
            y={clamp(p.y - nh / 2, 0, S - nh)}
            w={nw}
            h={nh}
            color={NOTE.stakeholder}
            outline={ZONE_COLOR[z]}
            dashed
            text={s.name || 'Partie prenante'}
            title={`${s.name}\nExposition ${p.e} · fiabilité ${p.r} · dangerosité ${(Math.round(danger(p.e, p.r) * 100) / 100).toLocaleString('fr-FR')}\n${ZONE_LABEL[z]}${fixed ? '\n(position calculée à partir des critères ANSSI)' : ''}`}
            selected={props.selectedId === s.id}
            draggable={!!props.onMove && !fixed}
            onClick={props.onSelect ? () => props.onSelect!(s.id) : undefined}
            onPointerDown={
              props.onMove && !fixed
                ? (e) => {
                    props.onSelect?.(s.id);
                    startSvgDrag(e, (x, y) => {
                      const dx = x - C;
                      const dy = y - C;
                      const quadrant = (dy < 0 ? 't' : 'b') + (dx < 0 ? 'l' : 'r');
                      const exposure = Math.round(clamp(16 - (Math.abs(dx) / R) * 15, 1, 16) * 2) / 2;
                      const reliability = Math.round(clamp(1 + (Math.abs(dy) / R) * 15, 1, 16) * 2) / 2;
                      props.onMove!(s.id, { exposure, reliability, quadrant: quadrant as Stakeholder['quadrant'] });
                    });
                  }
                : undefined
            }
          />
        );
      })}
      {(['danger', 'control', 'watch'] as const).map((k, i) => (
        <g key={k} transform={`translate(${10 + i * 200}, ${S + 16})`}>
          <line x1="0" y1="0" x2="26" y2="0" stroke={ZONE_COLOR[k]} stroke-width="3" stroke-dasharray="7 5" />
          <text x="32" y="0" dominant-baseline="middle" font-size="11">
            {ZONE_LABEL[k]} (seuil {String(t[k]).replace('.', ',')})
          </text>
        </g>
      ))}
    </svg>
  );
}

/* ---------- 3.2 Scénarios stratégiques ---------- */

export function StrategicBoard(props: { data: OberiskData; pair: Pair }) {
  const d = props.data;
  const routes = d.routes.filter((r) => r.pairId === props.pair.id);
  const origin = d.riskOrigins.find((o) => o.id === props.pair.originId);
  const W = 1000;
  const lane = 80;
  const top = 36;
  const h = top + Math.max(1, routes.length) * lane + 14;
  const sevs = routes.map((r) => routeSeverity(d, r)).filter((x): x is number => x != null);
  const sev = sevs.length ? Math.max(...sevs) : null;
  const mk = `st-${props.pair.id}`;
  const z1 = 190;
  const z2 = 720;
  return (
    <svg viewBox={`0 0 ${W} ${h}`} width="100%" role="img" aria-label={`Scénario stratégique ${props.pair.code}`}>
      <ArrowDefs id={mk} />
      <text x="6" y="16" font-size="12" font-weight="700" fill={SEVERITY_COLOR[sev ?? 0]}>
        Sévérité : {sev ? `G${sev}` : 'à déterminer (atelier 1)'}
      </text>
      <rect x="0" y="24" width={z1 - 10} height={h - 28} fill="#f7f8fb" stroke="#d6dae3" rx="6" />
      <rect x={z1} y="24" width={z2 - z1 - 10} height={h - 28} fill="#eef0f5" stroke="#d6dae3" rx="6" />
      <text x={z1 + 8} y="38" font-size="10" font-weight="700" fill="#55607a">
        Écosystème
      </text>
      <rect x={z2} y="24" width={W - z2} height={h - 28} fill="#f2eefa" stroke="#c9bfe3" rx="6" />
      <text x={z2 + 8} y="38" font-size="10" font-weight="700" fill="#6d2163">
        Système
      </text>
      <Sticky x={10} y={top + 6} w={z1 - 30} h={30} color={NOTE.origin} text={origin?.label || 'Source de risque'} />
      <Sticky x={10} y={top + 42} w={z1 - 30} h={44} color={NOTE.objectiveTarget} text={props.pair.objective || 'Objectif visé'} tag={props.pair.code} tagColor="#b0283a" />
      {routes.length === 0 && (
        <text x={(z1 + W) / 2} y={top + lane / 2} text-anchor="middle" font-size="12" fill="#6b7489">
          Ajoutez des chemins d’attaque.
        </text>
      )}
      {routes.map((r, i) => {
        const y = top + 20 + i * lane + lane / 2 - 10;
        const shs = r.stakeholderIds.map((id) => d.stakeholders.find((s) => s.id === id)).filter(Boolean) as Stakeholder[];
        const span = z2 - z1 - 120;
        const slot = shs.length ? Math.min(150, span / shs.length - 10) : 0;
        const fes = r.fearedEventIds.map((id) => d.fearedEvents.find((f) => f.id === id)).filter(Boolean);
        const hyps = r.hypothesisIds.map((id) => d.hypotheses.find((x) => x.id === id)?.code).filter(Boolean);
        let x = z1 - 20;
        const segs: [number, number][] = [];
        const boxes = shs.map((s, k) => {
          const bx = z1 + 70 + k * (slot + 10);
          segs.push([x, bx]);
          x = bx + slot;
          return { s, bx };
        });
        segs.push([x, z2 + 10]);
        return (
          <g key={r.id}>
            {segs.map(([a, b], k) => (
              <line key={k} x1={a} y1={y} x2={b - 2} y2={y} stroke="#33405a" stroke-width="1.6" marker-end={`url(#${mk})`} />
            ))}
            <text x={z1 + 6} y={y - 6} font-size="11" font-weight="700" fill="#1d2433" stroke="#eef0f5" stroke-width="3" paint-order="stroke">
              {routeCode(d, r)}
              {r.direct ? ' (directe)' : ''}
            </text>
            {r.label && (
              <text x={z1 + 6} y={y + 26} font-size="9" fill="#55607a">
                {wrap(r.label, 90, 1)[0]}
              </text>
            )}
            {boxes.map(({ s, bx }) => {
              const z = stakeholderZone(d, s);
              return <Sticky key={s.id} x={bx} y={y - 15} w={slot} h={30} color={NOTE.stakeholder} outline={ZONE_COLOR[z]} dashed text={s.name} />;
            })}
            {hyps.length > 0 && <Sticky x={z2 - 70} y={y - 24} w={56} h={18} color={NOTE.hypothesis} text={hyps.join(' ')} fontSize={9} bold />}
            <Sticky x={z2 + 12} y={y - 20} w={W - z2 - 20} h={40} color={NOTE.asset} text={fes.map((f) => feLabel(d, f!)).join(' / ') || 'Événement redouté'} />
          </g>
        );
      })}
    </svg>
  );
}

/* ---------- 3.3 Hypothèses ---------- */

export function HypothesesBoard(props: { data: OberiskData; onMove?: (id: string, likelihood: number) => void }) {
  const d = props.data;
  if (!d.hypotheses.length) return <Empty text="Aucune hypothèse sur l’écosystème (facultatif)." />;
  const W = 1000;
  const band = 90;
  const top = 10;
  const bands = [4, 3, 2, 1];
  const labels: Record<number, string> = { 4: 'V4 — hypothèses évidentes', 3: 'V3', 2: 'V2 — hypothèses crédibles', 1: 'V1 — hypothèses tirées par les cheveux' };
  const nw = 220;
  const nh = 64;
  const perRow = Math.floor((W - 180) / (nw + 12));
  return (
    <svg viewBox={`0 0 ${W} ${top + bands.length * band + 10}`} width="100%" role="img" aria-label="Hypothèses sur l’écosystème">
      {bands.map((b, i) => {
        const y0 = top + i * band;
        const items = d.hypotheses.filter((h) => (h.likelihood ?? 1) === b);
        return (
          <g key={b}>
            <rect x="0" y={y0} width={W} height={band - 4} fill={['#fde2df', '#fff0d4', '#fff8e1', '#e9f8ee'][i]} rx="6" />
            <MultilineText x={80} y={y0 + band / 2} lines={wrap(labels[b]!, 20, 3)} size={10} weight="700" fill="#33405a" />
            {items.slice(0, perRow).map((hy, k) => (
              <Sticky
                key={hy.id}
                x={170 + k * (nw + 12)}
                y={y0 + 10}
                w={nw}
                h={nh}
                color={NOTE.hypothesis}
                text={hy.text || 'Hypothèse'}
                tag={hy.code}
                tagColor="#33405a"
                title={`${hy.code} — ${hy.text}${hy.justification ? '\n' + hy.justification : ''}`}
                draggable={!!props.onMove}
                onPointerDown={
                  props.onMove
                    ? (e) =>
                        startSvgDrag(e, (_x, y) => {
                          const lvl = clamp(4 - Math.floor((y - top) / band), 1, 4);
                          if (lvl !== hy.likelihood) props.onMove!(hy.id, lvl);
                        })
                    : undefined
                }
              />
            ))}
            {items.length > perRow && (
              <text x={W - 8} y={y0 + band - 10} text-anchor="end" font-size="10" fill="#6b7489">
                + {items.length - perRow} autre(s)
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

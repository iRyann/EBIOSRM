import { clamp, startSvgDrag } from '../../../figures/drag';
import { Sticky } from '../../../figures/sticky';
import { Empty, MultilineText, wrap } from '../../../figures/svg';
import { feLabel, feSeverityPosition, positionToLevel } from '../calc';
import { COMPLIANCE, MEASURE_TYPE, NOTE, SA_CATEGORY } from '../labels';
import type { BaselineMeasure, OberiskData } from '../schema';

const W = 1000;

/** Répartit des éléments positionnés en x sur des lignes pour éviter les chevauchements. */
function stackRows<T extends { x: number }>(items: T[], width: number): (T & { row: number })[] {
  const rows: number[] = [];
  return [...items]
    .sort((a, b) => a.x - b.x)
    .map((it) => {
      let r = rows.findIndex((end) => it.x >= end + 6);
      if (r < 0) {
        r = rows.length;
        rows.push(0);
      }
      rows[r] = it.x + width;
      return { ...it, row: r };
    });
}

/* ---------- 2a : valeurs métier sur l'axe des besoins de sécurité ---------- */

export function AssetsBoard(props: { data: OberiskData; onMoveNeed?: (assetId: string, needId: string, sensitivity: number) => void; selectedId?: string; onSelect?: (assetId: string) => void }) {
  const d = props.data;
  const left = 60;
  const right = W - 40;
  const nw = 130;
  const nh = 44;
  const xOf = (s: number) => left + ((right - nw - left) * s) / 100;
  const toS = (x: number) => clamp(((x - left) / (right - nw - left)) * 100, 0, 100);
  const notes = d.businessAssets.flatMap((a) => a.needs.map((n) => ({ a, n, x: xOf(n.sensitivity) })));
  const above = stackRows(notes.filter((x) => x.a.kind === 'function'), nw);
  const below = stackRows(notes.filter((x) => x.a.kind === 'information'), nw);
  const rowsAbove = Math.max(1, ...above.map((x) => x.row + 1));
  const rowsBelow = Math.max(1, ...below.map((x) => x.row + 1));
  const rowH = nh + 34;
  const axisY = 40 + rowsAbove * rowH;
  const h = axisY + 30 + rowsBelow * rowH + 10;
  if (!notes.length) return <Empty text="Ajoutez des valeurs métier et leurs besoins de sécurité." />;
  const draw = (it: (typeof above)[number], y: number) => {
    const owner = it.a.owner || d.framing.commonOwner;
    return (
      <g key={it.n.id}>
        <Sticky
          x={it.x}
          y={y}
          w={nw}
          h={nh}
          color={it.a.composite ? NOTE.assetComposite : NOTE.asset}
          text={it.a.name || 'Valeur métier'}
          tag={it.n.criteria.join('') || '?'}
          title={`${it.a.name}\nBesoins : ${it.n.criteria.join(', ')} — sensibilité ${Math.round(it.n.sensitivity)} / 100${owner ? `\nDépositaire : ${owner}` : ''}`}
          draggable={!!props.onMoveNeed}
          selected={props.selectedId === it.a.id}
          onPointerDown={
            props.onMoveNeed
              ? (e) => {
                  props.onSelect?.(it.a.id);
                  const dx = xOf(it.n.sensitivity);
                  let start: number | null = null;
                  startSvgDrag(e, (x) => {
                    start ??= x - dx;
                    props.onMoveNeed!(it.a.id, it.n.id, toS(x - start));
                  });
                }
              : undefined
          }
        />
        {it.a.owner && (
          <text x={it.x + nw / 2} y={y + nh + 12} text-anchor="middle" font-size="9" fill="#6b5a12">
            {wrap(`⟨${it.a.owner}⟩`, 28, 1)[0]}
          </text>
        )}
      </g>
    );
  };
  return (
    <svg viewBox={`0 0 ${W} ${h}`} width="100%" role="img" aria-label="Valeurs métier et besoins de sécurité">
      <text x="10" y="22" font-size="11" font-weight="700" fill="#55607a">
        Fonctions / processus / services
      </text>
      <text x="10" y={axisY + 22} font-size="11" font-weight="700" fill="#55607a">
        Informations / données / savoir-faire
      </text>
      <defs>
        <linearGradient id="need-axis" x1="0" x2="1">
          <stop offset="0" stop-color="#d6dae3" />
          <stop offset="1" stop-color="#f6a453" />
        </linearGradient>
      </defs>
      <rect x={left} y={axisY - 3} width={right - left} height="6" rx="3" fill="url(#need-axis)" />
      <path d={`M${right},${axisY - 9} L${right + 14},${axisY} L${right},${axisY + 9} z`} fill="#f6a453" />
      <text x={left} y={axisY - 8} font-size="10" fill="#6b7489">
        Besoin faible
      </text>
      <text x={right} y={axisY - 8} font-size="10" fill="#c46a12" text-anchor="end">
        Besoin de sécurité élevé
      </text>
      {above.map((it) => draw(it, 30 + (rowsAbove - 1 - it.row) * rowH))}
      {below.map((it) => draw(it, axisY + 30 + it.row * rowH))}
      {d.framing.commonOwner && (
        <text x={W - 10} y="22" text-anchor="end" font-size="10" fill="#6b5a12">
          Dépositaire commun : {d.framing.commonOwner}
        </text>
      )}
    </svg>
  );
}

/* ---------- 2b : événements redoutés, impacts et sévérité ---------- */

export function FearedEventsBoard(props: { data: OberiskData; onMoveImpact?: (impactId: string, severity: number) => void }) {
  const d = props.data;
  const fes = d.fearedEvents;
  if (!fes.length) return <Empty text="Les événements redoutés apparaissent dès qu’une valeur métier a un besoin de sécurité." />;
  const colW = Math.max(120, Math.min(170, (W - 70) / fes.length));
  const width = Math.max(W, 70 + fes.length * colW);
  const top = 80;
  const axisH = 340;
  const nh = 34;
  const nw = colW - 18;
  const yOf = (s: number) => top + ((100 - s) / 100) * (axisH - nh);
  const toS = (y: number) => clamp(100 - ((y - top) / (axisH - nh)) * 100, 0, 100);
  const h = top + axisH + 40;
  return (
    <svg viewBox={`0 0 ${width} ${h}`} width="100%" role="img" aria-label="Événements redoutés, impacts et sévérité">
      <defs>
        <linearGradient id="sev-axis" x1="0" x2="0" y1="1" y2="0">
          <stop offset="0" stop-color="#7bc67e" />
          <stop offset="0.5" stop-color="#ffd27a" />
          <stop offset="1" stop-color="#e3394a" />
        </linearGradient>
      </defs>
      <rect x="18" y={top} width="10" height={axisH} rx="5" fill="url(#sev-axis)" />
      {['G4 · élevé', 'G3', 'G2', 'G1 · faible'].map((l, i) => (
        <text key={l} x="34" y={top + 12 + (i * axisH) / 4} font-size="9" fill="#55607a">
          {l}
        </text>
      ))}
      {fes.map((fe, i) => {
        const x = 70 + i * colW;
        const a = d.businessAssets.find((b) => b.id === fe.assetId);
        const sev = feSeverityPosition(d, fe.id);
        return (
          <g key={fe.id}>
            <line x1={x + colW / 2 - 9} y1={top} x2={x + colW / 2 - 9} y2={top + axisH} stroke="#d6dae3" stroke-dasharray="4 4" />
            <Sticky x={x} y={10} w={nw} h={50} color={a?.composite ? NOTE.assetComposite : NOTE.asset} text={fe.label || a?.name || 'Valeur métier'} tag={`¬${fe.criterion}`} title={feLabel(d, fe)} />
            {(() => {
              // Affichage : on décale vers le bas les notes qui se chevauchent (la valeur saisie est inchangée).
              let last = -Infinity;
              return d.impacts
                .filter((im) => im.fearedEventIds.includes(fe.id))
                .sort((a, b) => b.severity - a.severity)
                .map((im) => {
                  const y = Math.max(yOf(im.severity), last + nh + 3);
                  last = y;
                  return { im, y };
                });
            })().map(({ im, y: shownY }) => (
                <Sticky
                  key={im.id}
                  x={x}
                  y={shownY}
                  w={nw}
                  h={nh}
                  color={NOTE.impact}
                  text={im.label || 'Impact'}
                  title={`${im.label}\nSévérité : G${positionToLevel(im.severity)} (${Math.round(im.severity)} / 100)`}
                  draggable={!!props.onMoveImpact}
                  onPointerDown={
                    props.onMoveImpact
                      ? (e) => {
                          let off: number | null = null;
                          startSvgDrag(e, (_x, y) => {
                            off ??= y - yOf(im.severity);
                            props.onMoveImpact!(im.id, toS(y - off));
                          });
                        }
                      : undefined
                  }
                />
              ))}
            <text x={x + nw / 2} y={top + axisH + 22} text-anchor="middle" font-size="11" font-weight="700" fill="#33405a">
              {sev == null ? 'sans impact' : `Sévérité G${positionToLevel(sev)}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ---------- 4 : architecture et biens supports ---------- */

export function SupportingAssetsBoard(props: { data: OberiskData }) {
  const d = props.data;
  const bands: { key: 'human' | 'it' | 'infrastructure'; h: number }[] = [
    { key: 'human', h: 120 },
    { key: 'it', h: 300 },
    { key: 'infrastructure', h: 120 },
  ];
  const nw = 140;
  const nh = 40;
  let y = 0;
  const groups = new Set(d.supportingAssets.map((s) => s.group).filter(Boolean));
  return (
    <svg viewBox={`0 0 ${W} 560`} width="100%" role="img" aria-label="Architecture et biens supports">
      {bands.map((b) => {
        const y0 = y;
        y += b.h + 10;
        const items = d.supportingAssets.filter((s) => s.category === b.key);
        const perRow = Math.floor((W - 40) / (nw + 16));
        return (
          <g key={b.key}>
            <rect x="0" y={y0} width={W} height={b.h} fill="#f7f8fb" stroke="#d6dae3" rx="6" />
            {b.key === 'it' && d.framing.architectureImage && (
              <image href={d.framing.architectureImage} x="10" y={y0 + 24} width={W - 20} height={b.h - 30} preserveAspectRatio="xMidYMid meet" opacity="0.45" />
            )}
            <text x="10" y={y0 + 16} font-size="11" font-weight="700" fill="#55607a">
              {SA_CATEGORY[b.key]}
            </text>
            {items.map((s, i) => {
              const col = i % perRow;
              const row = Math.floor(i / perRow);
              const gradient = s.status === 'undetermined';
              return (
                <g key={s.id}>
                  {gradient && (
                    <defs>
                      <linearGradient id={`g-${s.id}`} x1="0" x2="1">
                        <stop offset="0" stop-color={NOTE.supportingAsset} />
                        <stop offset="1" stop-color={NOTE.stakeholder} />
                      </linearGradient>
                    </defs>
                  )}
                  <Sticky
                    x={20 + col * (nw + 16)}
                    y={y0 + 28 + row * (nh + 12)}
                    w={nw}
                    h={nh}
                    color={gradient ? `url(#g-${s.id})` : s.status === 'stakeholder' ? NOTE.stakeholder : NOTE.supportingAsset}
                    text={s.name || 'Bien support'}
                    tag={s.group ? s.group.slice(0, 18) : undefined}
                    tagColor="#33405a"
                  />
                </g>
              );
            })}
          </g>
        );
      })}
      {groups.size > 0 && (
        <text x={W - 10} y="16" text-anchor="end" font-size="9" fill="#55607a">
          Groupes : {[...groups].join(', ')}
        </text>
      )}
    </svg>
  );
}

/* ---------- 5 : socle de sécurité ---------- */

export function BaselineBoard(props: { data: OberiskData }) {
  const d = props.data;
  const types: BaselineMeasure['type'][] = ['technical', 'organizational', 'procedural'];
  const rows: BaselineMeasure['compliance'][] = ['full', 'partial', 'none'];
  const colW = (W - 120) / 3;
  const nw = 140;
  const nh = 34;
  const perRow = Math.max(1, Math.floor((colW - 10) / (nw + 8)));
  const rowH = rows.map((c) => {
    const max = Math.max(1, ...types.map((t) => d.baselineMeasures.filter((m) => m.type === t && m.compliance === c).length));
    return 30 + Math.ceil(max / perRow) * (nh + 8);
  });
  const total = 30 + rowH.reduce((a, b) => a + b, 0);
  let y = 30;
  const tint = { full: '#e9f8ee', partial: '#fff5e0', none: '#fdecea' };
  return (
    <svg viewBox={`0 0 ${W} ${total}`} width="100%" role="img" aria-label="Socle de sécurité : analyse de conformité">
      {types.map((t, i) => (
        <text key={t} x={120 + i * colW + colW / 2} y="18" text-anchor="middle" font-size="12" font-weight="700" fill="#33405a">
          {MEASURE_TYPE[t]}
        </text>
      ))}
      {rows.map((c, ri) => {
        const y0 = y;
        y += rowH[ri]!;
        return (
          <g key={c}>
            <rect x="0" y={y0} width={W} height={rowH[ri]! - 4} fill={tint[c]} rx="6" />
            <MultilineText x={58} y={y0 + rowH[ri]! / 2} lines={wrap(COMPLIANCE[c], 16, 3)} size={10} />
            {types.map((t, ti) => {
              const ms = d.baselineMeasures.filter((m) => m.type === t && m.compliance === c);
              return ms.map((m, k) => (
                <Sticky
                  key={m.id}
                  x={120 + ti * colW + 6 + (k % perRow) * (nw + 8)}
                  y={y0 + 14 + Math.floor(k / perRow) * (nh + 8)}
                  w={nw}
                  h={nh}
                  color={NOTE.measure}
                  text={m.label || 'Mesure'}
                  title={`${m.label}\n${m.supportingAssetIds.map((id) => d.supportingAssets.find((s) => s.id === id)?.name).filter(Boolean).join(', ')}`}
                />
              ));
            })}
          </g>
        );
      })}
    </svg>
  );
}

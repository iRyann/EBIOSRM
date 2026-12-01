import type { OperationalScenario, Scales } from '../schema';
import type { LikelihoodResult } from '../calc';
import { ArrowDefs, Empty, MultilineText, wrap } from '../../../figures/svg';

export const LIKELIHOOD_COLORS = ['#cfd5e1', '#f9f1c7', '#f3dd7a', '#e6b93c', '#c98a12'];

export function nodeLayout(sc: OperationalScenario) {
  const colW = 230;
  const rowH = 96;
  const left = 20;
  const top = 50;
  const pos = new Map<string, { x: number; y: number }>();
  const phases = sc.phases.length ? sc.phases : [{ id: '', label: 'Actions' }];
  let maxRows = 1;
  phases.forEach((ph, ci) => {
    const inCol = sc.actions.filter((a) => a.phaseId === ph.id || (!sc.phases.some((p) => p.id === a.phaseId) && ci === 0));
    maxRows = Math.max(maxRows, inCol.length);
    inCol.forEach((a, ri) => pos.set(a.id, { x: left + ci * colW + 20, y: top + ri * rowH }));
  });
  return { pos, phases, colW, rowH, left, top, width: left * 2 + phases.length * colW, height: top + maxRows * rowH + 20 };
}

/**
 * Graphe d'attaque d'un scénario opérationnel, en colonnes par phase
 * (ex. Connaître, Rentrer, Trouver, Exploiter). Le mode opératoire de
 * moindre effort est mis en évidence.
 */
export function AttackGraph(props: { scenario: OperationalScenario; result: LikelihoodResult; scales: Scales; selectedId?: string; onSelect?: (id: string) => void }) {
  const sc = props.scenario;
  if (!sc.actions.length) return <Empty text="Ajoutez des actions élémentaires pour construire le graphe d'attaque." />;
  const L = nodeLayout(sc);
  const nodeW = 180;
  const nodeH = 64;
  const mk = `att-${sc.id}`;
  return (
    <svg viewBox={`0 0 ${L.width} ${L.height}`} width="100%" role="img" aria-label="Graphe d'attaque">
      <ArrowDefs id={mk} />
      <ArrowDefs id={`${mk}-best`} color="#c0392b" />
      {L.phases.map((ph, i) => (
        <g key={ph.id || i}>
          <rect x={L.left + i * L.colW + 4} y="6" width={L.colW - 8} height={L.height - 12} rx="8" fill={i % 2 ? '#f5f6fa' : '#eef0f6'} />
          <text x={L.left + i * L.colW + L.colW / 2} y="28" text-anchor="middle" font-size="13" font-weight="700" fill="#6d2163">
            {ph.label.toUpperCase()}
          </text>
        </g>
      ))}
      {sc.links.map((l) => {
        const a = L.pos.get(l.from);
        const b = L.pos.get(l.to);
        if (!a || !b) return null;
        const best = props.result.bestLinks.has(l.id);
        const x1 = a.x + nodeW;
        const y1 = a.y + nodeH / 2;
        let x2 = b.x;
        const y2 = b.y + nodeH / 2;
        let d: string;
        if (x2 > x1) {
          const mx = (x1 + x2) / 2;
          d = `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2 - 2},${y2}`;
        } else {
          // Lien dans la même colonne ou vers l'arrière : contournement.
          x2 = b.x + nodeW / 2;
          d = `M${a.x + nodeW / 2},${a.y + nodeH} C${a.x + nodeW / 2},${a.y + nodeH + 40} ${x2},${b.y - 40} ${x2},${b.y - 2}`;
        }
        return <path key={l.id} d={d} fill="none" stroke={best ? '#c0392b' : '#8a93a8'} stroke-width={best ? 3 : 1.5} marker-end={`url(#${best ? mk + '-best' : mk})`} />;
      })}
      {sc.actions.map((a) => {
        const p = L.pos.get(a.id);
        if (!p) return null;
        const v = props.result.values.get(a.id) ?? null;
        const best = props.result.bestActions.has(a.id);
        const sel = props.selectedId === a.id;
        const lvl = props.scales.elementaryLikelihood.find((l) => l.value === a.likelihood);
        return (
          <g key={a.id} style={{ cursor: props.onSelect ? 'pointer' : undefined }} onClick={() => props.onSelect?.(a.id)}>
            <title>{`${a.label}\nVraisemblance élémentaire : ${lvl ? `${lvl.value} – ${lvl.label}` : 'non cotée'}\nCumulée : ${v ?? '—'}`}</title>
            <rect
              x={p.x}
              y={p.y}
              width={nodeW}
              height={nodeH}
              rx="8"
              fill={LIKELIHOOD_COLORS[a.likelihood ?? 0] ?? '#fff'}
              stroke={sel ? '#1d6fe0' : best ? '#c0392b' : '#55607a'}
              stroke-width={sel || best ? 3 : 1.2}
            />
            <MultilineText x={p.x + nodeW / 2} y={p.y + nodeH / 2 - 4} lines={wrap(a.label || 'Action', 26, 3)} size={10.5} />
            <text x={p.x + 6} y={p.y + nodeH - 6} font-size="9.5" fill="#33405a">
              {a.likelihood ? `V${a.likelihood}` : 'non cotée'}
              {v != null && v !== a.likelihood ? ` → ${v}` : ''}
            </text>
            {a.join === 'and' && (
              <g>
                <rect x={p.x - 14} y={p.y + nodeH / 2 - 10} width="26" height="20" rx="4" fill="#6d2163" />
                <text x={p.x - 1} y={p.y + nodeH / 2} text-anchor="middle" dominant-baseline="middle" font-size="10" fill="#fff" font-weight="700">
                  ET
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

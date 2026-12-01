import { Sticky } from '../../../figures/sticky';
import { ArrowDefs, Empty } from '../../../figures/svg';
import { RISK_COLORS } from '../../../figures/RiskMatrix';
import { cumulativeLikelihood, operationalLikelihood, phaseLabels, routeCode, routeSeverity, type RiskRow } from '../calc';
import { NOTE, TREATMENT } from '../labels';
import type { OberiskData, OperationalScenario, Risk, TreatmentAction } from '../schema';
import { SEVERITY_COLOR } from './w3';

/* ---------- Atelier 4 : kill chain ---------- */

export function KillChainBoard(props: { data: OberiskData; scenario: OperationalScenario; selectedId?: string; onSelect?: (id: string) => void }) {
  const d = props.data;
  const sc = props.scenario;
  const route = d.routes.find((r) => r.id === sc.routeId);
  const labels = phaseLabels(sc);
  const { cumulative } = cumulativeLikelihood(sc);
  const overall = operationalLikelihood(sc);
  const W = 1000;
  const left = 110;
  const colW = (W - left - 10) / labels.length;
  const nw = Math.min(150, colW - 14);
  const nh = 36;
  const sev = route ? routeSeverity(d, route) : null;
  const hyps = route ? route.hypothesisIds.map((id) => d.hypotheses.find((h) => h.id === id)).filter(Boolean) : [];
  const maxActions = Math.max(1, ...labels.map((_, i) => sc.actions.filter((a) => a.phase === i).length));
  const maxActors = Math.max(1, ...sc.phases.map((p) => p.actors.length));
  const maxExisting = Math.max(1, ...sc.phases.map((p) => p.existingMeasureIds.length + p.existingFree.length));
  const maxProposed = Math.max(1, ...sc.phases.map((p) => p.proposed.length));
  const rowsY = { head: 70, like: 104 } as const;
  const actorsY = 130;
  const existingY = actorsY + maxActors * (nh + 6) + 14;
  const actionsY = existingY + maxExisting * (nh + 6) + 14;
  const proposedY = actionsY + maxActions * (nh + 14) + 14;
  const h = proposedY + maxProposed * (nh + 6) + 10;
  const pos = new Map<string, { x: number; y: number }>();
  labels.forEach((_, i) =>
    sc.actions
      .filter((a) => a.phase === i)
      .forEach((a, k) => pos.set(a.id, { x: left + i * colW + (colW - nw) / 2, y: actionsY + k * (nh + 14) })),
  );
  const band = (y: number, hh: number, label: string, fill: string) => (
    <g>
      <rect x="0" y={y - 6} width={W} height={hh} fill={fill} rx="4" />
      <text x="8" y={y + 12} font-size="10" font-weight="700" fill="#55607a">
        {label}
      </text>
    </g>
  );
  const mk = `kc-${sc.id}`;
  return (
    <svg viewBox={`0 0 ${W} ${h}`} width="100%" role="img" aria-label="Scénario opérationnel (kill chain)">
      <ArrowDefs id={mk} color="#7a0d0d" />
      <text x="6" y="16" font-size="11" fill="#33405a">
        <tspan font-weight="700">Hypothèses : </tspan>
        {hyps.length ? hyps.map((x) => `${x!.code} (V${x!.likelihood ?? '?'})`).join(', ') : 'aucune'}
      </text>
      <text x="6" y="34" font-size="11" fill="#33405a">
        <tspan font-weight="700">État ou mode : </tspan>
        {sc.stateMode || '—'}
      </text>
      {route && (
        <g>
          <rect x={W - 80} y="4" width="70" height="30" rx="3" fill="#fff" stroke="#1d2433" stroke-width="2" />
          <text x={W - 45} y="20" text-anchor="middle" dominant-baseline="middle" font-size="14" font-weight="800" fill={SEVERITY_COLOR[sev ?? 0]}>
            {routeCode(d, route)}
          </text>
        </g>
      )}
      <text x={W - 90} y="20" text-anchor="end" font-size="11" font-weight="700" fill="#33405a">
        Vraisemblance : {overall ? `V${overall}` : '—'}
      </text>
      {labels.map((l, i) => (
        <g key={l}>
          <path
            d={`M${left + i * colW},${rowsY.head - 14} h${colW - 12} l12,14 l-12,14 h-${colW - 12} ${i ? 'l12,-14 z' : 'z'}`}
            fill={['#cfe8ff', '#d6f5e3', '#fff1c7', '#ffe0c7', '#fbd3d8'][Math.min(i, 4)]}
            stroke="#8a93a8"
          />
          <text x={left + i * colW + colW / 2} y={rowsY.head} text-anchor="middle" dominant-baseline="middle" font-size="11" font-weight="700">
            {l}
          </text>
          <text x={left + i * colW + colW / 2} y={rowsY.like} text-anchor="middle" font-size="11" fill="#33405a">
            {sc.phases[i]?.likelihood ? `V${sc.phases[i]!.likelihood}` : '·'}
            {cumulative[i] != null ? `  → cumulée V${cumulative[i]}` : ''}
          </text>
        </g>
      ))}
      <text x="8" y={rowsY.like} font-size="10" font-weight="700" fill="#55607a">
        Vraisemblance
      </text>
      {band(actorsY, maxActors * (nh + 6) + 8, 'Acteurs', '#f3faf1')}
      {band(existingY, maxExisting * (nh + 6) + 8, 'Mesures en place', '#fffbe6')}
      {band(actionsY, maxActions * (nh + 14) + 4, 'Modes opératoires', '#fdf0f0')}
      {band(proposedY, maxProposed * (nh + 6) + 8, 'Mesures sup. proposées', '#fffbe6')}
      {labels.map((_, i) => {
        const ph = sc.phases[i];
        const x = left + i * colW + (colW - nw) / 2;
        const existing = [...(ph?.existingMeasureIds ?? []).map((id) => d.baselineMeasures.find((m) => m.id === id)?.label ?? ''), ...(ph?.existingFree ?? [])];
        return (
          <g key={i}>
            {(ph?.actors ?? []).map((a, k) => (
              <Sticky key={`a${k}`} x={x} y={actorsY + k * (nh + 6)} w={nw} h={nh} color={NOTE.origin} text={a} />
            ))}
            {existing.map((m, k) => (
              <Sticky key={`e${k}`} x={x} y={existingY + k * (nh + 6)} w={nw} h={nh} color={NOTE.measure} text={m} />
            ))}
            {(ph?.proposed ?? []).map((m, k) => (
              <Sticky key={`p${k}`} x={x} y={proposedY + k * (nh + 6)} w={nw} h={nh} color={NOTE.measure} text={m} outline="#c49a00" dashed />
            ))}
          </g>
        );
      })}
      {sc.links.map((l) => {
        const a = pos.get(l.from);
        const b = pos.get(l.to);
        if (!a || !b) return null;
        const x1 = a.x + nw;
        const y1 = a.y + nh / 2;
        const x2 = b.x;
        const y2 = b.y + nh / 2;
        const path = x2 > x1 ? `M${x1},${y1} C${(x1 + x2) / 2},${y1} ${(x1 + x2) / 2},${y2} ${x2 - 2},${y2}` : `M${a.x + nw / 2},${a.y + nh} L${b.x + nw / 2},${b.y - 2}`;
        return <path key={l.id} d={path} fill="none" stroke="#7a0d0d" stroke-width="1.6" marker-end={`url(#${mk})`} />;
      })}
      {sc.actions.map((a) => {
        const p = pos.get(a.id);
        if (!p) return null;
        return (
          <Sticky
            key={a.id}
            x={p.x}
            y={p.y}
            w={nw}
            h={nh}
            color={NOTE.action}
            ink="#fff"
            text={a.label || 'Action élémentaire'}
            title={a.note ? `${a.label}\n${a.note}` : a.label}
            selected={props.selectedId === a.id}
            onClick={props.onSelect ? () => props.onSelect!(a.id) : undefined}
          />
        );
      })}
    </svg>
  );
}

/* ---------- Atelier 5 : traitement des risques ---------- */

export function TreatmentBoard(props: { data: OberiskData; rows: RiskRow[] }) {
  const d = props.data;
  const cols: Exclude<Risk['treatment'], ''>[] = ['accept', 'modify', 'avoid', 'share'];
  const W = 1000;
  const colW = W / 4;
  const nw = colW - 24;
  const blocks = cols.map((c) => {
    const risks = props.rows.filter((r) => r.risk.treatment === c);
    // Regroupe les risques partageant exactement les mêmes actions.
    const groups: { risks: RiskRow[]; actions: TreatmentAction[] }[] = [];
    for (const r of risks) {
      const acts = d.treatmentActions.filter((a) => a.riskIds.includes(r.risk.id));
      const key = acts.map((a) => a.id).sort().join(',');
      const g = groups.find((x) => x.actions.map((a) => a.id).sort().join(',') === key && key !== '');
      if (g) g.risks.push(r);
      else groups.push({ risks: [r], actions: acts });
    }
    return { c, groups };
  });
  const heightOf = (g: { risks: RiskRow[]; actions: TreatmentAction[] }) => 34 + g.actions.length * 46 + 12;
  const h = 40 + Math.max(60, ...blocks.map((b) => b.groups.reduce((s, g) => s + heightOf(g), 0)));
  if (!props.rows.length) return <Empty text="Aucun scénario de risque." />;
  return (
    <svg viewBox={`0 0 ${W} ${h}`} width="100%" role="img" aria-label="Traitement des risques">
      {blocks.map(({ c, groups }, i) => {
        let y = 36;
        return (
          <g key={c}>
            <rect x={i * colW + 4} y="0" width={colW - 8} height={h} fill={['#eef7ee', '#eef3fb', '#fbeeee', '#f6f0fb'][i]} rx="6" />
            <text x={i * colW + colW / 2} y="20" text-anchor="middle" font-size="12" font-weight="700" fill="#33405a">
              {TREATMENT[c]}
            </text>
            {groups.map((g, k) => {
              const y0 = y;
              y += heightOf(g);
              const rw = Math.min(64, (nw - 6 * (g.risks.length - 1)) / g.risks.length);
              return (
                <g key={k}>
                  {g.risks.map((r, j) => (
                    <g key={r.risk.id}>
                      <rect x={i * colW + 12 + j * (rw + 6)} y={y0} width={rw} height="26" rx="3" fill={r.level ? RISK_COLORS[r.level] : '#fff'} stroke="#1d2433" />
                      <text x={i * colW + 12 + j * (rw + 6) + rw / 2} y={y0 + 14} text-anchor="middle" dominant-baseline="middle" font-size="11" font-weight="800">
                        {r.code}
                      </text>
                    </g>
                  ))}
                  {g.actions.map((a, j) => (
                    <Sticky
                      key={a.id}
                      x={i * colW + 12}
                      y={y0 + 32 + j * 46}
                      w={nw}
                      h={40}
                      color={a.kind === 'change' ? NOTE.change : NOTE.measure}
                      text={`${a.label || 'Action'}${a.dueDate ? ` [${a.dueDate}]` : ''}`}
                    />
                  ))}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

export { routeCode };

import type { EbiosData, StrategicScenario } from '../schema';
import { ArrowDefs, Empty, MultilineText, wrap } from '../../../figures/svg';

/**
 * Schéma d'un scénario stratégique (p. 50-51) : la source de risque à
 * gauche, un couloir par chemin d'attaque traversant l'écosystème
 * (parties prenantes, événements intermédiaires) jusqu'aux événements
 * redoutés sur les valeurs métier de l'objet de l'étude.
 */
export function StrategicGraph(props: { data: EbiosData; scenario: StrategicScenario }) {
  const { data, scenario } = props;
  const srov = data.srovs.find((s) => s.id === scenario.srovId);
  const paths = scenario.paths;
  if (!paths.length) return <Empty text="Ajoutez des chemins d'attaque pour obtenir le schéma." />;
  const lane = 92;
  const top = 40;
  const h = top + paths.length * lane + 20;
  const w = 1100;
  const srX = 20;
  const srW = 150;
  const ecoX = 200;
  const ecoW = 560;
  const objX = ecoX + ecoW + 20;
  const objW = w - objX - 10;
  const boxW = 130;
  const boxH = 56;
  const midY = top + (paths.length * lane) / 2;
  const fe = (id: string) => data.fearedEvents.find((f) => f.id === id);
  const bv = (id: string) => data.businessValues.find((b) => b.id === id);
  const sh = (id: string) => data.stakeholders.find((s) => s.id === id);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img" aria-label={`Scénario stratégique ${scenario.title}`}>
      <ArrowDefs id={`arr-${scenario.id}`} />
      <rect x={ecoX} y="8" width={ecoW} height={h - 16} rx="10" fill="#eef6f6" />
      <text x={ecoX + 12} y="26" font-size="12" font-weight="700" fill="#00807c">
        ÉCOSYSTÈME
      </text>
      <rect x={objX} y="8" width={objW} height={h - 16} rx="10" fill="#fdeef0" />
      <text x={objX + 12} y="26" font-size="12" font-weight="700" fill="#b0283a">
        OBJET DE L’ÉTUDE
      </text>
      <rect x={srX} y={top + 10} width={srW} height={paths.length * lane - 20} rx="8" fill="#1d2433" />
      <MultilineText x={srX + srW / 2} y={midY} lines={wrap(srov?.source || 'Source de risque', 18, 4)} fill="#fff" weight="700" size={12} />
      {paths.map((p, i) => {
        const y = top + i * lane + lane / 2;
        const eco: { label: string; kind: 'pp' | 'ev' }[] = [
          ...p.stakeholderIds.map((id) => ({ label: sh(id)?.name || 'Partie prenante', kind: 'pp' as const })),
          ...p.intermediateEvents.filter(Boolean).map((e) => ({ label: e, kind: 'ev' as const })),
        ];
        const n = Math.min(eco.length, 4);
        const gap = n ? (ecoW - n * boxW) / (n + 1) : 0;
        const ecoBoxes = eco.slice(0, 4).map((e, k) => ({ ...e, x: ecoX + gap + k * (boxW + gap) }));
        const fes = p.fearedEventIds.map(fe).filter(Boolean);
        const target = fes.length
          ? fes.map((f) => `${bv(f!.businessValueId)?.name ? bv(f!.businessValueId)!.name + ' : ' : ''}${f!.label}`).join(' / ')
          : 'Événement redouté à préciser';
        const points = [srX + srW, ...ecoBoxes.flatMap((b) => [b.x, b.x + boxW]), objX + 10];
        const segs: [number, number][] = [];
        for (let k = 0; k < points.length - 1; k += 2) segs.push([points[k]!, points[k + 1]!]);
        const op = p.retained ? 1 : 0.4;
        return (
          <g key={p.id} opacity={op}>
            {segs.map(([a, b], k) => (
              <line key={k} x1={a} y1={y} x2={b - 2} y2={y} stroke="#55607a" stroke-width="1.6" marker-end={`url(#arr-${scenario.id})`} />
            ))}
            <text x={ecoX + 8} y={y - boxH / 2 - 4} font-size="10" fill="#55607a" stroke="#eef6f6" stroke-width="3" paint-order="stroke">
              {`Chemin ${i + 1}${p.label ? ' — ' + p.label.slice(0, 70) : ''}${p.retained ? '' : ' (non retenu)'}`}
            </text>
            {ecoBoxes.map((b, k) => (
              <g key={k}>
                <rect x={b.x} y={y - boxH / 2} width={boxW} height={boxH} rx={b.kind === 'pp' ? 28 : 6} fill={b.kind === 'pp' ? '#00a7a2' : '#fff'} stroke="#00a7a2" />
                <MultilineText x={b.x + boxW / 2} y={y} lines={wrap(b.label, 20, 3)} size={10} fill={b.kind === 'pp' ? '#fff' : '#1d2433'} />
              </g>
            ))}
            <rect x={objX + 10} y={y - boxH / 2} width={objW - 30} height={boxH} rx="6" fill="#fff" stroke="#e3394a" stroke-width="1.5" />
            <MultilineText x={objX + 10 + (objW - 30) / 2} y={y} lines={wrap(target, 34, 3)} size={10} />
          </g>
        );
      })}
    </svg>
  );
}

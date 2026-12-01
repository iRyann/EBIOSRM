import type { ReportContext, ReportSection } from '../../core/method';
import { RiskMatrix } from '../../figures/RiskMatrix';
import { AssetsBoard, BaselineBoard, FearedEventsBoard, SupportingAssetsBoard } from './boards/w1';
import { OriginsBoard, PairsBoard } from './boards/w2';
import { EcosystemMap, HypothesesBoard, StrategicBoard } from './boards/w3';
import { KillChainBoard, TreatmentBoard } from './boards/w45';
import { feLabel, feSeverity, riskRows, routeCode } from './calc';
import { ACTION_KIND, CRITERIA, PAIR_STATUS, TREATMENT } from './labels';
import type { OberiskData } from './schema';
import { HEATMAP_HINTS, LevelBadge, matrixItems } from './views/w45';

type C = ReportContext<OberiskData>;

const Para = ({ text }: { text: string }) => (text.trim() ? <p class="pre">{text}</p> : null);
const Fig = (props: { title: string; children: preact.ComponentChildren }) => (
  <figure class="figure avoid-break">
    <figcaption>{props.title}</figcaption>
    {props.children}
  </figure>
);

function Scope({ data }: C) {
  const s = data.scope;
  const rows: [string, string][] = [
    ['Identification', s.identification],
    ['Contexte', s.context],
    ['Objet du document', s.purpose],
    ['Structuration du document', s.overview || 'Ce rapport présente la méthode, l’historique des ateliers avec leurs objectifs, le résultat des ateliers 1 à 5 et une synthèse générale.'],
    ['Documents applicables', s.applicableDocuments],
    ['Documents de référence', s.referencedDocuments],
  ];
  return (
    <table class="table">
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k}>
            <th style={{ width: '25%' }}>{k}</th>
            <td class="pre">{v || '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Methodology() {
  return (
    <>
      <p>
        L’analyse suit la méthode <b>EBIOS Risk Manager</b> de l’ANSSI, conforme à l’ISO/IEC 27005:2022. Elle combine une approche par conformité (socle de sécurité) et une approche
        par scénarios (attaques ciblées), en cinq ateliers : cadrage et socle de sécurité, sources de risque, scénarios stratégiques sur l’écosystème, scénarios opérationnels sur les
        biens supports, et traitement du risque.
      </p>
      <p>
        Elle a été conduite avec l’approche <b>Obérisk</b> (Thales, publiée par le Club EBIOS), qui organise des séances de remue-méninges courtes autour d’affiches : les
        informations sont posées sous forme de notes sur des axes (sensibilité, sévérité, vraisemblance, exposition, fiabilité cyber), ce qui privilégie les positions relatives et
        le consensus. Obérisk ajoute à EBIOS RM des hypothèses sur l’écosystème, l’état ou mode du système dans les scénarios opérationnels et une évaluation de la vraisemblance par
        phase de la kill chain.
      </p>
    </>
  );
}

function Workshop1({ data }: C) {
  const f = data.framing;
  return (
    <>
      <div class="grid-3">
        <div>
          <h4>Objectifs de l’étude</h4>
          <ul>{f.objectives.filter(Boolean).map((o) => <li key={o}>{o}</li>)}</ul>
        </div>
        <div>
          <h4>Missions</h4>
          <ul>{f.missions.map((m) => <li key={m.id}>{m.label}</li>)}</ul>
        </div>
        <div>
          <h4>Itérations</h4>
          <p>
            Cycle stratégique : {f.strategicCycle}
            <br />
            Cycle opérationnel : {f.operationalCycle}
          </p>
        </div>
      </div>
      <h4>Référentiels de sécurité</h4>
      <p>{[...f.standards, ...f.otherStandards.filter(Boolean)].join(' ; ') || '—'}</p>
      <Fig title="Valeurs métier, dépositaires et besoins de sécurité">
        <AssetsBoard data={data} />
      </Fig>
      <Fig title="Événements redoutés, impacts et sévérité">
        <FearedEventsBoard data={data} />
      </Fig>
      <table class="table small">
        <thead>
          <tr>
            <th>Événement redouté</th>
            <th>Critère</th>
            <th>Impacts</th>
            <th>Sévérité</th>
          </tr>
        </thead>
        <tbody>
          {data.fearedEvents.map((fe) => (
            <tr key={fe.id}>
              <td>{feLabel(data, fe)}</td>
              <td>{CRITERIA[fe.criterion]}</td>
              <td>
                {data.impacts
                  .filter((i) => i.fearedEventIds.includes(fe.id))
                  .map((i) => i.label)
                  .join(' ; ')}
              </td>
              <td>{feSeverity(data, fe.id) ? `G${feSeverity(data, fe.id)}` : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Fig title="Architecture et biens supports">
        <SupportingAssetsBoard data={data} />
      </Fig>
      <Fig title="Socle de sécurité — analyse de conformité">
        <BaselineBoard data={data} />
      </Fig>
      {f.abbreviations.length > 0 && (
        <>
          <h4>Abréviations</h4>
          <table class="table small">
            <tbody>
              {f.abbreviations.map((a) => (
                <tr key={a.id}>
                  <th>{a.term}</th>
                  <td>{a.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </>
  );
}

function Workshop2({ data }: C) {
  return (
    <>
      <Fig title="Sources de risque, suivant la vraisemblance de passage à l’acte">
        <OriginsBoard data={data} />
      </Fig>
      <Fig title="Couples {source de risque ; objectif visé}">
        <PairsBoard data={data} />
      </Fig>
      <table class="table small">
        <thead>
          <tr>
            <th>Id.</th>
            <th>Source de risque</th>
            <th>Objectif visé</th>
            <th>Décision</th>
            <th>Justification</th>
          </tr>
        </thead>
        <tbody>
          {data.pairs.map((p) => (
            <tr key={p.id}>
              <td>{p.code}</td>
              <td>{data.riskOrigins.find((r) => r.id === p.originId)?.label}</td>
              <td>{p.objective}</td>
              <td>{PAIR_STATUS[p.status]}</td>
              <td>{p.justification}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Workshop3({ data }: C) {
  return (
    <>
      {data.ecosystems.map((e) => (
        <Fig key={e.id} title={`Cartographie de la dangerosité de l’écosystème — ${e.stateMode}`}>
          <EcosystemMap data={data} ecosystemId={e.id} showResidual />
        </Fig>
      ))}
      {data.pairs
        .filter((p) => p.status === 'retained')
        .map((p) => (
          <Fig key={p.id} title={`Scénario stratégique ${p.code}`}>
            <StrategicBoard data={data} pair={p} />
          </Fig>
        ))}
      {data.hypotheses.length > 0 && (
        <Fig title="Hypothèses sur l’écosystème">
          <HypothesesBoard data={data} />
        </Fig>
      )}
      {data.ecosystemMeasures.length > 0 && (
        <>
          <h4>Socle de sécurité de l’écosystème (mesures proposées)</h4>
          <table class="table small">
            <tbody>
              {data.ecosystemMeasures.map((m) => (
                <tr key={m.id}>
                  <td>{m.label}</td>
                  <td>{m.stakeholderIds.map((id) => data.stakeholders.find((s) => s.id === id)?.name).join(', ')}</td>
                  <td>{m.hypothesisIds.map((id) => data.hypotheses.find((h) => h.id === id)?.code).join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </>
  );
}

function Workshop4({ data }: C) {
  const list = [...data.operationalScenarios].sort((a, b) => {
    const ra = data.routes.find((r) => r.id === a.routeId);
    const rb = data.routes.find((r) => r.id === b.routeId);
    return (ra ? routeCode(data, ra) : '').localeCompare(rb ? routeCode(data, rb) : '', 'fr', { numeric: true });
  });
  return (
    <>
      {list.map((o) => {
        const r = data.routes.find((x) => x.id === o.routeId);
        return (
          <div key={o.id} class="avoid-break">
            <Fig title={`Scénario opérationnel ${r ? routeCode(data, r) : ''} — ${r?.label ?? ''}`}>
              <KillChainBoard data={data} scenario={o} />
            </Fig>
            <Para text={o.justification} />
          </div>
        );
      })}
    </>
  );
}

function Registry({ data, residual }: { data: OberiskData; residual: boolean }) {
  const rows = riskRows(data);
  return (
    <table class="table small">
      <thead>
        <tr>
          <th>N°</th>
          <th>Description du scénario de risque</th>
          <th>G</th>
          <th>V</th>
          <th>Niveau</th>
          <th>Responsable</th>
          <th>Commentaires</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.risk.id}>
            <td>
              <b>{residual ? r.residualCode : r.code}</b>
            </td>
            <td class="pre">{residual ? r.risk.residualDescription || r.risk.description : r.risk.description}</td>
            <td>{residual ? r.residualSeverity : r.severity}</td>
            <td>{residual ? r.residualLikelihood : r.likelihood}</td>
            <td>
              <LevelBadge data={data} level={residual ? r.residualLevel : r.level} />
            </td>
            <td>{residual ? r.risk.residualOwner || r.risk.owner : r.risk.owner}</td>
            <td>{residual ? r.risk.residualComments : r.risk.comments}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Workshop5({ data }: C) {
  const rows = riskRows(data);
  const scales = { gravity: data.scales.severity, likelihood: data.scales.likelihood, riskMatrix: data.scales.riskMatrix };
  return (
    <>
      <h4>Registre des risques initiaux</h4>
      <Registry data={data} residual={false} />
      <div class="grid-2">
        <Fig title="Synthèse des risques initiaux">
          <RiskMatrix items={matrixItems(rows, false)} scales={scales} gravityLabel="SÉVÉRITÉ" hints={HEATMAP_HINTS} />
        </Fig>
        <Fig title="Risques résiduels">
          <RiskMatrix items={matrixItems(rows, true)} scales={scales} gravityLabel="SÉVÉRITÉ" />
        </Fig>
      </div>
      <Fig title="Traitement des risques">
        <TreatmentBoard data={data} rows={rows} />
      </Fig>
      <table class="table small">
        <thead>
          <tr>
            <th>Mesure ou action</th>
            <th>Nature</th>
            <th>Risques</th>
            <th>Échéance</th>
          </tr>
        </thead>
        <tbody>
          {data.treatmentActions.map((a) => (
            <tr key={a.id}>
              <td>{a.label}</td>
              <td>{ACTION_KIND[a.kind]}</td>
              <td>{a.riskIds.map((id) => rows.find((r) => r.risk.id === id)?.code).join(', ')}</td>
              <td>{a.dueDate}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p class="small">
        Options retenues :{' '}
        {rows
          .filter((r) => r.risk.treatment)
          .map((r) => `${r.code} ${TREATMENT[r.risk.treatment].toLowerCase()}`)
          .join(' ; ')}
      </p>
      <h4>Registre des risques résiduels</h4>
      <Registry data={data} residual />
    </>
  );
}

function Synthesis({ data }: C) {
  const s = data.synthesis;
  return (
    <>
      {(['w1', 'w2', 'w3', 'w4', 'w5'] as const).map((k, i) =>
        s[k].trim() ? (
          <div key={k}>
            <h4>Atelier {i + 1}</h4>
            <Para text={s[k]} />
          </div>
        ) : null,
      )}
      {s.conclusion.trim() && (
        <>
          <h4>Conclusion</h4>
          <Para text={s.conclusion} />
        </>
      )}
    </>
  );
}

function Participants({ study, data }: C) {
  if (!data.synthesis.showParticipants) return <p class="muted">Liste nominative des participants non diffusée dans ce rapport.</p>;
  return (
    <table class="table small">
      <tbody>
        {study.participants.map((p) => (
          <tr key={p.id}>
            <td>{p.name}</td>
            <td>{p.role}</td>
            <td>{p.organization}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export const reportSections: ReportSection<OberiskData>[] = [
  { id: 'scope', title: 'Périmètre du document', render: (c) => <Scope {...c} /> },
  { id: 'method', title: 'Méthodologie', render: () => <Methodology /> },
  { id: 'participants', title: 'Participants aux ateliers', render: (c) => <Participants {...c} /> },
  { id: 'w1', title: 'Atelier 1 — Cadrage et socle de sécurité', workshopId: 'ow1', render: (c) => <Workshop1 {...c} /> },
  { id: 'w2', title: 'Atelier 2 — Identification des couples {SR ; OV}', workshopId: 'ow2', render: (c) => <Workshop2 {...c} /> },
  { id: 'w3', title: 'Atelier 3 — Écosystème et scénarios stratégiques', workshopId: 'ow3', render: (c) => <Workshop3 {...c} /> },
  { id: 'w4', title: 'Atelier 4 — Scénarios opérationnels', workshopId: 'ow4', render: (c) => <Workshop4 {...c} /> },
  { id: 'w5', title: 'Atelier 5 — Traitement du risque', workshopId: 'ow5', render: (c) => <Workshop5 {...c} /> },
  { id: 'synthesis', title: 'Synthèse', render: (c) => <Synthesis {...c} /> },
];

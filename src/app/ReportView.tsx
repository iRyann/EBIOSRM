import { useRef } from 'preact/hooks';
import { downloadText, safeFilename } from '../core/download';
import type { MethodPlugin } from '../core/method';
import type { Study } from '../core/study';
import { href } from './router';

function fmtDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('fr-FR', { dateStyle: 'long' });
  } catch {
    return iso;
  }
}

/**
 * Rapport final : agrège toute l'analyse à partir des sections fournies par
 * la méthode. Impression en PDF par le navigateur ou export HTML autonome.
 */
export function ReportView({ study, method }: { study: Study; method: MethodPlugin<any> }) {
  const ref = useRef<HTMLDivElement>(null);
  const profile = method.profiles.find((p) => p.id === study.profileId);
  const sections = method.report.filter((s) => !s.workshopId || !profile || profile.workshopIds.includes(s.workshopId));
  const participantName = (id: string) => study.participants.find((p) => p.id === id)?.name ?? '';
  const ctx = { study, data: study.data, method, participantName };
  const openComments = study.comments.filter((c) => !c.resolved);
  const issues = method.check(study).filter((i) => i.severity === 'error');
  const sessions = [...study.sessions].sort((a, b) => a.date.localeCompare(b.date));
  const wsLabel = (id: string) => {
    const w = method.workshops.find((x) => x.id === id);
    return w ? `Atelier ${w.code} — ${w.title}` : '';
  };
  let n = 0;

  const exportHtml = () => {
    const css = [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n');
    const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><title>${study.title.replace(/</g, '&lt;')}</title><style>${css}</style></head><body class="report-standalone">${ref.current?.outerHTML ?? ''}</body></html>`;
    downloadText(`${safeFilename(`Rapport ${study.title} v${study.version}`)}.html`, html, 'text/html');
  };

  return (
    <div class="report-page">
      <div class="report-toolbar no-print">
        <a class="btn" href={href({ studyId: study.id, page: 'dashboard' })}>
          ← Retour à l’étude
        </a>
        <span class="spacer" />
        <button type="button" class="btn btn-primary" onClick={() => window.print()}>
          🖨 Imprimer / enregistrer en PDF
        </button>
        <button type="button" class="btn" onClick={exportHtml}>
          Télécharger en HTML
        </button>
      </div>
      {issues.length > 0 && (
        <div class="notice notice-warn no-print">
          L’étude comporte encore {issues.length} point(s) à compléter (voir le tableau de bord). Le rapport reflète l’état actuel.
        </div>
      )}
      <div class="report" ref={ref}>
        {study.classification && <div class="classification">{study.classification}</div>}
        <section class="cover">
          <div class="cover-method">{method.label}</div>
          <h1>{study.title}</h1>
          <p class="cover-org">{study.organization}</p>
          <table class="cover-meta">
            <tbody>
              <tr>
                <th>Version</th>
                <td>{study.version}</td>
              </tr>
              <tr>
                <th>Date</th>
                <td>{fmtDate(study.updatedAt)}</td>
              </tr>
              <tr>
                <th>Objectif de l’étude</th>
                <td>{profile?.label}</td>
              </tr>
              <tr>
                <th>Référentiel</th>
                <td>{method.reference}</td>
              </tr>
              {study.classification && (
                <tr>
                  <th>Sensibilité</th>
                  <td>{study.classification}</td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
        <nav
          class="toc"
          onClick={(e) => {
            // Ancres internes : défilement sans modifier l'URL (réservée à la navigation).
            const a = (e.target as HTMLElement).closest('a');
            const id = a?.getAttribute('href')?.slice(1);
            if (!id) return;
            e.preventDefault();
            document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
          }}
        >
          <h2>Sommaire</h2>
          <ol>
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#r-${s.id}`}>{s.title}</a>
              </li>
            ))}
            {sessions.length > 0 && (
              <li>
                <a href="#r-sessions">Annexe — Séances de travail</a>
              </li>
            )}
            {openComments.length > 0 && (
              <li>
                <a href="#r-comments">Annexe — Points ouverts</a>
              </li>
            )}
          </ol>
        </nav>
        {sections.map((s) => (
          <section class="report-section" id={`r-${s.id}`} key={s.id}>
            <h2>
              {++n}. {s.title}
            </h2>
            {s.render(ctx)}
          </section>
        ))}
        {sessions.length > 0 && (
          <section class="report-section" id="r-sessions">
            <h2>{++n}. Annexe — Séances de travail</h2>
            {sessions.map((se) => (
              <div key={se.id} class="avoid-break">
                <h4>
                  {se.date} — {wsLabel(se.workshopId)}
                </h4>
                {!method.hideAttendeesInReport?.(study) && <p class="small">Présents : {se.attendeeIds.map(participantName).filter(Boolean).join(', ') || '—'}</p>}
                {se.agenda && <p class="pre">Ordre du jour : {se.agenda}</p>}
                {se.decisions && <p class="pre">Décisions : {se.decisions}</p>}
                {se.openPoints && <p class="pre">Points ouverts : {se.openPoints}</p>}
              </div>
            ))}
          </section>
        )}
        {openComments.length > 0 && (
          <section class="report-section" id="r-comments">
            <h2>{++n}. Annexe — Points ouverts</h2>
            <ul>
              {openComments.map((c) => (
                <li key={c.id}>
                  <b>{method.describeTarget?.(study.data, c.targetId)?.label ?? 'Étude'}</b> — {c.text} <span class="muted">({participantName(c.authorId) || 'anonyme'})</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

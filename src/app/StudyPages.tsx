import { useState } from 'preact/hooks';
import { newId } from '../core/ids';
import type { MethodPlugin } from '../core/method';
import { updateStudy } from '../core/store';
import type { Session, Study } from '../core/study';
import { CommentThread } from '../ui/Comments';
import { EntityList, removeById } from '../ui/EntityList';
import { Field, MultiPick, Select, TextArea, TextInput } from '../ui/fields';
import { ParticipantsEditor } from '../ui/Participants';
import { href } from './router';

type Props = { study: Study; method: MethodPlugin<any> };

export function InfoPage({ study, method }: Props) {
  const set = (k: 'title' | 'organization' | 'version' | 'classification' | 'profileId') => (v: string) => updateStudy((s) => void (s[k] = v), `study.${k}`);
  return (
    <>
      <header class="page-head">
        <h2>Informations et participants</h2>
      </header>
      <section class="card">
        <div class="grid-2">
          <Field label="Intitulé de l’étude">
            <TextInput value={study.title} onChange={set('title')} />
          </Field>
          <Field label="Organisation">
            <TextInput value={study.organization} onChange={set('organization')} />
          </Field>
          <Field label="Version">
            <TextInput value={study.version} onChange={set('version')} />
          </Field>
          <Field label="Mention de sensibilité" hint="Reprise sur chaque page du rapport (ex. Diffusion restreinte).">
            <TextInput value={study.classification} onChange={set('classification')} />
          </Field>
        </div>
        <Field label="Objectif de l’étude (ateliers à conduire)" hint={method.profiles.find((p) => p.id === study.profileId)?.description} wide>
          <Select value={study.profileId} options={method.profiles.map((p) => ({ value: p.id, label: p.label }))} onChange={set('profileId')} />
        </Field>
        <p class="muted small">
          Méthode : {method.label} — {method.reference}
        </p>
      </section>
      <section class="card">
        <h3>Participants</h3>
        <ParticipantsEditor study={study} updateStudy={updateStudy} />
      </section>
    </>
  );
}

export function SessionsPage({ study, method }: Props) {
  const wsOptions = method.workshops.map((w) => ({ value: w.id, label: `Atelier ${w.code} — ${w.title}` }));
  const sorted = [...study.sessions].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <header class="page-head">
        <h2>Séances de travail</h2>
      </header>
      <p class="muted">Compte rendu de chaque séance : présents, ordre du jour, décisions et points ouverts. Ils sont repris en annexe du rapport.</p>
      <EntityList
        items={sorted}
        title={(s) => (
          <>
            <b>{s.date || 'Date à préciser'}</b> <span class="muted">· {wsOptions.find((w) => w.value === s.workshopId)?.label ?? 'Séance'}</span>
          </>
        )}
        addLabel="Nouvelle séance"
        onAdd={() =>
          updateStudy((s) =>
            void s.sessions.push({
              id: newId('ses'),
              workshopId: '',
              date: new Date().toISOString().slice(0, 10),
              attendeeIds: [],
              agenda: '',
              decisions: '',
              openPoints: '',
              notes: '',
            }),
          )
        }
        onRemove={(id) => updateStudy((s) => removeById(s.sessions, id))}
        render={(se) => {
          const p = <K extends keyof Session>(k: K) => (v: Session[K]) =>
            updateStudy((s) => {
              const x = s.sessions.find((y) => y.id === se.id);
              if (x) x[k] = v;
            }, `${se.id}.${String(k)}`);
          return (
            <>
              <div class="grid-2">
                <Field label="Date">
                  <TextInput type="date" value={se.date} onChange={p('date')} />
                </Field>
                <Field label="Atelier">
                  <Select value={se.workshopId} placeholder="—" options={wsOptions} onChange={p('workshopId')} />
                </Field>
              </div>
              <Field label="Présents" wide>
                <MultiPick values={se.attendeeIds} onChange={p('attendeeIds')} options={study.participants.map((x) => ({ value: x.id, label: x.name }))} empty="Ajoutez des participants dans « Informations et participants »." />
              </Field>
              <div class="grid-2">
                <Field label="Ordre du jour">
                  <TextArea value={se.agenda} onChange={p('agenda')} />
                </Field>
                <Field label="Décisions">
                  <TextArea value={se.decisions} onChange={p('decisions')} />
                </Field>
                <Field label="Points ouverts">
                  <TextArea value={se.openPoints} onChange={p('openPoints')} />
                </Field>
                <Field label="Notes">
                  <TextArea value={se.notes} onChange={p('notes')} />
                </Field>
              </div>
            </>
          );
        }}
      />
    </>
  );
}

export function CommentsPage({ study, method }: Props) {
  const [onlyOpen, setOnlyOpen] = useState(true);
  const targets = [...new Set(study.comments.filter((c) => !onlyOpen || !c.resolved).map((c) => c.targetId))];
  const describe = (id: string) => {
    if (id.startsWith('step:')) {
      const stepId = id.slice(5);
      const s = method.workshops.flatMap((w) => w.steps).find((x) => x.id === stepId);
      return { label: s ? `Étape ${s.code} ${s.title}` : 'Étape', stepId };
    }
    return method.describeTarget?.(study.data, id) ?? { label: 'Élément supprimé', stepId: 'dashboard' };
  };
  return (
    <>
      <header class="page-head">
        <h2>Commentaires</h2>
      </header>
      <label class="checkbox">
        <input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen((e.currentTarget as HTMLInputElement).checked)} />
        <span>Seulement les commentaires ouverts</span>
      </label>
      {targets.length === 0 && <div class="empty">Aucun commentaire.</div>}
      {targets.map((t) => {
        const d = describe(t);
        return (
          <section class="card" key={t}>
            <h4>
              <a href={href({ studyId: study.id, page: d.stepId, anchor: t.startsWith('step:') ? undefined : t })}>{d.label}</a>
            </h4>
            <CommentThread targetId={t} />
          </section>
        );
      })}
    </>
  );
}

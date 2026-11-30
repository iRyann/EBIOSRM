import { useState } from 'preact/hooks';
import { pickFile } from '../core/download';
import { fromEnvelope, ImportError } from '../core/envelope';
import { newId, nowIso } from '../core/ids';
import { getMethod, listMethods } from '../core/registry';
import { addStudy, deleteStudy, useAppState } from '../core/store';
import type { Study } from '../core/study';
import { Field, Select, TextInput } from '../ui/fields';
import { navigate } from './router';

function fmt(iso: string) {
  try {
    return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return iso;
  }
}

export function Home(props: { error: string; clearError: () => void }) {
  const studies = useAppState((s) => s.studies);
  const storageKind = useAppState((s) => s.storageKind);
  const methods = listMethods();
  const [methodId, setMethodId] = useState(methods[0]?.id ?? '');
  const method = getMethod(methodId);
  const [profileId, setProfileId] = useState(method?.profiles[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [org, setOrg] = useState('');
  const [msg, setMsg] = useState('');

  const open = async (s: Study) => {
    await addStudy(s);
    navigate({ studyId: s.id, page: 'dashboard' });
  };

  const create = async () => {
    if (!method) return;
    const now = nowIso();
    await open({
      id: newId('study'),
      title: title.trim() || 'Nouvelle étude',
      organization: org.trim(),
      version: '1.0',
      classification: '',
      createdAt: now,
      updatedAt: now,
      methodId: method.id,
      methodDataVersion: method.dataVersion,
      profileId,
      participants: [],
      comments: [],
      sessions: [],
      workshopStates: {},
      data: method.createData(),
    });
  };

  const importFile = async () => {
    const f = await pickFile('application/json,.json');
    if (!f) return;
    try {
      const text = await f.text();
      let s = fromEnvelope(text);
      if (studies.some((x) => x.id === s.id)) {
        if (!confirm('Une étude portant le même identifiant existe déjà dans ce navigateur.\nOK : la remplacer par le fichier importé\nAnnuler : importer une copie')) s = fromEnvelope(text, { asCopy: true });
      }
      await open(s);
    } catch (e) {
      setMsg(e instanceof ImportError ? e.message : 'Import impossible : ' + (e as Error).message);
    }
  };

  const sorted = [...studies].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <div class="home">
      <header class="home-head">
        <h1>Risk Studio</h1>
        <p>Analyse de risque hors ligne. Toutes les données restent dans ce navigateur ({storageKind}) ; aucune connexion réseau n’est utilisée.</p>
      </header>
      {(props.error || msg) && (
        <div class="notice notice-warn" role="alert">
          {props.error || msg}{' '}
          <button
            type="button"
            class="btn-link"
            onClick={() => {
              props.clearError();
              setMsg('');
            }}
          >
            Fermer
          </button>
        </div>
      )}
      <div class="home-grid">
        <section class="card">
          <h2>Nouvelle étude</h2>
          <Field label="Méthode">
            <Select
              value={methodId}
              options={methods.map((m) => ({ value: m.id, label: m.label }))}
              onChange={(v) => {
                setMethodId(v);
                setProfileId(getMethod(v)?.profiles[0]?.id ?? '');
              }}
            />
          </Field>
          {method && <p class="muted small">{method.reference}</p>}
          <Field label="Objectif de l’étude" hint={method?.profiles.find((p) => p.id === profileId)?.description}>
            <Select value={profileId} options={(method?.profiles ?? []).map((p) => ({ value: p.id, label: p.label }))} onChange={setProfileId} />
          </Field>
          <Field label="Intitulé de l’étude">
            <TextInput value={title} onChange={setTitle} placeholder="Ex. Homologation du SI de production" />
          </Field>
          <Field label="Organisation">
            <TextInput value={org} onChange={setOrg} />
          </Field>
          <button type="button" class="btn btn-primary" onClick={create}>
            Créer l’étude
          </button>
        </section>
        <section class="card">
          <h2>Ouvrir</h2>
          <button type="button" class="btn" onClick={importFile}>
            📂 Importer un fichier d’étude (.json)
          </button>
          {methods
            .filter((m) => m.example)
            .map((m) => (
              <button type="button" key={m.id} class="btn" onClick={() => open(m.example!())}>
                🎓 Charger l’étude d’exemple {m.shortLabel}
              </button>
            ))}
          <h3>Études de ce navigateur</h3>
          {sorted.length === 0 && <p class="muted">Aucune étude enregistrée.</p>}
          <ul class="study-list">
            {sorted.map((s) => (
              <li key={s.id}>
                <a href={`#/s/${encodeURIComponent(s.id)}/dashboard`}>
                  <b>{s.title}</b>
                  <span class="muted small">
                    {' '}
                    {s.organization} · {getMethod(s.methodId)?.shortLabel ?? s.methodId} · modifiée le {fmt(s.updatedAt)}
                  </span>
                </a>
                <button
                  type="button"
                  class="btn-icon btn-danger"
                  title="Supprimer du navigateur"
                  onClick={() => confirm(`Supprimer définitivement « ${s.title} » de ce navigateur ? Pensez à exporter l’étude avant.`) && deleteStudy(s.id)}
                >
                  🗑
                </button>
              </li>
            ))}
          </ul>
          <p class="muted small">Le stockage du navigateur peut être effacé (nettoyage, navigation privée) : exportez régulièrement vos études en fichier.</p>
        </section>
      </div>
      <footer class="muted small">Risk Studio {__APP_VERSION__} — logiciel libre, fonctionne entièrement hors ligne.</footer>
    </div>
  );
}

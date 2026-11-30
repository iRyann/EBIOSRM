import { newId } from '../core/ids';
import type { Study } from '../core/study';
import { EntityList, move, removeById } from './EntityList';
import { Field, TextInput } from './fields';

export function ParticipantsEditor(props: { study: Study; updateStudy: (r: (s: Study) => void, key?: string) => void }) {
  const { study, updateStudy } = props;
  return (
    <EntityList
      items={study.participants}
      title={(p) => <b>{p.name || 'Participant sans nom'}</b>}
      addLabel="Ajouter un participant"
      onAdd={() => updateStudy((s) => void s.participants.push({ id: newId('ppl'), name: '', role: '', organization: '', email: '' }))}
      onRemove={(id) => updateStudy((s) => removeById(s.participants, id))}
      onMove={(a, b) => updateStudy((s) => move(s.participants, a, b))}
      render={(p) => {
        const set = (k: 'name' | 'role' | 'organization' | 'email') => (v: string) =>
          updateStudy((s) => {
            const x = s.participants.find((y) => y.id === p.id);
            if (x) x[k] = v;
          }, `${p.id}.${k}`);
        return (
          <div class="grid-4">
            <Field label="Nom">
              <TextInput value={p.name} onChange={set('name')} />
            </Field>
            <Field label="Rôle / fonction" hint="Direction, Métier, RSSI, DSI…">
              <TextInput value={p.role} onChange={set('role')} />
            </Field>
            <Field label="Organisation">
              <TextInput value={p.organization} onChange={set('organization')} />
            </Field>
            <Field label="Contact">
              <TextInput value={p.email} onChange={set('email')} />
            </Field>
          </div>
        );
      }}
    />
  );
}

import { useEffect, useState } from 'preact/hooks';
import { initStore, openStudy, useAppState, closeStudy } from '../core/store';
import { Home } from './Home';
import { StudyShell } from './StudyShell';
import { navigate, useRoute } from './router';

export function App() {
  const ready = useAppState((s) => s.ready);
  const current = useAppState((s) => s.current);
  const route = useRoute();
  const [error, setError] = useState('');

  useEffect(() => {
    void initStore();
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (route.studyId && current?.id !== route.studyId) {
      openStudy(route.studyId).catch((e: Error) => {
        setError(e.message);
        navigate({});
      });
    }
    if (!route.studyId && current) void closeStudy();
  }, [ready, route.studyId]);

  if (!ready) return <div class="loading">Chargement…</div>;
  if (route.studyId && current?.id === route.studyId) return <StudyShell study={current} route={route} />;
  if (route.studyId) return <div class="loading">Ouverture de l’étude…</div>;
  return <Home error={error} clearError={() => setError('')} />;
}

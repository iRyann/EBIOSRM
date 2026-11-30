import { useEffect, useState } from 'preact/hooks';

export interface Route {
  studyId?: string;
  page?: string;
  /** Ancre à faire défiler (identifiant d'entité). */
  anchor?: string;
}

export function parseHash(hash: string): Route {
  const [path, anchor] = hash.replace(/^#\/?/, '').split('@');
  const parts = (path ?? '').split('/').filter(Boolean).map(decodeURIComponent);
  if (parts[0] === 's' && parts[1]) return { studyId: parts[1], page: parts[2] ?? 'dashboard', anchor };
  return {};
}

export function href(r: Route): string {
  if (!r.studyId) return '#/';
  return `#/s/${encodeURIComponent(r.studyId)}/${encodeURIComponent(r.page ?? 'dashboard')}${r.anchor ? '@' + r.anchor : ''}`;
}

export function navigate(r: Route): void {
  location.hash = href(r);
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(location.hash));
  useEffect(() => {
    const h = () => setRoute(parseHash(location.hash));
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);
  return route;
}

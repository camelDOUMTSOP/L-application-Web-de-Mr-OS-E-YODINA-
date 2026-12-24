import { Suspense, lazy, useEffect, useState } from 'react';
import { PageShell } from '../components/layout/PageShell';
import { useDict } from '../i18n';

const MemberApp = lazy(() => import('../features/member/MemberApp'));

/** Espace membre : rendu uniquement dans le navigateur et chargé à part, pour ne pas alourdir le site public. */
export function MemberPage() {
  const loading = useDict().layout.memberLoading;
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const wait = <p role="status" className="px-5 py-24 text-center text-ink-soft">{loading}</p>;
  return <PageShell>{ready ? <Suspense fallback={wait}><MemberApp /></Suspense> : wait}</PageShell>;
}

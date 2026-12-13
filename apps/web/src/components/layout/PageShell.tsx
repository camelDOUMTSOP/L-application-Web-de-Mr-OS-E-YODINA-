import type { ReactNode } from 'react';

/** Enveloppe commune des pages (en-tête, pied de page). Implémentation finale : chantier « site public ». */
export function PageShell({ children }: { children: ReactNode }) {
  return <main id="main">{children}</main>;
}

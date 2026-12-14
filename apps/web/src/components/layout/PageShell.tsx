import type { ReactNode } from 'react';
import { useLocation } from 'react-router';
import { useScrollReveal } from '../../lib/useScrollReveal';
import { useDict } from '../../i18n';
import { Footer } from './Footer';
import { Header } from './Header';

/** Enveloppe commune des pages : lien d'évitement, en-tête, contenu principal, pied de page. */
export function PageShell({ children }: { children: ReactNode }) {
  const d = useDict();
  useScrollReveal(useLocation().pathname);
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-gold focus:px-5 focus:py-3 focus:font-semibold focus:text-navy-900 focus:shadow-lg"
      >
        {d.common.skipToContent}
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <Footer />
    </>
  );
}

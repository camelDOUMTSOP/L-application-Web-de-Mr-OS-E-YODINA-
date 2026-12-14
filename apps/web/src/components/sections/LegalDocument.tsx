import { Fragment } from 'react';
import { MIN_AGE, LEGAL_VERSION } from '@yodina/shared';
import { TriangleAlert } from 'lucide-react';
import type { LegalDocument as LegalDoc } from '../../i18n/locales/fr/legal';
import { format, useDict } from '../../i18n';
import { Container } from '../ui/Container';
import { PageHero } from '../ui/PageHero';
import { PageShell } from '../layout/PageShell';

/** Met en évidence les champs « à compléter » écrits entre [crochets] et injecte l'âge minimum. */
function Rich({ text }: { text: string }) {
  const filled = format(text, { minAge: MIN_AGE });
  return (
    <>
      {filled.split(/(\[[^\]]+\])/).map((part, i) =>
        part.startsWith('[') && part.endsWith(']') ? (
          <mark key={i}>{part}</mark>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/** Mise en page commune de la politique de confidentialité et des conditions d'utilisation. */
export function LegalDocumentPage({ doc }: { doc: LegalDoc }) {
  const l = useDict().legal;
  return (
    <PageShell>
      <PageHero eyebrow={doc.eyebrow} title={doc.title} lead={doc.lead} plain />
      <div className="bg-gold-100">
        <Container className="py-4">
          <p role="note" className="flex items-start gap-3 font-semibold text-navy-900">
            <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-crimson" aria-hidden="true" />
            <span>
              {l.draftBanner}
              <span className="mt-1 block text-sm font-medium text-ink">
                {format(l.versionLabel, { version: LEGAL_VERSION })} · {l.placeholderNote}
              </span>
            </span>
          </p>
        </Container>
      </div>

      <Container className="grid gap-10 py-12 sm:py-16 lg:grid-cols-[16rem_1fr] lg:gap-14">
        <nav aria-label={l.tocLabel} className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-700">{l.tocLabel}</p>
          <ol className="mt-3 space-y-0.5 text-sm">
            {doc.sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="flex min-h-11 items-center rounded-md px-2 font-medium text-navy hover:bg-navy-50 hover:text-sky-700"
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="legal-prose max-w-3xl text-ink">
          {doc.sections.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-t`} className="mb-10 scroll-mt-4">
              <h2 id={`${s.id}-t`} className="text-2xl font-semibold">
                {s.title}
              </h2>
              {s.paragraphs.map((p) => (
                <p key={p}>
                  <Rich text={p} />
                </p>
              ))}
              {s.items.length > 0 ? (
                <ul>
                  {s.items.map((it) => (
                    <li key={it}>
                      <Rich text={it} />
                    </li>
                  ))}
                </ul>
              ) : null}
              {s.after.map((p) => (
                <p key={p}>
                  <Rich text={p} />
                </p>
              ))}
            </section>
          ))}
        </div>
      </Container>
    </PageShell>
  );
}

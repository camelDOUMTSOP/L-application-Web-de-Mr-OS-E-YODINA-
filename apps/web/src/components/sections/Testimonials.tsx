import { useEffect, useState } from 'react';
import { Quote } from 'lucide-react';
import type { PublicTestimonial } from '@yodina/shared';
import { apiFetch } from '../../lib/api';
import { useDict, useLocale } from '../../i18n';
import { Section, SectionHeading } from '../ui/Section';

type State = { status: 'loading' | 'error' } | { status: 'ready'; items: PublicTestimonial[] };

/**
 * Témoignages publiés (API publique). Jamais de contenu factice : sans données (ou si l'API
 * est indisponible), on affiche un message honnête annonçant l'arrivée prochaine des premiers témoignages.
 */
export function Testimonials() {
  const d = useDict().home.testimonials;
  const locale = useLocale();
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<{ items: PublicTestimonial[] }>(`/api/testimonials?locale=${locale}`, {
      signal: controller.signal,
    })
      .then((res) => setState({ status: 'ready', items: res.items ?? [] }))
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'error' });
      });
    return () => controller.abort();
  }, [locale]);

  const items = state.status === 'ready' ? state.items : [];

  return (
    <Section id="testimonials" tone="mist" labelledBy="testimonials-title">
      <SectionHeading
        id="testimonials-title"
        eyebrow={d.eyebrow}
        title={d.title}
        lead={d.lead}
        align="center"
      />
      <div className="mt-12" aria-live="polite" aria-busy={state.status === 'loading'}>
        {items.length > 0 ? (
          <ul aria-label={d.listLabel} data-reveal-group className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {items.map((t) => (
              <li
                key={t.id}
                className="flex flex-col rounded-[var(--radius-card)] border border-line bg-white p-7 shadow-card"
              >
                <Quote className="h-8 w-8 text-gold-600" aria-hidden="true" />
                <blockquote className="mt-4 flex-1 text-lg leading-relaxed text-ink">
                  {t.content}
                </blockquote>
                <p className="mt-6 border-t border-line pt-4 text-sm">
                  <span className="font-semibold text-navy">{t.displayName}</span>
                  {t.country ? <span className="text-ink-soft"> · {t.country}</span> : null}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mx-auto max-w-2xl rounded-[var(--radius-card)] border border-dashed border-navy/25 bg-white px-6 py-10 text-center shadow-card sm:px-10">
            <Quote className="mx-auto h-9 w-9 text-gold-600" aria-hidden="true" />
            <p className="mt-4 font-display text-2xl font-semibold leading-snug text-navy">
              {d.empty.title}
            </p>
            <p className="mt-3 leading-relaxed text-ink-soft">{d.empty.text}</p>
          </div>
        )}
      </div>
    </Section>
  );
}

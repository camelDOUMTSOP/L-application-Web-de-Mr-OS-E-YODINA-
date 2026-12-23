import { ArrowRight, ShieldCheck } from 'lucide-react';
import { REPRESENTATIVE_TERMS as T } from '@yodina/shared';
import { PageShell } from '../components/layout/PageShell';
import { CtaBand } from '../components/sections/CtaBand';
import { ButtonLink } from '../components/ui/Button';
import { CheckList } from '../components/ui/CheckList';
import { PageHero } from '../components/ui/PageHero';
import { Section, SectionHeading } from '../components/ui/Section';
import { PAGE_PHOTOS } from '../config/photos';
import { format, localePath, useDict, useLocale } from '../i18n';
import { useRepresentativePrice } from '../lib/useOffer';

const card = 'rounded-[var(--radius-card)] border border-line bg-white p-7 shadow-card sm:p-8';

export function RepresentativePage() {
  const p = useDict().representative;
  const locale = useLocale();
  const price = useRepresentativePrice();
  const money = (minor: number) =>
    `${new Intl.NumberFormat(locale, { minimumFractionDigits: minor % 100 === 0 ? 0 : 2 }).format(minor / 100)}\u00a0${price.currency}`;
  const years = { years: T.mandateYears };
  const apply = (
    <ButtonLink to={localePath(locale, 'join')} variant="gold" size="lg">
      {p.apply}
      <ArrowRight className="h-5 w-5" aria-hidden="true" />
    </ButtonLink>
  );

  return (
    <PageShell>
      <PageHero photos={PAGE_PHOTOS.representative} eyebrow={p.hero.eyebrow} title={p.hero.title} lead={format(p.hero.lead, years)}>
        {apply}
      </PageHero>

      <Section labelledBy="rep-benefits">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <SectionHeading id="rep-benefits" title={p.benefits.title} />
            <CheckList items={p.benefits.items} className="mt-8" />
          </div>
          <div>
            <SectionHeading title={p.duties.title} />
            <CheckList items={p.duties.items} className="mt-8" />
          </div>
        </div>
      </Section>

      <Section tone="mist" labelledBy="rep-fees">
        <SectionHeading id="rep-fees" title={p.fees.title} lead={p.fees.lead} />
        <div className="mt-10 grid gap-6 lg:grid-cols-[1.1fr_1fr_1fr]" data-testid="rep-fees">
          <div className="hero-bg rounded-[var(--radius-card)] p-7 text-white sm:p-8">
            <h3 className="font-sans text-base font-semibold text-white">{p.fees.totalLabel}</h3>
            <p className="mt-2 font-display text-5xl font-semibold text-gold" data-testid="rep-total">{money(price.total)}</p>
            <p className="mt-3 text-white/85">{format(p.fees.mandate, years)}</p>
          </div>
          {[
            { title: p.fees.first, amount: price.first, text: p.fees.firstText },
            { title: p.fees.second, amount: price.second, text: format(p.fees.secondText, { months: T.secondInstallmentMonths }) },
          ].map((it) => (
            <div key={it.title} className={card}>
              <h3 className="font-sans text-base font-semibold text-navy">{it.title}</h3>
              <p className="mt-2 font-display text-3xl font-semibold text-navy">{money(it.amount)}</p>
              <p className="mt-3 text-ink-soft">{it.text}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 max-w-3xl leading-relaxed text-ink-soft">{format(p.fees.grace, { days: T.graceDays })}</p>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <div className={card}>
            <h3 className="text-xl font-semibold">{p.refund.title}</h3>
            <p className="mt-3 leading-relaxed text-ink-soft">{format(p.refund.text, { hours: T.refundHours })}</p>
          </div>
          <div className="rounded-[var(--radius-card)] bg-gold-100 p-7 sm:p-8" data-testid="rep-integrity">
            <h3 className="flex items-center gap-3 text-xl font-semibold">
              <ShieldCheck className="h-6 w-6 shrink-0 text-navy" aria-hidden="true" />
              {p.integrity.title}
            </h3>
            <p className="mt-3 leading-relaxed text-ink">{p.integrity.text}</p>
            <p className="mt-3 font-semibold leading-relaxed text-navy">{p.integrity.noGuarantee}</p>
          </div>
        </div>
      </Section>

      <Section labelledBy="rep-compare">
        <SectionHeading id="rep-compare" title={p.compare.title} />
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {[p.compare.member, p.compare.representative].map((c) => (
            <div key={c.title} className={card}>
              <h3 className="text-xl font-semibold">{c.title}</h3>
              <CheckList items={c.items.map((i) => format(i, years))} className="mt-5" />
            </div>
          ))}
        </div>
        <h2 className="mt-16 text-3xl font-semibold sm:text-4xl">{p.steps.title}</h2>
        <ol className="mt-8 grid gap-8 lg:grid-cols-3">
          {p.steps.items.map((s, i) => (
            <li key={s.title} className="border-t-2 border-gold pt-5">
              <h3 className="text-xl font-semibold">
                {i + 1}. {s.title}
              </h3>
              <p className="mt-2 leading-relaxed text-ink-soft">{s.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <CtaBand id="rep-cta" title={p.cta.title} text={p.cta.text}>
        {apply}
        <ButtonLink to={localePath(locale, 'contact')} variant="onDark" size="lg">
          {p.ask}
        </ButtonLink>
      </CtaBand>
    </PageShell>
  );
}

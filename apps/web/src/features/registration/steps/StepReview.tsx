import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Pencil } from 'lucide-react';
import { MIN_AGE, REPRESENTATION_POSITIVE } from '@yodina/shared';
import { format, localePath, useDict, useLocale } from '../../../i18n';
import { CheckboxField } from '../../../components/forms/fields';
import { Turnstile } from '../../../components/forms/Turnstile';
import { useCountries } from '../countries';
import { whatsappInput, type StepNumber } from '../model';
import type { StepProps } from './types';

interface ReviewProps extends StepProps {
  onToken: (token: string | null) => void;
  resetSignal: number;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-0.5 py-2 sm:grid-cols-[13rem_1fr] sm:gap-4">
      <dt className="text-sm font-semibold text-ink-soft">{label}</dt>
      <dd className="min-w-0 break-words text-base text-ink">{children}</dd>
    </div>
  );
}

function Section({
  title,
  step,
  goToStep,
  children,
}: {
  title: string;
  step: StepNumber;
  goToStep: (s: StepNumber) => void;
  children: ReactNode;
}) {
  const d = useDict().form;
  return (
    <section className="rounded-2xl border border-line bg-white p-4" data-testid={`review-step-${step}`}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-base font-semibold text-navy">{title}</h3>
        <button
          type="button"
          onClick={() => goToStep(step)}
          aria-label={format(d.nav.editSection, { section: title })}
          data-testid={`edit-step-${step}`}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-navy px-4 text-sm font-semibold text-navy hover:bg-navy hover:text-white"
        >
          <Pencil aria-hidden="true" className="size-4" />
          {d.nav.edit}
        </button>
      </div>
      <dl className="mt-1 divide-y divide-line">{children}</dl>
    </section>
  );
}

/** Étape 7 : récapitulatif, consentements, Turnstile. */
export function StepReview({ values, set, err, goToStep, onToken, resetSignal }: ReviewProps) {
  const d = useDict().form;
  const locale = useLocale();
  const { byCode } = useCountries();
  const o = d.options;
  const none = d.common.none;
  const countryName = (code: string) => byCode.get(code)?.name ?? code;
  const withOther = (labels: string[], hasOther: boolean, other: string) =>
    [...labels, ...(hasOther && other.trim() ? [format(d.review.other, { value: other.trim() })] : [])].join(', ');
  const positive = (REPRESENTATION_POSITIVE as readonly string[]).includes(values.representationInterest);
  const whatsapp = whatsappInput(values.whatsappCountry, values.whatsappNational);
  const L = d.fieldLabels;
  const turnstileError = err('turnstileToken');

  return (
    <div className="grid gap-4">
      <Section title={d.review.sections.personal} step={1} goToStep={goToStep}>
        <Row label={L.fullName}>{values.fullName || none}</Row>
        <Row label={L.email}>{values.email || none}</Row>
        <Row label={L.country}>{values.country ? countryName(values.country) : none}</Row>
        <Row label={L.city}>{values.city || none}</Row>
        <Row label={L.whatsapp}>{whatsapp || none}</Row>
      </Section>

      <Section title={d.review.sections.situation} step={2} goToStep={goToStep}>
        <Row label={L.profession}>
          {values.profession
            ? withOther([o.profession[values.profession]], values.profession === 'other', values.professionOther)
            : none}
        </Row>
      </Section>

      <Section title={d.review.sections.interests} step={3} goToStep={goToStep}>
        <Row label={L.interests}>
          {withOther(
            values.interests.map((i) => o.interests[i]),
            values.interests.includes('other'),
            values.interestsOther,
          ) || none}
        </Row>
      </Section>

      <Section title={d.review.sections.motivation} step={4} goToStep={goToStep}>
        <Row label={L.motivations}>
          <ul className="list-disc pl-5">
            {values.motivations.map((m) => (
              <li key={m}>{o.motivations[m]}</li>
            ))}
            {values.motivations.includes('other') && values.motivationsOther.trim() ? (
              <li>{format(d.review.other, { value: values.motivationsOther.trim() })}</li>
            ) : null}
          </ul>
        </Row>
        <Row label={L.mainObjective}>
          {values.mainObjective ? o.mainObjective[values.mainObjective] : none}
          {values.objectiveDetails.trim() ? <span className="mt-1 block text-ink-soft">{values.objectiveDetails}</span> : null}
        </Row>
        <Row label={L.experienceLevel}>{values.experienceLevel ? o.experienceLevel[values.experienceLevel] : none}</Row>
        <Row label={L.weeklyAvailability}>
          {values.weeklyAvailability ? o.weeklyAvailability[values.weeklyAvailability] : none}
        </Row>
        <Row label={L.twelveMonthGoal}>
          <span className="whitespace-pre-line">{values.twelveMonthGoal || none}</span>
        </Row>
      </Section>

      <Section title={d.review.sections.programs} step={5} goToStep={goToStep}>
        <Row label={L.programs}>
          {values.programs.map((p) => d.programs[p].title).join(', ') || none}
        </Row>
      </Section>

      <Section title={d.review.sections.engagement} step={6} goToStep={goToStep}>
        <Row label={L.participationTypes}>
          <ul className="list-disc pl-5">
            {values.participationTypes.map((p) => (
              <li key={p}>{o.participationTypes[p]}</li>
            ))}
          </ul>
        </Row>
        <Row label={L.engagementLevel}>{values.engagementLevel ? o.engagementLevel[values.engagementLevel] : none}</Row>
        <Row label={L.representationInterest}>
          {values.representationInterest ? o.representationInterest[values.representationInterest] : none}
        </Row>
        {positive ? (
          <>
            <Row label={L.representationCountry}>
              {values.representationCountry ? countryName(values.representationCountry) : none}
            </Row>
            <Row label={L.representationCity}>{values.representationCity || none}</Row>
            <Row label={L.representationMotivation}>
              <span className="whitespace-pre-line">{values.representationMotivation || none}</span>
            </Row>
            <Row label={L.representationExperience}>
              <span className="whitespace-pre-line">{values.representationExperience || none}</span>
            </Row>
            <Row label={L.representationContribution}>
              <span className="whitespace-pre-line">{values.representationContribution || none}</span>
            </Row>
          </>
        ) : null}
      </Section>

      <section className="mt-2 grid gap-3" aria-labelledby="consents-title" data-testid="consents">
        <h3 id="consents-title" className="font-display text-lg font-semibold text-navy">
          {d.consents.title}
        </h3>
        <p className="text-sm text-ink-soft">{d.consents.intro}</p>
        <CheckboxField
          name="termsAccepted"
          checked={values.termsAccepted}
          onChange={(v) => set('termsAccepted', v)}
          error={err('termsAccepted', 'choice')}
        >
          {d.consents.terms.before}
          <Link to={localePath(locale, 'terms')} target="_blank" rel="noopener" className="font-semibold text-sky-700 underline">
            {d.consents.terms.link}
            <span className="sr-only"> {d.common.newTab}</span>
          </Link>
          {d.consents.terms.after}
        </CheckboxField>
        <CheckboxField
          name="privacyAccepted"
          checked={values.privacyAccepted}
          onChange={(v) => set('privacyAccepted', v)}
          error={err('privacyAccepted', 'choice')}
        >
          {d.consents.privacy.before}
          <Link to={localePath(locale, 'privacy')} target="_blank" rel="noopener" className="font-semibold text-sky-700 underline">
            {d.consents.privacy.link}
            <span className="sr-only"> {d.common.newTab}</span>
          </Link>
          {d.consents.privacy.after}
        </CheckboxField>
        <CheckboxField
          name="dataProcessingAccepted"
          checked={values.dataProcessingAccepted}
          onChange={(v) => set('dataProcessingAccepted', v)}
          error={err('dataProcessingAccepted', 'choice')}
        >
          {d.consents.dataProcessing}
        </CheckboxField>
        <CheckboxField
          name="ageConfirmed"
          checked={values.ageConfirmed}
          onChange={(v) => set('ageConfirmed', v)}
          error={err('ageConfirmed', 'choice')}
        >
          {format(d.consents.age, { age: MIN_AGE })}
        </CheckboxField>
      </section>

      <section
        className="mt-4 rounded-2xl border-2 border-dashed border-sky-700/50 bg-sky-100/50 p-4"
        aria-labelledby="marketing-title"
        data-testid="marketing-section"
      >
        <p className="flex items-center gap-2">
          <span className="rounded-full bg-sky-700 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-white">
            {d.consents.marketing.badge}
          </span>
          <span id="marketing-title" className="font-display text-base font-semibold text-navy">
            {d.consents.marketing.title}
          </span>
        </p>
        <div className="mt-3">
          <CheckboxField
            name="marketingConsent"
            checked={values.marketingConsent}
            onChange={(v) => set('marketingConsent', v)}
            hint={d.consents.marketing.hint}
          >
            {d.consents.marketing.label}
          </CheckboxField>
        </div>
      </section>

      <div className="mt-4">
        <Turnstile
          onToken={onToken}
          resetSignal={resetSignal}
          error={turnstileError ? d.errors.turnstileRequired : undefined}
        />
      </div>
    </div>
  );
}

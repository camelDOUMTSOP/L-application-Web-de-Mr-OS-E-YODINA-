import {
  ENGAGEMENT_LEVELS,
  PARTICIPATION_TYPES,
  REPRESENTATION_INTERESTS,
  REPRESENTATION_POSITIVE,
} from '@yodina/shared';
import { Info } from 'lucide-react';
import { localePath, useDict, useLocale } from '../../../i18n';
import { Combobox } from '../../../components/forms/Combobox';
import {
  ChoiceGroup,
  FieldError,
  TextAreaField,
  TextField,
  describedBy,
} from '../../../components/forms/fields';
import { Flag, useFlagPolyfill } from '../../../components/forms/flags';
import { useCountries } from '../countries';
import type { StepProps } from './types';

export function StepEngagement({ values, set, err }: StepProps) {
  const site = useDict();
  const locale = useLocale();
  const d = site.form;
  const f = d.fields;
  const rep = f.representation;
  const { countryOptions } = useCountries();
  useFlagPolyfill();
  const positive = (REPRESENTATION_POSITIVE as readonly string[]).includes(values.representationInterest);
  const countryError = err('representationCountry');

  return (
    <div className="grid gap-8">
      <ChoiceGroup
        name="participationTypes"
        multiple
        number={1}
        legend={f.participationTypes.legend}
        hint={d.common.multipleHint}
        options={PARTICIPATION_TYPES.map((value) => ({ value, label: d.options.participationTypes[value] }))}
        value={values.participationTypes}
        onChange={(v) => set('participationTypes', v as typeof values.participationTypes)}
        error={err('participationTypes', 'choice')}
      />
      <ChoiceGroup
        name="engagementLevel"
        number={2}
        legend={f.engagementLevel.legend}
        hint={d.common.singleHint}
        options={ENGAGEMENT_LEVELS.map((value) => ({ value, label: d.options.engagementLevel[value] }))}
        value={values.engagementLevel}
        onChange={(v) => set('engagementLevel', v as typeof values.engagementLevel)}
        error={err('engagementLevel', 'choice')}
      />

      <section
        aria-label={f.representationInterest.badge}
        className="rounded-2xl border-2 border-gold bg-gold-100/60 p-4 sm:p-6"
        data-testid="representation-panel"
      >
        <p className="mb-3 inline-flex rounded-full bg-navy px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
          {f.representationInterest.badge}
        </p>
        <ChoiceGroup
          name="representationInterest"
          legend={<span className="text-lg font-bold leading-snug">{f.representationInterest.legend}</span>}
          hint={d.common.singleHint}
          options={REPRESENTATION_INTERESTS.map((value) => ({
            value,
            label: d.options.representationInterest[value],
          }))}
          value={values.representationInterest}
          onChange={(v) => {
            set('representationInterest', v as typeof values.representationInterest);
            if ((REPRESENTATION_POSITIVE as readonly string[]).includes(v as string)) {
              if (!values.representationCountry && values.country) set('representationCountry', values.country);
              if (!values.representationCity && values.city) set('representationCity', values.city);
            }
          }}
          error={err('representationInterest', 'choice')}
        />
        <p className="mt-4 flex gap-2 rounded-xl bg-white p-3 text-sm text-ink" data-testid="representation-note">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-sky-700" />
          <span>{f.representationInterest.note}</span>
        </p>
        <p className="mt-2 px-3 text-sm text-ink">
          {f.representationInterest.feeNote}{' '}
          <a
            href={localePath(locale, 'representative')}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-11 items-center font-semibold text-sky-700 underline underline-offset-4"
            data-testid="representation-terms"
          >
            {f.representationInterest.feeLink}
            <span className="sr-only"> {site.layout.contacts.opensNewTab}</span>
          </a>
        </p>

        {positive ? (
          <div className="mt-6 grid gap-5 border-t border-gold/60 pt-6" data-testid="representation-fields">
            <h3 className="font-display text-lg font-semibold">{rep.title}</h3>
            <div>
              <label htmlFor="f-representationCountry" className="block text-base font-semibold text-navy">
                {rep.country.label}
              </label>
              <div className="mt-2">
                <Combobox
                  id="f-representationCountry"
                  dataField="representationCountry"
                  testId="field-representationCountry"
                  value={values.representationCountry}
                  onChange={(code) => set('representationCountry', code)}
                  options={countryOptions}
                  placeholder={rep.country.placeholder}
                  invalid={!!countryError}
                  describedBy={describedBy(!!countryError && 'f-representationCountry-error')}
                  noResultsText={d.combobox.noResults}
                  listLabel={rep.country.label}
                  toggleLabel={d.combobox.toggle}
                  leading={(o) => (o ? <Flag code={o.value} /> : null)}
                  renderOption={(o) => (
                    <>
                      <Flag code={o.value} className="text-xl" />
                      <span>{o.label}</span>
                    </>
                  )}
                />
              </div>
              <FieldError id="f-representationCountry-error">{countryError}</FieldError>
            </div>
            <TextField
              id="f-representationCity"
              name="representationCity"
              label={rep.city.label}
              placeholder={rep.city.placeholder}
              value={values.representationCity}
              onChange={(v) => set('representationCity', v)}
              error={err('representationCity')}
              maxLength={100}
            />
            <TextAreaField
              id="f-representationMotivation"
              name="representationMotivation"
              label={rep.motivation.label}
              placeholder={rep.motivation.placeholder}
              value={values.representationMotivation}
              onChange={(v) => set('representationMotivation', v)}
              error={err('representationMotivation')}
              maxLength={1500}
            />
            <TextAreaField
              id="f-representationExperience"
              name="representationExperience"
              label={rep.experience.label}
              hint={rep.experience.hint}
              placeholder={rep.experience.placeholder}
              value={values.representationExperience}
              onChange={(v) => set('representationExperience', v)}
              error={err('representationExperience')}
              maxLength={1500}
            />
            <TextAreaField
              id="f-representationContribution"
              name="representationContribution"
              label={rep.contribution.label}
              placeholder={rep.contribution.placeholder}
              value={values.representationContribution}
              onChange={(v) => set('representationContribution', v)}
              error={err('representationContribution')}
              maxLength={1500}
            />
          </div>
        ) : null}
      </section>
    </div>
  );
}

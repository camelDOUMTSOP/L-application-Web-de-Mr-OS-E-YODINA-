import { useDict } from '../../../i18n';
import { Combobox } from '../../../components/forms/Combobox';
import { FieldError, Hint, TextField, describedBy, inputBase, inputBorder } from '../../../components/forms/fields';
import { Flag, useFlagPolyfill } from '../../../components/forms/flags';
import { useCountries } from '../countries';
import type { StepProps } from './types';

export function StepPersonal({ values, set, err }: StepProps) {
  const d = useDict().form;
  const f = d.fields;
  const { byCode, countryOptions, dialOptions } = useCountries();
  useFlagPolyfill();

  const phoneError = err('whatsapp');
  const dial = byCode.get(values.whatsappCountry)?.dial;

  return (
    <div className="grid gap-6">
      <TextField
        id="f-fullName"
        name="fullName"
        label={f.fullName.label}
        placeholder={f.fullName.placeholder}
        value={values.fullName}
        onChange={(v) => set('fullName', v)}
        error={err('fullName')}
        autoComplete="name"
        maxLength={120}
      />
      <TextField
        id="f-email"
        name="email"
        type="email"
        inputMode="email"
        label={f.email.label}
        hint={f.email.hint}
        placeholder={f.email.placeholder}
        value={values.email}
        onChange={(v) => set('email', v)}
        error={err('email')}
        autoComplete="email"
        maxLength={254}
      />
      <div>
        <label htmlFor="f-country" className="block text-base font-semibold text-navy">
          {f.country.label}
        </label>
        <Hint id="f-country-hint">{f.country.hint}</Hint>
        <div className="mt-2">
          <Combobox
            id="f-country"
            dataField="country"
            testId="field-country"
            value={values.country}
            onChange={(code) => {
              set('country', code);
              if (!values.whatsappCountryTouched) set('whatsappCountry', code);
            }}
            options={countryOptions}
            placeholder={f.country.placeholder}
            invalid={!!err('country')}
            describedBy={describedBy('f-country-hint', !!err('country') && 'f-country-error')}
            noResultsText={d.combobox.noResults}
            listLabel={f.country.label}
            toggleLabel={d.combobox.toggle}
            leading={(o) => (o ? <Flag code={o.value} /> : null)}
            renderOption={(o) => (
              <>
                <Flag code={o.value} className="text-xl" />
                <span>{o.label}</span>
              </>
            )}
            autoComplete="country-name"
          />
        </div>
        <FieldError id="f-country-error">{err('country')}</FieldError>
      </div>
      <TextField
        id="f-city"
        name="city"
        label={f.city.label}
        placeholder={f.city.placeholder}
        value={values.city}
        onChange={(v) => set('city', v)}
        error={err('city')}
        autoComplete="address-level2"
        maxLength={100}
      />
      <div>
        <label htmlFor="f-whatsapp" className="block text-base font-semibold text-navy">
          {f.whatsapp.label}
        </label>
        <Hint id="f-whatsapp-hint">{f.whatsapp.hint}</Hint>
        <div className="mt-2 flex gap-2">
          <Combobox
            id="f-whatsappCountry"
            testId="field-whatsappCountry"
            value={values.whatsappCountry}
            onChange={(code) => {
              set('whatsappCountry', code);
              set('whatsappCountryTouched', true);
            }}
            options={dialOptions}
            ariaLabel={f.whatsapp.codeLabel}
            placeholder={f.whatsapp.codePlaceholder}
            invalid={!!phoneError}
            noResultsText={d.combobox.noResults}
            listLabel={f.whatsapp.codeLabel}
            toggleLabel={d.combobox.toggle}
            displayValue={() => (dial ? `+${dial}` : '')}
            leading={(o) => (o ? <Flag code={o.value} /> : null)}
            renderOption={(o) => {
              const c = byCode.get(o.value);
              return (
                <>
                  <Flag code={o.value} className="text-xl" />
                  <span className="min-w-0 flex-1">{o.label}</span>
                  <span className="shrink-0 font-semibold tabular-nums text-navy">+{c?.dial}</span>
                </>
              );
            }}
            className="w-[8.75rem] shrink-0 sm:w-40"
            listClassName="!right-auto w-[min(21rem,calc(100vw-3.5rem))]"
            inputClassName="pr-8"
          />
          <input
            id="f-whatsapp"
            name="whatsapp"
            data-field="whatsapp"
            data-testid="field-whatsapp"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            value={values.whatsappNational}
            placeholder={f.whatsapp.placeholder}
            maxLength={30}
            aria-describedby={describedBy('f-whatsapp-hint', !!phoneError && 'f-whatsapp-error')}
            aria-invalid={phoneError ? true : undefined}
            onChange={(e) => set('whatsappNational', e.target.value)}
            className={`${inputBase} min-w-0 flex-1 ${inputBorder(!!phoneError)}`}
          />
        </div>
        <FieldError id="f-whatsapp-error">{phoneError}</FieldError>
      </div>
    </div>
  );
}

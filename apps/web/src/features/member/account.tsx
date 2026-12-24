import { useState, type FormEvent } from 'react';
import { useLocation } from 'react-router';
import { Printer } from 'lucide-react';
import {
  LOCALES, PROFESSIONS, PROGRAMS, WEEKLY_AVAILABILITIES, fieldErrors, memberProfileSchema,
  type FieldErrorCode, type MemberMe, type MemberMessage, type MemberPayments, type RepresentativeSpace,
} from '@yodina/shared';
import { format, localePath, useDict, useLocale } from '../../i18n';
import { Button, ButtonLink, buttonClass } from '../../components/ui/Button';
import { Field, TextAreaField, TextField, inputBase, inputBorder } from '../../components/forms/fields';
import { Combobox } from '../../components/forms/Combobox';
import { formatAmount } from '../../lib/useOffer';
import { useCountries } from '../registration/countries';
import { NameField } from './community';
import { Empty, FeedbackText, Loaded, card, day, dayTime, memberSend, monthName, plainDay, useAction, useFieldText, useLoad, useMember, useText } from './core';

const Check = ({ checked, onChange, children, name }: { checked: boolean; onChange: (v: boolean) => void; children: string; name: string }) => (
  <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5 leading-relaxed">
    <input type="checkbox" className="mt-0.5 size-6 shrink-0 accent-navy" checked={checked} onChange={(e) => onChange(e.target.checked)} data-testid={`profile-${name}`} />
    <span>{children}</span>
  </label>
);

export function Profile() {
  const t = useText();
  const p = t.profile;
  const d = useDict();
  const locale = useLocale();
  const { me, setMe, onSignedOut } = useMember();
  const { countryOptions } = useCountries();
  const [v, setV] = useState({ ...me.profile, professionOther: me.profile.professionOther ?? '', displayName: me.profile.displayName ?? '', bio: me.profile.bio ?? '' });
  const { busy, feedback, setFeedback, fields, run } = useAction();
  const account = useAction();
  const [local, setLocal] = useState<Partial<Record<string, FieldErrorCode>>>({});
  const err = useFieldText({ ...fields, ...local }, { city: [1, 100], professionOther: [1, 100], twelveMonthGoal: [10, 2000], displayName: [1, 40], bio: [0, 300] });
  const set = <K extends keyof typeof v>(k: K, value: (typeof v)[K]) => setV((x) => ({ ...x, [k]: value }));
  const options = d.form.options;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = memberProfileSchema.safeParse(v);
    if (!parsed.success) {
      const errors = fieldErrors(parsed.error, v);
      setLocal(errors);
      setFeedback({ ok: false, text: p.fix });
      document.querySelector<HTMLElement>(`[data-field="${Object.keys(errors)[0]}"]`)?.focus();
      return;
    }
    setLocal({});
    void run(async () => setMe(await memberSend<MemberMe>('/profile', v, 'PATCH')), t.saved);
  };

  const select = (k: 'profession' | 'weeklyAvailability' | 'locale', label: string, values: readonly string[], names: Record<string, string>) => (
    <Field id={`m-${k}`} label={label} error={err(k)}>
      {(a) => (
        <select {...a} data-field={k} className={`${inputBase} ${inputBorder()}`} value={v[k]} onChange={(e) => setV((x) => ({ ...x, [k]: e.target.value }))}>
          {values.map((o) => <option key={o} value={o}>{names[o]}</option>)}
        </select>
      )}
    </Field>
  );

  return (
    <div className="grid gap-6">
      <section className={card}>
        <h2 className="text-2xl font-semibold">{p.identity}</h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-3">
          {[[p.name, me.fullName], [p.email, me.email], [p.since, day(me.createdAt, locale)]].map(([k, value]) => (
            <div key={k}><dt className="text-sm text-ink-soft">{k}</dt><dd className="break-words font-semibold text-navy">{value}</dd></div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-ink-soft">{p.identityHelp}</p>
      </section>

      <form onSubmit={submit} noValidate className="grid gap-6">
        <section className={`${card} grid gap-5`}>
          <h2 className="text-2xl font-semibold">{p.contact}</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="m-country" className="mb-2 block font-semibold text-navy">{d.form.fields.country.label}</label>
              <Combobox id="m-country" dataField="country" value={v.country} onChange={(c) => set('country', c)} options={countryOptions} noResultsText={d.form.combobox.noResults} listLabel={d.form.fields.country.label} toggleLabel={d.form.combobox.toggle} invalid={!!err('country')} />
            </div>
            <TextField id="m-city" name="city" label={d.form.fields.city.label} value={v.city} onChange={(x) => set('city', x)} error={err('city')} maxLength={100} autoComplete="address-level2" />
            <TextField id="m-whatsapp" name="whatsapp" type="tel" inputMode="tel" label={p.whatsapp} hint={p.whatsappHint} value={v.whatsapp} onChange={(x) => set('whatsapp', x)} error={err('whatsapp')} maxLength={25} autoComplete="tel" />
            {select('locale', p.locale, LOCALES, { fr: 'Français', en: 'English' })}
          </div>
          {select('profession', d.form.fields.profession.legend, PROFESSIONS, options.profession)}
          {v.profession === 'other' ? <TextField id="m-professionOther" name="professionOther" label={d.form.fields.professionOther.label} value={v.professionOther} onChange={(x) => set('professionOther', x)} error={err('professionOther')} maxLength={100} /> : null}
          {select('weeklyAvailability', d.form.fields.weeklyAvailability.legend, WEEKLY_AVAILABILITIES, options.weeklyAvailability)}
          <TextAreaField id="m-goal" name="twelveMonthGoal" label={p.goal} value={v.twelveMonthGoal} onChange={(x) => set('twelveMonthGoal', x)} error={err('twelveMonthGoal')} maxLength={2000} />
          <fieldset data-field="programs" tabIndex={-1}>
            <legend className="font-semibold text-navy">{p.programs}</legend>
            {PROGRAMS.map((x) => (
              <Check key={x} name={x} checked={v.programs.includes(x)} onChange={(on) => set('programs', on ? [...v.programs, x] : v.programs.filter((y) => y !== x))}>{d.form.programs[x].title}</Check>
            ))}
            {err('programs') ? <p className="text-sm font-medium text-crimson">{d.form.errors.requiredChoice}</p> : null}
          </fieldset>
          <div>
            <Check name="marketing" checked={v.marketingConsent} onChange={(x) => set('marketingConsent', x)}>{p.marketing}</Check>
            <p className="text-sm text-ink-soft">{p.marketingHint}</p>
          </div>
        </section>

        <section className={`${card} grid gap-5`}>
          <div>
            <h2 className="text-2xl font-semibold">{p.privacy}</h2>
            <p className="mt-2 text-ink-soft">{p.privacyHelp}</p>
          </div>
          <NameField value={v.displayName} onChange={(x) => set('displayName', x)} error={err('displayName')} />
          <TextAreaField id="m-bio" name="bio" label={p.bio} optionalText={d.form.common.optional} value={v.bio} onChange={(x) => set('bio', x)} error={err('bio')} maxLength={300} rows={3} />
          <div>
            <Check name="directory" checked={v.directoryVisible} onChange={(x) => set('directoryVisible', x)}>{p.directory}</Check>
            {v.directoryVisible ? <Check name="shareWhatsapp" checked={v.shareWhatsapp} onChange={(x) => set('shareWhatsapp', x)}>{p.shareWhatsapp}</Check> : null}
          </div>
        </section>
        <div>
          <Button type="submit" size="lg" disabled={busy} data-testid="profile-save">{p.save}</Button>
          <FeedbackText feedback={feedback} />
        </div>
      </form>

      <section className={card}>
        <h2 className="text-2xl font-semibold">{p.account}</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button type="button" variant="outline" disabled={account.busy} onClick={() => void account.run(async () => { await memberSend('/logout-all'); onSignedOut(); })}>{p.logoutAll}</Button>
          <ButtonLink to={localePath(locale, 'member/messages')} state={{ subject: p.deleteSubject, message: p.deleteMessage }} variant="ghost">{p.delete}</ButtonLink>
        </div>
        <FeedbackText feedback={account.feedback} />
      </section>
    </div>
  );
}

export function Messages() {
  const t = useText().messages;
  const locale = useLocale();
  // Message prérempli (demande de suppression), que le membre relit avant l'envoi.
  const draft = useLocation().state as { subject?: string; message?: string } | null;
  const state = useLoad<{ items: MemberMessage[] }>('/messages');
  const [subject, setSubject] = useState(draft?.subject ?? '');
  const [message, setMessage] = useState(draft?.message ?? '');
  const { busy, feedback, fields, run } = useAction();
  const err = useFieldText(fields, { subject: [3, 150], message: [10, 3000] });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      state.setData(await memberSend<{ items: MemberMessage[] }>('/messages', { subject, message }));
      setSubject('');
      setMessage('');
    }, t.sent);
  };
  return (
    <>
      <form onSubmit={submit} noValidate className={`${card} grid gap-5`}>
        <p className="text-ink-soft">{t.intro}</p>
        <TextField id="mm-subject" name="subject" label={t.subject} value={subject} onChange={setSubject} error={err('subject')} maxLength={150} testId="message-subject" />
        <TextAreaField id="mm-message" name="message" label={t.message} value={message} onChange={setMessage} error={err('message')} maxLength={3000} testId="message-text" />
        <div>
          <Button type="submit" disabled={busy} data-testid="message-send">{t.send}</Button>
          <FeedbackText feedback={feedback} />
        </div>
      </form>
      <Loaded state={state}>
        {(d) => d.items.length === 0 ? null : (
          <>
            <h2 className="mb-4 mt-8 text-2xl font-semibold">{t.list}</h2>
            <ul className="grid gap-5" data-testid="messages">
              {d.items.map((m) => (
                <li key={m.id} className={card}>
                  <h3 className="text-lg font-semibold">{m.subject}</h3>
                  <p className="text-sm text-ink-soft">{dayTime(m.createdAt, locale)}</p>
                  <p className="mt-2 whitespace-pre-line break-words">{m.message}</p>
                  {m.reply ? (
                    <div className="mt-4 rounded-xl bg-mist p-4">
                      <p className="font-semibold text-navy">{t.reply}{m.repliedAt ? <span className="text-sm font-normal text-ink-soft"> · {dayTime(m.repliedAt, locale)}</span> : null}</p>
                      <p className="mt-1 whitespace-pre-line break-words">{m.reply}</p>
                    </div>
                  ) : <p className="mt-3 text-sm font-semibold text-ink-soft">{t.waiting}</p>}
                </li>
              ))}
            </ul>
          </>
        )}
      </Loaded>
    </>
  );
}

export function Payments() {
  const t = useText().payments;
  const locale = useLocale();
  const { me } = useMember();
  return (
    <Loaded state={useLoad<MemberPayments>('/payments')}>
      {(d) => (
        <>
          <p className="mb-5 text-ink-soft">{t.free}</p>
          {d.paymentUrl ? <a href={d.paymentUrl} className={`${buttonClass('gold', 'lg')} mb-5`}>{t.pay}</a> : null}
          {d.items.length === 0 ? <Empty>{t.empty}</Empty> : (
            <>
              <ul className="grid gap-5">
                {d.items.map((r) => (
                  <li key={r.receiptNumber} className={card} data-testid="receipt">
                    <h2 className="text-xl font-semibold">{format(t.receipt, { number: r.receiptNumber })}</h2>
                    <p className="text-ink-soft">{day(r.paidAt, locale)} · {me.fullName} · {me.memberCode}</p>
                    <p className="mt-1">{format(t.item, { n: r.installment })}</p>
                    {r.refunded ? <p className="mt-1 font-semibold text-crimson">{t.refunded}</p> : null}
                    <dl className="mt-3 max-w-sm">
                      {([[t.amount, r.amountMinor], [t.fee, r.feeMinor], [t.total, r.chargedMinor]] as const).map(([k, m]) => (
                        <div key={k} className="flex justify-between border-t border-line py-2 last:font-bold"><dt>{k}</dt><dd>{formatAmount(m, r.currency, locale)}</dd></div>
                      ))}
                    </dl>
                  </li>
                ))}
              </ul>
              <Button type="button" variant="outline" className="mt-5 print:hidden" onClick={() => window.print()}><Printer className="size-4" aria-hidden="true" />{t.print}</Button>
            </>
          )}
        </>
      )}
    </Loaded>
  );
}

export function Representative() {
  const t = useText().representative;
  const { me } = useMember();
  return me.isRepresentative ? <RepresentativeBoard /> : <Empty>{t.none}</Empty>;
}
function RepresentativeBoard() {
  const t = useText().representative;
  const locale = useLocale();
  const { byCode } = useCountries();
  const state = useLoad<RepresentativeSpace>('/representative');
  const optional = useDict().form.common.optional;
  const current = new Date().toISOString().slice(0, 7);
  const [f, setF] = useState({ month: current, activities: '', participants: '', needs: '' });
  const { busy, feedback, fields, run } = useAction();
  const err = useFieldText(fields, { activities: [10, 3000], needs: [0, 1500], participants: [0, 100_000] });
  const months = Array.from({ length: 12 }, (_, i) => {
    const m = new Date(`${current}-01T00:00:00Z`);
    m.setUTCMonth(m.getUTCMonth() - i);
    return m.toISOString().slice(0, 7);
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(
      async () => {
        state.setData(await memberSend<RepresentativeSpace>('/representative/reports', { ...f, participants: /^\d+$/.test(f.participants) ? Number(f.participants) : null }));
        setF({ month: current, activities: '', participants: '', needs: '' });
      },
      t.sent,
      (x) => (x.status === 409 ? t.locked : null),
    );
  };
  return (
    <Loaded state={state}>
      {(d) => (
        <div className="grid gap-6">
          <section className="rounded-[var(--radius-card)] bg-navy p-6 text-white">
            <h2 className="text-lg font-semibold text-gold">{t.territory}</h2>
            <p className="font-display text-2xl font-semibold">{d.city ? `${d.city}, ` : ''}{byCode.get(d.country)?.name ?? d.country}</p>
            <p className="mt-1 text-white/85">{format(t.mandate, { start: plainDay(d.startsOn, locale), end: plainDay(d.endsOn, locale) })}</p>
            <p className="mt-4"><span className="font-display text-4xl font-semibold" data-testid="territory-count">{d.membersInTerritory}</span> {t.members}</p>
            <p className="mt-1 text-sm text-white/85">{t.membersHelp}</p>
          </section>
          <form onSubmit={submit} noValidate className={`${card} grid gap-5`}>
            <div><h2 className="text-2xl font-semibold">{t.report}</h2><p className="mt-1 text-ink-soft">{t.reportHelp}</p></div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="r-month" label={t.month} error={err('month')}>
                {(a) => <select {...a} className={`${inputBase} ${inputBorder()}`} value={f.month} onChange={(e) => setF({ ...f, month: e.target.value })}>{months.map((m) => <option key={m} value={m}>{monthName(m, locale)}</option>)}</select>}
              </Field>
              <TextField id="r-participants" name="participants" inputMode="numeric" label={t.participants} value={f.participants} onChange={(x) => setF({ ...f, participants: x })} error={err('participants')} maxLength={6} testId="report-participants" />
            </div>
            <TextAreaField id="r-activities" name="activities" label={t.activities} value={f.activities} onChange={(x) => setF({ ...f, activities: x })} error={err('activities')} maxLength={3000} testId="report-activities" />
            <TextAreaField id="r-needs" name="needs" label={t.needs} optionalText={optional} value={f.needs} onChange={(x) => setF({ ...f, needs: x })} error={err('needs')} maxLength={1500} rows={3} />
            <div><Button type="submit" disabled={busy} data-testid="report-send">{t.send}</Button><FeedbackText feedback={feedback} /></div>
          </form>
          {d.reports.length ? (
            <section className={card}>
              <h2 className="text-2xl font-semibold">{t.list}</h2>
              <ul className="mt-2 divide-y divide-line" data-testid="reports">
                {d.reports.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <span className="font-semibold text-navy">{monthName(r.month, locale)}</span>
                    {r.reviewedAt ? <span className="font-semibold text-emerald-700">{t.read}</span> : (
                      <span className="flex items-center gap-3 text-ink-soft">{t.unread}
                        <Button type="button" variant="outline" onClick={() => { setF({ month: r.month, activities: r.activities, participants: String(r.participants), needs: r.needs ?? '' }); document.getElementById('r-activities')?.focus(); }}>{t.edit}</Button>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </Loaded>
  );
}


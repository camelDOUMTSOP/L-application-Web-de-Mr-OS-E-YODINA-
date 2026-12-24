import { useMemo, useState, type FormEvent } from 'react';
import { BadgeCheck, Flag as FlagIcon, MessageCircle, Reply, Trash2 } from 'lucide-react';
import type { CommunityPost, DirectoryEntry, MemberMe } from '@yodina/shared';
import { format, localePath, useDict, useLocale } from '../../i18n';
import { Button, ButtonLink, buttonClass } from '../../components/ui/Button';
import { TextAreaField, TextField, inputBase, inputBorder } from '../../components/forms/fields';
import { useCountries } from '../registration/countries';
import { Empty, FeedbackText, Loaded, card, dayTime, memberGet, memberSend, useAction, useFieldText, useLoad, useMember, useText, waLink } from './core';

/** Règles à accepter avant d'accéder aux discussions et au réseau. */
function Gate({ children }: { children: React.ReactNode }) {
  const t = useText().community;
  const locale = useLocale();
  const { me, setMe } = useMember();
  const [name, setName] = useState(me.profile.displayName ?? '');
  const [accepted, setAccepted] = useState(false);
  const { busy, feedback, fields, run } = useAction();
  const err = useFieldText(fields, { displayName: [2, 40] });
  if (me.community === 'open') return <>{children}</>;
  if (me.community !== 'needs_rules') {
    return (
      <div className={card} data-testid="community-closed">
        <p>{me.community === 'blocked' ? t.blocked : t.needsApproval}</p>
        {me.community === 'blocked' ? <ButtonLink to={localePath(locale, 'member/messages')} variant="outline" className="mt-4">{t.reply}</ButtonLink> : null}
      </div>
    );
  }
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => setMe(await memberSend<MemberMe>('/community/join', { displayName: name, rulesAccepted: accepted })));
  };
  return (
    <form onSubmit={submit} noValidate className={`${card} max-w-2xl`} data-testid="community-rules">
      <h2 className="text-2xl font-semibold">{t.rulesTitle}</h2>
      <ul className="my-5 grid list-disc gap-2 pl-5 leading-relaxed">{t.rules.map((r) => <li key={r}>{r}</li>)}</ul>
      <NameField value={name} onChange={setName} error={err('displayName')} />
      <label className="mt-5 flex min-h-11 cursor-pointer items-center gap-3 font-semibold text-navy">
        <input type="checkbox" className="size-6 shrink-0 accent-navy" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} data-testid="rules-accept" />
        {t.accept}
      </label>
      {fields.rulesAccepted ? <MustAccept /> : null}
      <Button type="submit" size="lg" className="mt-4" disabled={busy} data-testid="rules-enter">{t.enter}</Button>
      <FeedbackText feedback={feedback} />
    </form>
  );
}
const MustAccept = () => <p className="text-sm font-medium text-crimson">{useDict().form.errors.must_accept}</p>;

export function NameField({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  const t = useText().profile;
  return <TextField id="m-displayName" name="displayName" label={t.displayName} hint={t.displayNameHint} value={value} onChange={onChange} error={error} maxLength={40} autoComplete="nickname" />;
}

const RepBadge = () => (
  <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-0.5 text-xs font-bold text-navy-900">
    <BadgeCheck className="size-3.5" aria-hidden="true" />
    {useText().community.rep}
  </span>
);

function Composer({ parentId, onDone, onCancel }: { parentId: string | null; onDone: () => Promise<void>; onCancel?: () => void }) {
  const t = useText().community;
  const [body, setBody] = useState('');
  const { busy, feedback, fields, run } = useAction();
  const err = useFieldText(fields, { body: [2, 2000] });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      await memberSend('/community/posts', { body, parentId });
      setBody('');
      await onDone();
    });
  };
  return (
    <form onSubmit={submit} noValidate>
      <TextAreaField id={`post-${parentId ?? 'new'}`} name="body" label={parentId ? t.replyLabel : t.new} hint={parentId ? undefined : t.visible} placeholder={parentId ? undefined : t.placeholder} value={body} onChange={setBody} error={err('body')} rows={3} maxLength={2000} testId={parentId ? 'reply-body' : 'post-body'} />
      <div className="mt-3 flex flex-wrap gap-3">
        <Button type="submit" disabled={busy} data-testid={parentId ? 'reply-send' : 'post-send'}>{t.publish}</Button>
        {onCancel ? <Button type="button" variant="ghost" onClick={onCancel}>{t.cancel}</Button> : null}
      </div>
      <FeedbackText feedback={feedback} />
    </form>
  );
}

function Post({ p, countryName, onChanged, onReply }: { p: CommunityPost; countryName: (code: string) => string; onChanged: () => Promise<void>; onReply?: () => void }) {
  const t = useText().community;
  const locale = useLocale();
  const { busy, feedback, run } = useAction();
  const small = 'inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-sky-700 hover:underline';
  return (
    <article data-testid="post">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-semibold text-navy">{p.author}</span>
        {p.mine ? <span className="text-sm text-ink-soft">({t.you})</span> : null}
        {p.isRepresentative ? <RepBadge /> : null}
        <span className="text-sm text-ink-soft">{countryName(p.country)} · {dayTime(p.createdAt, locale)}</span>
      </p>
      <p className="mt-2 whitespace-pre-line break-words leading-relaxed">{p.body}</p>
      <div className="-ml-2 mt-1 flex flex-wrap gap-2">
        {onReply ? <button type="button" className={small} onClick={onReply} data-testid="post-reply"><Reply className="size-4" aria-hidden="true" />{t.reply}</button> : null}
        {p.mine ? (
          <button type="button" disabled={busy} className={small} onClick={() => { if (window.confirm(t.deleteConfirm)) void run(async () => { await memberSend(`/community/posts/${p.id}/delete`); await onChanged(); }); }}>
            <Trash2 className="size-4" aria-hidden="true" />{t.delete}
          </button>
        ) : (
          <button type="button" disabled={busy} className={small} onClick={() => void run(async () => { await memberSend(`/community/posts/${p.id}/report`); }, t.reported)} data-testid="post-report">
            <FlagIcon className="size-4" aria-hidden="true" />{t.report}
          </button>
        )}
      </div>
      <FeedbackText feedback={feedback} />
    </article>
  );
}

type Threads = { items: CommunityPost[]; more: boolean };

export function Community() {
  return <Gate><Board /></Gate>;
}
function Board() {
  const t = useText().community;
  const state = useLoad<Threads>('/community/posts');
  const { byCode } = useCountries();
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const { busy, feedback, run } = useAction();
  const countryName = (code: string) => byCode.get(code)?.name ?? code;
  const refresh = async () => {
    setReplyTo(null);
    await state.load();
  };
  return (
    <>
      <p className="mb-5 text-ink-soft">{t.intro}</p>
      <div className={`${card} mb-6`}><Composer parentId={null} onDone={refresh} /></div>
      <Loaded state={state}>
        {(d) => (
          <>
            {d.items.length === 0 ? <Empty>{t.empty}</Empty> : null}
            <ul className="grid gap-5" data-testid="threads">
              {d.items.map((p) => (
                <li key={p.id} className={card}>
                  <Post p={p} countryName={countryName} onChanged={refresh} onReply={() => setReplyTo(p.id)} />
                  {p.replies.length ? (
                    <ul className="mt-3 grid gap-4 border-l-4 border-line pl-4">
                      {p.replies.map((r) => <li key={r.id}><Post p={r} countryName={countryName} onChanged={refresh} /></li>)}
                    </ul>
                  ) : null}
                  {replyTo === p.id ? <div className="mt-4"><Composer parentId={p.id} onDone={refresh} onCancel={() => setReplyTo(null)} /></div> : null}
                </li>
              ))}
            </ul>
            {d.more ? (
              <Button type="button" variant="outline" className="mt-5" disabled={busy} onClick={() => void run(async () => {
                const next = await memberGet<Threads>(`/community/posts?before=${encodeURIComponent(d.items.at(-1)!.createdAt)}`);
                state.setData({ items: [...d.items, ...next.items], more: next.more });
              })}>{t.more}</Button>
            ) : null}
            <FeedbackText feedback={feedback} />
          </>
        )}
      </Loaded>
    </>
  );
}

export function Network() {
  return <Gate><Directory /></Gate>;
}
function Directory() {
  const t = useText().network;
  const locale = useLocale();
  const state = useLoad<{ items: DirectoryEntry[] }>('/directory');
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-ink-soft">{t.intro}</p>
        <ButtonLink to={localePath(locale, 'member/profile')} variant="outline">{t.appear}</ButtonLink>
      </div>
      <Loaded state={state}>{(d) => <DirectoryList items={d.items} />}</Loaded>
    </>
  );
}
function DirectoryList({ items }: { items: DirectoryEntry[] }) {
  const t = useText();
  const d = useDict();
  const { byCode } = useCountries();
  const [country, setCountry] = useState('');
  const locale = useLocale();
  const name = (code: string) => byCode.get(code)?.name ?? code;
  const countries = useMemo(() => [...new Set(items.map((i) => i.country))].map((c) => ({ code: c, name: byCode.get(c)?.name ?? c })).sort((a, b) => a.name.localeCompare(b.name, locale)), [items, byCode, locale]);
  if (items.length === 0) return <Empty>{t.network.empty}</Empty>;
  const shown = items.filter((i) => !country || i.country === country);
  return (
    <>
      <label className="block max-w-sm font-semibold text-navy">
        {t.network.country}
        <select className={`${inputBase} ${inputBorder()} mt-2 font-normal`} value={country} onChange={(e) => setCountry(e.target.value)}>
          <option value="">{t.network.all}</option>
          {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
        </select>
      </label>
      <p role="status" className="my-4 text-sm text-ink-soft">{format(t.network.count, { count: shown.length })}</p>
      <ul className="grid gap-5 sm:grid-cols-2" data-testid="directory">
        {shown.map((m, i) => (
          <li key={`${m.displayName}-${i}`} className={card}>
            <h2 className="text-xl font-semibold">{m.displayName}</h2>
            {m.isRepresentative ? <p className="mt-1"><RepBadge /></p> : null}
            <p className="mt-1 text-ink-soft">{m.city}, {name(m.country)}</p>
            <p className="text-ink-soft">{d.form.options.profession[m.profession]}</p>
            {m.bio ? <p className="mt-3 whitespace-pre-line break-words">{m.bio}</p> : null}
            {m.whatsapp ? (
              <a href={waLink(m.whatsapp)} target="_blank" rel="noopener noreferrer" className={`${buttonClass('success')} mt-4`}>
                <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
                {t.network.whatsapp}
                <span className="sr-only"> {m.displayName} {t.newTab}</span>
              </a>
            ) : null}
          </li>
        ))}
      </ul>
    </>
  );
}

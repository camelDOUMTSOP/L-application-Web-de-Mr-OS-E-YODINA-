import { useState } from 'react';
import { CalendarPlus, CircleCheck, ExternalLink, MapPin } from 'lucide-react';
import { PROGRAMS, type MemberContent, type Program } from '@yodina/shared';
import { format, localePath, useDict, useLocale } from '../../i18n';
import { Button, ButtonLink, buttonClass } from '../../components/ui/Button';
import { inputBase, inputBorder } from '../../components/forms/fields';
import { Empty, FeedbackText, Loaded, card, dayTime, langOf, memberSend, pick, useAction, useLoad, useText } from './core';

type Items = { items: MemberContent[] };
export const useContents = () => useLoad<Items>('/contents');
export const isOver = (e: MemberContent) => (e.endsAt ?? e.startsAt ?? '') < new Date().toISOString();

function External({ href, children }: { href: string; children: string }) {
  const t = useText();
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={buttonClass('outline')}>
      <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
      {children}
      <span className="sr-only"> {t.newTab}</span>
    </a>
  );
}

function Body({ c }: { c: MemberContent }) {
  const t = useText();
  const locale = useLocale();
  return (
    <>
      <p lang={langOf(locale, c.bodyEn)} className="mt-2 whitespace-pre-line break-words leading-relaxed">{pick(locale, c.bodyFr, c.bodyEn)}</p>
      {locale === 'en' && !c.bodyEn ? <p className="mt-2 text-sm text-ink-soft">{t.content.frenchOnly}</p> : null}
    </>
  );
}
function Title({ c }: { c: MemberContent }) {
  const d = useDict();
  const locale = useLocale();
  return (
    <>
      {c.program ? <p className="text-sm font-semibold text-sky-700">{d.form.programs[c.program].title}</p> : null}
      <h2 lang={langOf(locale, c.titleEn)} className="text-xl font-semibold">{pick(locale, c.titleFr, c.titleEn)}</h2>
    </>
  );
}

/** Filtre par accompagnement, affiché seulement s'il est utile. */
function useTopic(items: MemberContent[]) {
  const [topic, setTopic] = useState<Program | ''>('');
  const t = useText();
  const d = useDict();
  const present = PROGRAMS.filter((p) => items.some((c) => c.program === p));
  const filter =
    present.length > 1 ? (
      <label className="mb-5 block max-w-sm font-semibold text-navy">
        {t.content.filter}
        <select className={`${inputBase} ${inputBorder()} mt-2 font-normal`} value={topic} onChange={(e) => setTopic(PROGRAMS.find((p) => p === e.target.value) ?? '')}>
          <option value="">{t.content.all}</option>
          {present.map((p) => (
            <option key={p} value={p}>{d.form.programs[p].title}</option>
          ))}
        </select>
      </label>
    ) : null;
  return { filter, shown: items.filter((c) => !topic || c.program === topic) };
}

function Training({ c, onChange }: { c: MemberContent; onChange: (d: Items) => void }) {
  const t = useText();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const { busy, feedback, run } = useAction();
  const done = c.lessons.filter((l) => c.lessonsDone.includes(l.id)).length;
  return (
    <li className={card} data-testid="training">
      <Title c={c} />
      <Body c={c} />
      {c.participation ? (
        <div className="mt-4">
          <progress className="h-2.5 w-full accent-emerald-700" value={done} max={c.lessons.length} aria-label={format(t.content.lessons, { done, total: c.lessons.length })} />
        </div>
      ) : null}
      <p className="mt-2 text-sm font-semibold text-ink-soft">{format(t.content.lessons, { done, total: c.lessons.length })}</p>
      {c.participation === 'completed' ? (
        <p className="mt-2 flex items-center gap-2 font-semibold text-emerald-700" data-testid="training-completed">
          <CircleCheck className="size-5" aria-hidden="true" />
          {t.content.completed}
        </p>
      ) : null}
      <Button type="button" variant={open ? 'outline' : 'primary'} className="mt-4" aria-expanded={open} onClick={() => setOpen(!open)} data-testid="training-open">
        {open ? t.content.close : t.content.open}
      </Button>
      {open ? (
        <ol className="mt-5 grid gap-4">
          {c.lessons.map((l, i) => {
            const text = l.textFr || l.textEn ? pick(locale, l.textFr ?? l.textEn ?? '', l.textEn) : null;
            return (
              <li key={l.id} className="rounded-xl border border-line p-4">
                <h3 className="text-lg font-semibold" lang={langOf(locale, l.titleEn)}>{i + 1}. {pick(locale, l.titleFr, l.titleEn)}</h3>
                {text ? <p className="mt-2 whitespace-pre-line break-words leading-relaxed">{text}</p> : null}
                {l.url ? <div className="mt-3"><External href={l.url}>{t.content.openLesson}</External></div> : null}
                <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 font-semibold text-navy">
                  <input
                    type="checkbox"
                    className="size-6 shrink-0 accent-emerald-700"
                    checked={c.lessonsDone.includes(l.id)}
                    disabled={busy}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      void run(async () => onChange(await memberSend<Items>(`/contents/${c.id}/lessons/${l.id}`, { done: checked })));
                    }}
                    data-testid="lesson-done"
                  />
                  {t.content.done}
                </label>
              </li>
            );
          })}
        </ol>
      ) : null}
      <FeedbackText feedback={feedback} />
    </li>
  );
}

export function Trainings() {
  const state = useContents();
  return <Loaded state={state}>{(d) => <TrainingList items={d.items.filter((c) => c.kind === 'training')} onChange={state.setData} />}</Loaded>;
}
function TrainingList({ items, onChange }: { items: MemberContent[]; onChange: (d: Items) => void }) {
  const t = useText();
  const { filter, shown } = useTopic(items);
  if (items.length === 0) return <Empty>{t.content.empty}</Empty>;
  return <>{filter}<ul className="grid gap-5">{shown.map((c) => <Training key={c.id} c={c} onChange={onChange} />)}</ul></>;
}

export function Library() {
  return <Loaded state={useContents()}>{(d) => <ResourceList items={d.items.filter((c) => c.kind === 'resource')} />}</Loaded>;
}
function ResourceList({ items }: { items: MemberContent[] }) {
  const t = useText();
  const { filter, shown } = useTopic(items);
  if (items.length === 0) return <Empty>{t.content.empty}</Empty>;
  return (
    <>
      {filter}
      <ul className="grid gap-5 lg:grid-cols-2">
        {shown.map((c) => (
          <li key={c.id} className={card}>
            <Title c={c} />
            <Body c={c} />
            {c.url ? <div className="mt-4"><External href={c.url}>{t.content.openResource}</External></div> : null}
          </li>
        ))}
      </ul>
    </>
  );
}

export function NewsList({ items }: { items: MemberContent[] }) {
  const locale = useLocale();
  const t = useText();
  return (
    <ul className="grid gap-5">
      {items.map((c) => (
        <li key={c.id} className={card}>
          {c.publishedAt ? <p className="text-sm text-ink-soft">{dayTime(c.publishedAt, locale)}</p> : null}
          <Title c={c} />
          <Body c={c} />
          {c.url ? <div className="mt-4"><External href={c.url}>{t.content.openResource}</External></div> : null}
        </li>
      ))}
    </ul>
  );
}

// ——— Événements ———

const icsText = (s: string) => s.replace(/[\\;,]/g, (m) => `\\${m}`).replace(/\r?\n/g, '\\n');
const icsDate = (iso: string) => iso.replace(/[-:]|\.\d+/g, '');

/** Fichier d'agenda standard, lu par Android, iPhone, Google Agenda et Outlook. */
function downloadIcs(e: MemberContent, title: string) {
  const end = e.endsAt ?? new Date(new Date(e.startsAt!).getTime() + 3_600_000).toISOString();
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//YODINA//Espace membre//FR', 'BEGIN:VEVENT', `UID:${e.id}@yodina`, `DTSTAMP:${icsDate(new Date().toISOString())}`,
    `DTSTART:${icsDate(e.startsAt!)}`, `DTEND:${icsDate(end)}`, `SUMMARY:${icsText(title)}`, ...(e.location ? [`LOCATION:${icsText(e.location)}`] : []), ...(e.url ? [`URL:${e.url}`] : []),
    'END:VEVENT', 'END:VCALENDAR', '',
  ];
  const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'yodina.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function EventCard({ e, onChange }: { e: MemberContent; onChange: (d: Items) => void }) {
  const t = useText();
  const locale = useLocale();
  const { busy, feedback, run } = useAction();
  const start = new Date(e.startsAt!);
  const over = isOver(e);
  const participate = (registered: boolean) => void run(async () => onChange(await memberSend<Items>(`/contents/${e.id}/participation`, { registered })));
  return (
    <li className={`${card} flex gap-4 sm:gap-6`} data-testid="event">
      <div className="h-fit w-16 shrink-0 rounded-xl bg-navy py-2 text-center text-white" aria-hidden="true">
        <span className="block font-display text-2xl font-semibold leading-none">{start.getDate()}</span>
        <span className="mt-1 block text-xs font-semibold uppercase">{new Intl.DateTimeFormat(locale, { month: 'short' }).format(start)}</span>
      </div>
      <div className="min-w-0 flex-1">
        <Title c={e} />
        <p className="mt-1 font-semibold text-ink-soft">
          {dayTime(e.startsAt!, locale)}
          {e.endsAt ? ` – ${new Intl.DateTimeFormat(locale, start.toDateString() === new Date(e.endsAt).toDateString() ? { timeStyle: 'short' } : { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(e.endsAt))}` : ''}
        </p>
        {e.location ? <p className="mt-1 flex items-center gap-1.5 text-ink-soft"><MapPin className="size-4 shrink-0" aria-hidden="true" />{e.location}</p> : null}
        <Body c={e} />
        {e.participation && !over ? (
          <p className="mt-3 flex items-center gap-2 font-semibold text-emerald-700" data-testid="event-registered"><CircleCheck className="size-5" aria-hidden="true" />{t.events.registered}</p>
        ) : null}
        {!over ? (
          <div className="mt-4 flex flex-wrap gap-3">
            {!e.participation ? <Button type="button" variant="gold" disabled={busy} onClick={() => participate(true)} data-testid="event-register">{t.events.register}</Button> : null}
            {e.participation && e.url ? <External href={e.url}>{t.events.join}</External> : null}
            {e.participation ? (
              <Button type="button" variant="outline" onClick={() => downloadIcs(e, pick(locale, e.titleFr, e.titleEn))}>
                <CalendarPlus className="size-4 shrink-0" aria-hidden="true" />
                {t.events.calendar}
              </Button>
            ) : null}
            {e.participation === 'registered' ? <Button type="button" variant="ghost" disabled={busy} onClick={() => participate(false)}>{t.events.cancel}</Button> : null}
          </div>
        ) : null}
        {!e.participation && !over && !e.location ? <p className="mt-3 text-sm text-ink-soft">{t.events.linkAfter}</p> : null}
        <FeedbackText feedback={feedback} />
      </div>
    </li>
  );
}

export function Events() {
  const t = useText();
  const state = useContents();
  return (
    <Loaded state={state}>
      {(d) => {
        const events = d.items.filter((c) => c.kind === 'event').sort((a, b) => a.startsAt!.localeCompare(b.startsAt!));
        const upcoming = events.filter((e) => !isOver(e));
        const past = events.filter(isOver).reverse().slice(0, 30);
        return (
          <>
            <h2 className="mb-4 text-2xl font-semibold">{t.events.upcoming}</h2>
            {upcoming.length ? <ul className="grid gap-5">{upcoming.map((e) => <EventCard key={e.id} e={e} onChange={state.setData} />)}</ul> : <Empty>{t.events.none}</Empty>}
            <p className="mt-3 text-sm text-ink-soft">{format(t.events.localTime, { zone: Intl.DateTimeFormat().resolvedOptions().timeZone })}</p>
            {past.length ? (
              <>
                <h2 className="mb-4 mt-10 text-2xl font-semibold">{t.events.past}</h2>
                <ul className="grid gap-5">{past.map((e) => <EventCard key={e.id} e={e} onChange={state.setData} />)}</ul>
              </>
            ) : null}
          </>
        );
      }}
    </Loaded>
  );
}

export function History() {
  const t = useText();
  const locale = useLocale();
  return (
    <Loaded state={useContents()}>
      {(d) => {
        const mine = d.items.filter((c) => c.participation);
        return (
          <>
            <p className="mb-5 text-ink-soft">{t.history.intro}</p>
            {mine.length === 0 ? (
              <div className={card}>
                <p>{t.history.empty}</p>
                <ButtonLink to={localePath(locale, 'member/trainings')} className="mt-4">{t.history.start}</ButtonLink>
              </div>
            ) : (
              <ul className={`${card} divide-y divide-line py-0! sm:py-0!`} data-testid="history">
                {mine.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-4">
                    <div>
                      <p className="font-semibold text-navy">{pick(locale, c.titleFr, c.titleEn)}</p>
                      <p className="text-sm text-ink-soft">{c.kind === 'event' && c.startsAt ? dayTime(c.startsAt, locale) : format(t.content.lessons, { done: c.lessonsDone.length, total: c.lessons.length })}</p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-sm font-bold ${c.participation === 'registered' ? 'bg-sky-100 text-navy' : 'bg-emerald-100 text-emerald-700'}`}>
                      {c.kind === 'event' && c.participation === 'registered' ? t.history.eventRegistered : t.history.status[c.participation!]}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        );
      }}
    </Loaded>
  );
}

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { ArrowLeft, BadgeCheck, Bell, BookOpen, CalendarDays, GraduationCap, Home as HomeIcon, LogOut, Mail, MailCheck, MessageCircle, MessagesSquare, Route as RouteIcon, UserRound, UsersRound, Wallet, type LucideIcon } from 'lucide-react';
import type { MemberMe, MemberNotification } from '@yodina/shared';
import { format, localePath, useDict, useLocale } from '../../i18n';
import { SITE } from '../../config/site';
import { ApiError } from '../../lib/api';
import { Button, ButtonLink, buttonClass } from '../../components/ui/Button';
import { Container } from '../../components/ui/Container';
import { TextField } from '../../components/forms/fields';
import { Turnstile } from '../../components/forms/Turnstile';
import { MemberContext, Spinner, card, dayTime, memberGet, memberSend, pick, useLoad, useMember, useText } from './core';
import { EventCard, Events, History, Library, NewsList, Trainings, isOver, useContents } from './contents';
import { Community, Network } from './community';
import { Messages, Payments, Profile, Representative } from './account';

type Section = 'trainings' | 'events' | 'library' | 'community' | 'network' | 'history' | 'messages' | 'payments' | 'profile' | 'representative';
const SECTIONS: { key: Section; icon: LucideIcon; element: () => React.ReactNode }[] = [
  { key: 'trainings', icon: GraduationCap, element: Trainings },
  { key: 'events', icon: CalendarDays, element: Events },
  { key: 'library', icon: BookOpen, element: Library },
  { key: 'community', icon: MessagesSquare, element: Community },
  { key: 'network', icon: UsersRound, element: Network },
  { key: 'history', icon: RouteIcon, element: History },
  { key: 'messages', icon: Mail, element: Messages },
  { key: 'payments', icon: Wallet, element: Payments },
  { key: 'profile', icon: UserRound, element: Profile },
  { key: 'representative', icon: BadgeCheck, element: Representative },
];

const NOTIFICATION_TARGET: Record<MemberNotification['kind'], Section | null> = {
  new_training: 'trainings', new_event: 'events', new_resource: 'library', new_news: null, event_tomorrow: 'events',
  message_reply: 'messages', post_reply: 'community', member_approved: 'community', representative_active: 'representative',
};

function Home() {
  const t = useText();
  const locale = useLocale();
  const { me, setMe } = useMember();
  const contents = useContents();
  const notes = useLoad<{ items: MemberNotification[] }>('/notifications');
  // Vues une fois affichées : la pastille disparaît, l'étiquette « Nouveau » reste jusqu'à la prochaine visite.
  useEffect(() => {
    if (notes.data && me.unread > 0) void memberSend('/notifications/seen').then(() => setMe({ ...me, unread: 0 })).catch(() => undefined);
  }, [notes.data, me, setMe]);
  const next = contents.data?.items.filter((c) => c.kind === 'event' && c.participation === 'registered' && !isOver(c)).sort((a, b) => a.startsAt!.localeCompare(b.startsAt!))[0];
  const news = contents.data?.items.filter((c) => c.kind === 'news').slice(0, 5) ?? [];
  return (
    <div className="grid gap-8">
      {me.status === 'pending' ? <p className="rounded-xl bg-gold-100 p-4 font-medium text-navy" data-testid="member-pending">{t.home.pending}</p> : null}
      <ul className="grid gap-3 sm:grid-cols-2 lg:hidden">
        {SECTIONS.filter((s) => s.key !== 'representative' || me.isRepresentative).map(({ key, icon: Icon }) => (
          <li key={key}>
            <Link to={localePath(locale, `member/${key}`)} className="flex min-h-16 items-center gap-4 rounded-2xl bg-white p-4 shadow-card hover:bg-navy-50" data-testid={`tile-${key}`}>
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-navy text-gold"><Icon className="size-5" aria-hidden="true" /></span>
              <span><span className="block font-semibold text-navy">{t.nav[key]}</span><span className="block text-sm text-ink-soft">{t.navHint[key]}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      {next ? <section><h2 className="mb-4 text-2xl font-semibold">{t.home.nextEvent}</h2><ul><EventCard e={next} onChange={contents.setData} /></ul></section> : null}
      <section>
        <h2 className="mb-4 flex items-center gap-2 text-2xl font-semibold"><Bell className="size-6 text-sky-700" aria-hidden="true" />{t.home.notifications}</h2>
        <div className={card}>
          {notes.data && notes.data.items.length === 0 ? <p className="text-ink-soft">{t.home.noNotifications}</p> : null}
          {!notes.data && !notes.failed ? <Spinner /> : null}
          {notes.failed ? <p role="alert" className="text-crimson">{t.error}</p> : null}
          <ul className="divide-y divide-line" data-testid="notifications">
            {notes.data?.items.slice(0, 12).map((n) => {
              const target = NOTIFICATION_TARGET[n.kind];
              const text = format(t.notifications[n.kind], { title: pick(locale, n.titleFr ?? '', n.titleEn) });
              return (
                <li key={n.id} className="flex flex-wrap items-center justify-between gap-x-4 py-2">
                  {target ? <Link to={localePath(locale, `member/${target}`)} className="inline-flex min-h-11 items-center font-semibold text-navy underline-offset-4 hover:underline">{text}</Link> : <span className="inline-flex min-h-11 items-center font-semibold text-navy">{text}</span>}
                  <span className="flex items-center gap-2 text-sm text-ink-soft">{n.unread ? <span className="rounded-full bg-gold px-2.5 py-0.5 text-xs font-bold text-navy-900">{t.home.new}</span> : null}{dayTime(n.createdAt, locale)}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
      {news.length ? <section><h2 className="mb-4 text-2xl font-semibold">{t.home.news}</h2><NewsList items={news} /></section> : null}
    </div>
  );
}

function Shell({ section }: { section: (typeof SECTIONS)[number] | null }) {
  const t = useText();
  const locale = useLocale();
  const { me, onSignedOut } = useMember();
  const Page = section?.element ?? Home;
  const link = ({ isActive }: { isActive: boolean }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 font-semibold ${isActive ? 'bg-navy text-white' : 'text-navy hover:bg-white'}`;
  const logout = () => void memberSend('/logout').catch(() => undefined).then(onSignedOut);
  return (
    <div className="bg-mist py-8 sm:py-12">
      <Container className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-label={t.navLabel} className="hidden self-start lg:block print:hidden">
          <ul className="grid gap-1">
            <li><NavLink end to={localePath(locale, 'member')} className={link}><HomeIcon className="size-5" aria-hidden="true" />{t.nav.home}</NavLink></li>
            {SECTIONS.filter((s) => s.key !== 'representative' || me.isRepresentative).map(({ key, icon: Icon }) => (
              <li key={key}><NavLink to={localePath(locale, `member/${key}`)} className={link} data-testid={`member-nav-${key}`}><Icon className="size-5" aria-hidden="true" />{t.nav[key]}</NavLink></li>
            ))}
            <li><button type="button" onClick={logout} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 font-semibold text-crimson hover:bg-white" data-testid="member-logout"><LogOut className="size-5" aria-hidden="true" />{t.logout}</button></li>
          </ul>
        </nav>
        <div className="min-w-0">
          {section ? (
            <Link to={localePath(locale, 'member')} className="inline-flex min-h-11 items-center gap-2 font-semibold text-sky-700 lg:hidden print:hidden"><ArrowLeft className="size-4" aria-hidden="true" />{t.back}</Link>
          ) : null}
          <h1 className="text-3xl font-semibold sm:text-4xl" data-testid="member-title">{section ? t.nav[section.key] : format(t.home.hello, { name: me.profile.displayName ?? me.fullName })}</h1>
          {section ? null : <p className="mt-1 text-ink-soft">{format(t.home.code, { code: me.memberCode })}</p>}
          <div className="mt-6"><Page /></div>
          {section ? null : <Button type="button" variant="outline" className="mt-8 lg:hidden" onClick={logout}><LogOut className="size-4" aria-hidden="true" />{t.logout}</Button>}
        </div>
      </Container>
    </div>
  );
}

function Login({ onSignedIn }: { onSignedIn: () => Promise<boolean> }) {
  const t = useText().login;
  const all = useText();
  const d = useDict();
  const locale = useLocale();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const [token, setToken] = useState(() => new URLSearchParams(hash.slice(1)).get('t'));
  const [email, setEmail] = useState('');
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [reset, setReset] = useState(0);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string>();

  const message = (e: unknown) => {
    if (!(e instanceof ApiError)) return all.actionError;
    if (e.code === 'network_error') return all.error;
    if (e.status === 429) return all.tooMany;
    return e.code === 'turnstile_failed' ? t.turnstile : all.actionError;
  };

  // Le lien est échangé sur un geste du membre : l'aperçu d'un lien par une messagerie ne peut pas le consommer.
  const enter = async () => {
    setBusy(true);
    setError(null);
    try {
      await memberSend('/session', { token });
      if (await onSignedIn()) void navigate(localePath(locale, 'member'), { replace: true });
      else setError(all.actionError);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'invalid_token') {
        setToken(null);
        setError(t.invalid);
        void navigate(localePath(locale, 'member/login'), { replace: true });
      } else setError(message(e));
    } finally {
      setBusy(false);
    }
  };

  const request = async (e: FormEvent) => {
    e.preventDefault();
    setEmailError(undefined);
    if (!captcha) return setError(d.form.errors.turnstileRequired);
    setBusy(true);
    setError(null);
    try {
      await memberSend('/login', { email, turnstileToken: captcha });
      setSent(true);
    } catch (x) {
      setReset((n) => n + 1);
      if (x instanceof ApiError && x.fields?.email) setEmailError(email.trim() ? d.form.errors.invalid_email : d.form.errors.required);
      else setError(message(x));
    } finally {
      setBusy(false);
    }
  };

  const alert = error ? <p role="alert" className="mt-4 rounded-xl bg-crimson-100 p-4 font-medium text-crimson">{error}</p> : null;
  return (
    <div className="bg-mist px-4 py-12 sm:py-16">
      <div className="mx-auto max-w-lg rounded-[var(--radius-card)] bg-white p-6 shadow-card sm:p-9" data-testid="member-login">
        <h1 className="text-3xl font-semibold">{token ? t.readyTitle : sent ? t.sentTitle : t.title}</h1>
        <span className="gold-rule mt-4" aria-hidden="true" />
        {token ? (
          <>
            <p className="mt-5 leading-relaxed">{t.readyText}</p>
            {alert}
            <Button type="button" variant="gold" size="lg" className="mt-6 w-full" disabled={busy} onClick={() => void enter()} data-testid="login-enter">{t.enter}</Button>
          </>
        ) : sent ? (
          <div role="status" data-testid="login-sent">
            <MailCheck className="mt-5 size-10 text-emerald-700" aria-hidden="true" />
            <p className="mt-3 leading-relaxed">{t.sentText}</p>
            <Button type="button" variant="outline" className="mt-5" onClick={() => setSent(false)}>{t.again}</Button>
          </div>
        ) : (
          <>
            {alert}
            <p className="mt-5 leading-relaxed text-ink-soft">{t.intro}</p>
            <form onSubmit={(e) => void request(e)} noValidate className="mt-5 grid gap-5">
              <TextField id="login-email" name="email" type="email" inputMode="email" autoComplete="email" label={t.email} value={email} onChange={setEmail} error={emailError} maxLength={254} testId="login-email" />
              <Turnstile id="login-turnstile" onToken={setCaptcha} resetSignal={reset} />
              <Button type="submit" size="lg" disabled={busy} data-testid="login-submit">{busy ? t.sending : t.submit}</Button>
            </form>
          </>
        )}
        {token ? null : (
          <div className="mt-7 border-t border-line pt-5">
            <p className="text-ink-soft">{t.noMail}</p>
            <a href={SITE.phones[0]?.whatsapp} target="_blank" rel="noopener noreferrer" className={`${buttonClass('success')} mt-3`}>
              <MessageCircle className="size-4 shrink-0" aria-hidden="true" />{t.whatsapp}<span className="sr-only"> {all.newTab}</span>
            </a>
            <p className="mt-5 text-ink-soft">{t.notMember}</p>
            <ButtonLink to={localePath(locale, 'join')} variant="ghost" className="-ml-5">{t.join}</ButtonLink>
          </div>
        )}
      </div>
    </div>
  );
}

/** Point d'entrée de l'espace membre : vérifie la session, puis affiche la page demandée. */
export default function MemberApp() {
  const t = useText();
  const locale = useLocale();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [me, setMe] = useState<MemberMe | null>(null);
  const [phase, setPhase] = useState<'loading' | 'in' | 'out' | 'error'>('loading');
  const key = pathname.split('/').filter(Boolean)[2] ?? '';

  const refresh = useCallback(async () => {
    try {
      setMe(await memberGet<MemberMe>('/me'));
      setPhase('in');
      return true;
    } catch (e) {
      setPhase(e instanceof ApiError && e.status === 401 ? 'out' : 'error');
      return false;
    }
  }, []);
  useEffect(() => void refresh(), [refresh]);
  const onSignedOut = useCallback(() => {
    setMe(null);
    setPhase('out');
    void navigate(localePath(locale, 'member/login'), { replace: true });
  }, [navigate, locale]);

  // Un lien de connexion présent dans l'adresse passe avant une session déjà ouverte.
  if (key === 'login' || phase === 'out') return <Login onSignedIn={refresh} />;
  if (phase === 'error') {
    return (
      <Container className="py-16">
        <p role="alert" className="font-medium text-crimson">{t.error}</p>
        <Button type="button" variant="outline" className="mt-4" onClick={() => void refresh()}>{t.retry}</Button>
      </Container>
    );
  }
  if (!me) return <Container className="py-16"><Spinner /></Container>;
  return (
    <MemberContext.Provider value={{ me, setMe, onSignedOut }}>
      <Shell key={key} section={SECTIONS.find((s) => s.key === key) ?? null} />
    </MemberContext.Provider>
  );
}

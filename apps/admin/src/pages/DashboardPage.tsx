import { Link } from 'react-router';
import type { AdminStats } from '@yodina/shared';
import { Users, CalendarDays, CalendarRange, Hourglass, Handshake, MailOpen, type LucideIcon } from 'lucide-react';
import { label, useDict, useLocale } from '../i18n';
import { useApi } from '../lib/useApi';
import { countryName, formatDate } from '../lib/format';
import { Badge, Card, EmptyState, ErrorBox, Loading, PageHeader, memberStatusTone } from '../components/ui';
import { DistributionBars } from '../components/DistributionBars';

function Kpi({ icon: Icon, text, value, id, accent }: { icon: LucideIcon; text: string; value: number; id: string; accent?: boolean }) {
  const locale = useLocale();
  return (
    <div className={`rounded-2xl border bg-white p-5 shadow-card ${accent ? 'border-gold-600/50' : 'border-line'}`} data-testid={`kpi-${id}`}>
      <div className="flex items-center gap-3 text-sm font-medium text-ink-soft">
        <span className={`grid size-9 place-items-center rounded-lg ${accent ? 'bg-gold-100 text-amber-900' : 'bg-navy-50 text-navy'}`}>
          <Icon className="size-5" aria-hidden="true" />
        </span>
        {text}
      </div>
      <p className="mt-3 font-display text-4xl font-semibold tabular-nums text-navy">{new Intl.NumberFormat(locale).format(value)}</p>
    </div>
  );
}

export default function DashboardPage() {
  const d = useDict();
  const locale = useLocale();
  const { data, error, loading, reload } = useApi<AdminStats>('/stats');

  return (
    <>
      <PageHeader title={d.dashboard.title} intro={d.dashboard.intro} />
      {loading && !data && <Loading />}
      {error && !data && <ErrorBox error={error} onRetry={reload} />}
      {data && (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Kpi id="total" icon={Users} text={d.dashboard.kpi.total} value={data.totalMembers} />
            <Kpi id="last7" icon={CalendarDays} text={d.dashboard.kpi.last7} value={data.last7Days} />
            <Kpi id="last30" icon={CalendarRange} text={d.dashboard.kpi.last30} value={data.last30Days} />
            <Kpi id="pending" icon={Hourglass} text={d.dashboard.kpi.pending} value={data.pending} accent />
            <Kpi id="representation" icon={Handshake} text={d.dashboard.kpi.representation} value={data.representationInterested} />
            <Kpi id="unread" icon={MailOpen} text={d.dashboard.kpi.unread} value={data.unreadMessages} accent />
          </div>

          <Card aria-labelledby="recent-title" data-testid="recent-members">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="recent-title" className="text-xl font-semibold">
                {d.dashboard.recent}
              </h2>
              <Link to="/members" className="inline-flex min-h-11 items-center text-sm font-semibold text-sky-700 underline underline-offset-2">
                {d.dashboard.viewAll}
              </Link>
            </div>
            {data.recent.length === 0 ? (
              <p className="mt-3 text-ink-soft">{d.dashboard.recentEmpty}</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {data.recent.map((m) => (
                  <li key={m.id}>
                    <Link
                      to={`/members/${m.id}`}
                      className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg px-2 py-3 hover:bg-navy-50"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-navy">{m.fullName}</span>
                        <span className="block truncate text-sm text-ink-soft">
                          {countryName(m.country, locale)} · {label(d.codes.profession, m.profession)}
                        </span>
                      </span>
                      <span className="flex items-center gap-3 text-sm text-ink-soft">
                        <Badge tone={memberStatusTone(m.status)}>{label(d.codes.memberStatus, m.status)}</Badge>
                        <time dateTime={m.createdAt}>{formatDate(m.createdAt, locale)}</time>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <section aria-labelledby="distrib-title">
            <h2 id="distrib-title" className="mb-4 text-xl font-semibold">
              {d.dashboard.distributions}
            </h2>
            {data.totalMembers === 0 && <EmptyState message={d.dashboard.noData} />}
            <div className="grid gap-4 lg:grid-cols-2">
              <DistributionBars testId="dist-country" title={d.dashboard.byCountry} data={data.byCountry} labelOf={(k) => countryName(k, locale)} limit={10} />
              <DistributionBars testId="dist-profession" title={d.dashboard.byProfession} data={data.byProfession} labelOf={(k) => label(d.codes.profession, k)} />
              <DistributionBars testId="dist-program" title={d.dashboard.byProgram} data={data.byProgram} labelOf={(k) => label(d.codes.program, k)} accent />
              <DistributionBars testId="dist-participation" title={d.dashboard.byParticipation} data={data.byParticipation} labelOf={(k) => label(d.codes.participation, k)} />
              <DistributionBars testId="dist-availability" title={d.dashboard.byAvailability} data={data.byAvailability} labelOf={(k) => label(d.codes.availability, k)} />
              <DistributionBars testId="dist-engagement" title={d.dashboard.byEngagement} data={data.byEngagement} labelOf={(k) => label(d.codes.engagement, k)} />
              <DistributionBars testId="dist-experience" title={d.dashboard.byExperience} data={data.byExperience} labelOf={(k) => label(d.codes.experience, k)} />
            </div>
          </section>
        </div>
      )}
    </>
  );
}

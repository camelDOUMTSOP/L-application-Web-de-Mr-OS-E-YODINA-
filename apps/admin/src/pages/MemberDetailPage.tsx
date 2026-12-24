import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { AlertTriangle, ArrowLeft, Mail, MessageCircle } from 'lucide-react';
import {
  MEMBER_STATUSES,
  REPRESENTATION_STATUSES,
  memberUpdateSchema,
  type AdminMemberDetail,
  type MemberStatus,
  type PaymentLinkResponse,
  type AccessLinkResponse,
  type AdminAccount,
  type RepresentationStatus,
} from '@yodina/shared';
import { format, label, useDict, useLocale } from '../i18n';
import { useApi } from '../lib/useApi';
import { ApiError, patchJson, postJson } from '../lib/api';
import { countryName, formatDate, waLink } from '../lib/format';
import { useSession } from '../session';
import {
  Badge,
  Button,
  Card,
  ErrorBox,
  Field,
  Loading,
  LiveRegion,
  Notice,
  inputClass,
  linkButtonClass,
  memberStatusTone,
  representationTone,
} from '../components/ui';

function Row({ term, children }: { term: string; children: ReactNode }) {
  const d = useDict();
  const empty = children === null || children === undefined || children === '';
  return (
    <div className="grid gap-1 py-2 sm:grid-cols-3 sm:gap-4">
      <dt className="text-sm font-semibold text-navy">{term}</dt>
      <dd className="whitespace-pre-line break-words text-sm text-ink sm:col-span-2">
        {empty ? <span className="text-ink-soft">{d.common.notSet}</span> : children}
      </dd>
    </div>
  );
}

function Tags({ codes, map }: { codes: string[]; map: Record<string, string> }) {
  if (codes.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {codes.map((c) => (
        <li key={c}>
          <Badge tone="info">{label(map, c)}</Badge>
        </li>
      ))}
    </ul>
  );
}

function Section({ title, children, id }: { title: string; children: ReactNode; id: string }) {
  return (
    <Card aria-labelledby={id} data-testid={id}>
      <h2 id={id} className="mb-2 text-lg font-semibold">
        {title}
      </h2>
      <dl className="divide-y divide-line">{children}</dl>
    </Card>
  );
}

function ManagePanel({ member, onSaved }: { member: AdminMemberDetail; onSaved: (m: AdminMemberDetail) => void }) {
  const d = useDict();
  const { canWrite } = useSession();
  const [status, setStatus] = useState<MemberStatus>(member.status);
  const [rep, setRep] = useState<RepresentationStatus>(member.representationStatus);
  const [note, setNote] = useState(member.adminNote ?? '');
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setStatus(member.status);
    setRep(member.representationStatus);
    setNote(member.adminNote ?? '');
  }, [member]);

  const statusChanged = status !== member.status;
  const repChanged = rep !== member.representationStatus;
  const noteChanged = note.trim() !== (member.adminNote ?? '');
  const dirty = statusChanged || repChanged || noteChanged;

  const save = async () => {
    const body: Record<string, unknown> = {};
    if (statusChanged) body.status = status;
    if (repChanged) body.representationStatus = rep;
    if (noteChanged) body.adminNote = note.trim() === '' ? null : note.trim();
    const parsed = memberUpdateSchema.safeParse(body);
    if (!parsed.success) {
      setFeedback({ tone: 'error', text: d.common.errorValidation });
      setConfirming(false);
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const updated = await patchJson<AdminMemberDetail>(`/members/${member.id}`, parsed.data);
      onSaved(updated);
      setFeedback({ tone: 'success', text: d.common.saved });
    } catch (e) {
      const forbidden = e instanceof ApiError && (e.status === 403 || e.status === 401);
      setFeedback({ tone: 'error', text: forbidden ? d.common.errorForbidden : e instanceof ApiError && e.status === 0 ? d.common.errorNetwork : d.common.errorGeneric });
    } finally {
      setSaving(false);
      setConfirming(false);
    }
  };

  return (
    <Card aria-labelledby="manage-title" data-testid="manage-panel">
      <h2 id="manage-title" className="mb-3 text-lg font-semibold">
        {d.member.manage}
      </h2>
      {!canWrite && (
        <div className="mb-3">
          <Notice tone="info">{d.common.readOnly}</Notice>
        </div>
      )}
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (dirty) setConfirming(true);
        }}
      >
        <Field id="m-status" label={d.member.statusLabel}>
          <select id="m-status" className={inputClass} value={status} disabled={!canWrite} onChange={(e) => setStatus(e.target.value as MemberStatus)} data-testid="member-status">
            {MEMBER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {label(d.codes.memberStatus, s)}
              </option>
            ))}
          </select>
        </Field>
        <Field id="m-rep" label={d.member.representationStatusLabel}>
          <select id="m-rep" className={inputClass} value={rep} disabled={!canWrite} onChange={(e) => setRep(e.target.value as RepresentationStatus)} data-testid="member-rep-status">
            {REPRESENTATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {label(d.codes.representationStatus, s)}
              </option>
            ))}
          </select>
        </Field>
        <Field id="m-note" label={d.member.noteLabel} help={d.member.noteHelp}>
          <textarea id="m-note" rows={4} maxLength={2000} className={inputClass} value={note} disabled={!canWrite} onChange={(e) => setNote(e.target.value)} aria-describedby="m-note-help" data-testid="member-note" />
        </Field>

        {canWrite && !confirming && (
          <Button type="submit" disabled={!dirty || saving} data-testid="member-save">
            {d.member.saveChanges}
          </Button>
        )}
        {canWrite && !dirty && !feedback && <p className="text-sm text-ink-soft">{d.member.noChanges}</p>}

        {confirming && (
          <div role="alertdialog" aria-labelledby="confirm-title" className="rounded-xl border border-gold-600/50 bg-gold-100 p-4" data-testid="confirm-box">
            <p id="confirm-title" className="font-semibold text-navy">
              {d.member.confirmTitle}
            </p>
            <ul className="mt-2 list-inside list-disc text-sm text-ink">
              {statusChanged && <li>{format(d.member.confirmStatus, { from: label(d.codes.memberStatus, member.status), to: label(d.codes.memberStatus, status) })}</li>}
              {repChanged && <li>{format(d.member.confirmRepresentation, { from: label(d.codes.representationStatus, member.representationStatus), to: label(d.codes.representationStatus, rep) })}</li>}
              {repChanged && rep === 'approved' && <li>{d.member.confirmPaymentLink}</li>}
              {noteChanged && <li>{d.member.confirmNote}</li>}
            </ul>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={save} disabled={saving} data-testid="member-confirm">
                {saving ? d.member.saving : d.common.confirm}
              </Button>
              <Button variant="secondary" onClick={() => setConfirming(false)} disabled={saving}>
                {d.common.cancel}
              </Button>
            </div>
          </div>
        )}
      </form>
      <div className="mt-3">
        <LiveRegion>{feedback && <Notice tone={feedback.tone}>{feedback.text}</Notice>}</LiveRegion>
      </div>
    </Card>
  );
}

function ShareLink({ id, label, url, message, whatsapp }: { id: string; label: string; url: string; message: string; whatsapp: string }) {
  const t = useDict().member.paymentLink;
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-3 space-y-3">
      <Field id={id} label={label}>
        <input id={id} readOnly className={inputClass} value={url} onFocus={(e) => e.target.select()} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => void navigator.clipboard.writeText(url).then(() => setCopied(true))}>{copied ? t.copied : t.copy}</Button>
        <a className={linkButtonClass} target="_blank" rel="noopener noreferrer" href={`${waLink(whatsapp)}?text=${encodeURIComponent(format(message, { url }))}`}>
          <MessageCircle className="size-4" aria-hidden="true" />
          {t.whatsapp}
        </a>
      </div>
    </div>
  );
}

/** Espace membre : lien de connexion, suspension, accès à la communauté. */
function AccessPanel({ member }: { member: AdminMemberDetail }) {
  const d = useDict();
  const t = d.member.access;
  const locale = useLocale();
  const { canWrite } = useSession();
  const { data, reload } = useApi<AdminAccount>(`/members/${member.id}/account`);
  const [link, setLink] = useState<AccessLinkResponse | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'info' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setFeedback(null);
    try {
      await action();
    } catch (e) {
      setFeedback({ tone: 'error', text: e instanceof ApiError && e.status === 409 ? t.closed : d.common.errorGeneric });
    } finally {
      setBusy(false);
    }
  };
  const send = () =>
    run(async () => {
      const r = await postJson<AccessLinkResponse>(`/members/${member.id}/access-link`, {});
      setLink(r);
      setFeedback(r.emailQueued ? { tone: 'success', text: t.sent } : { tone: 'info', text: t.recent });
    });
  const set = (patch: Partial<AdminAccount>, question: string) => {
    if (!window.confirm(question)) return;
    void run(async () => {
      await patchJson(`/members/${member.id}/account`, patch);
      setLink(null);
      reload();
      setFeedback({ tone: 'success', text: d.common.saved });
    });
  };
  return (
    <Card aria-labelledby="access-title" data-testid="access-panel">
      <h2 id="access-title" className="text-lg font-semibold">{t.title}</h2>
      {data && (
        <p className="mt-1 mb-3 text-sm text-ink-soft">
          {data.lastLoginAt ? format(t.lastLogin, { date: formatDate(data.lastLoginAt, locale, true) }) : t.never}
          {data.suspended && ` ${t.isSuspended}`}
          {data.communityBlocked && ` ${t.isBlocked}`}
        </p>
      )}
      {canWrite && data && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void send()} disabled={busy || data.suspended} data-testid="access-link-send">{t.send}</Button>
          <Button variant="secondary" disabled={busy} onClick={() => set({ suspended: !data.suspended }, data.suspended ? t.confirmRestore : t.confirmSuspend)}>{data.suspended ? t.restore : t.suspend}</Button>
          <Button variant="secondary" disabled={busy} onClick={() => set({ communityBlocked: !data.communityBlocked }, data.communityBlocked ? t.confirmUnblock : t.confirmBlock)}>{data.communityBlocked ? t.unblock : t.block}</Button>
        </div>
      )}
      <div className="mt-3"><LiveRegion>{feedback && <Notice tone={feedback.tone}>{feedback.text}</Notice>}</LiveRegion></div>
      {link && <ShareLink id="access-url" label={t.link} url={link.url} message={t.message} whatsapp={member.whatsapp} />}
    </Card>
  );
}

function PaymentLinkPanel({ member }: { member: AdminMemberDetail }) {
  const d = useDict();
  const t = d.member.paymentLink;
  const [res, setRes] = useState<PaymentLinkResponse | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'info' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const send = async () => {
    setBusy(true);
    try {
      const r = await postJson<PaymentLinkResponse>(`/members/${member.id}/payment-link`, {});
      setRes(r);
      setFeedback(r.emailQueued ? { tone: 'success', text: t.sent } : { tone: 'info', text: t.recent });
    } catch (e) {
      setFeedback({ tone: 'error', text: e instanceof ApiError && e.status === 409 ? t.closed : d.common.errorGeneric });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card aria-labelledby="paylink-title" data-testid="payment-link-panel">
      <h2 id="paylink-title" className="text-lg font-semibold">{t.title}</h2>
      <p className="mt-1 mb-3 text-sm text-ink-soft">{t.intro}</p>
      <Button onClick={send} disabled={busy} data-testid="payment-link-send">{t.send}</Button>
      <div className="mt-3">
        <LiveRegion>{feedback && <Notice tone={feedback.tone}>{feedback.text}</Notice>}</LiveRegion>
      </div>
      {res && <ShareLink id="paylink-url" label={t.link} url={res.url} message={t.message} whatsapp={member.whatsapp} />}
    </Card>
  );
}

export default function MemberDetailPage() {
  const { canWrite } = useSession();
  const d = useDict();
  const locale = useLocale();
  const { id } = useParams();
  const { data, error, loading, reload } = useApi<AdminMemberDetail>(id ? `/members/${encodeURIComponent(id)}` : null);
  const [member, setMember] = useState<AdminMemberDetail | null>(null);
  useEffect(() => setMember(data), [data]);

  const back = (
    <Link to="/members" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-sky-700 underline underline-offset-2">
      <ArrowLeft className="size-4" aria-hidden="true" />
      {d.member.back}
    </Link>
  );

  if (loading && !member) return <Loading />;
  if (error && !member)
    return (
      <>
        {back}
        {error.status === 404 ? <Notice tone="warn">{d.member.notFound}</Notice> : <ErrorBox error={error} onRetry={reload} />}
      </>
    );
  if (!member) return null;
  const m = member;
  const date = (iso: string) => formatDate(iso, locale, true);

  return (
    <>
      {back}
      <header className="mb-6">
        <h1 className="text-2xl font-semibold sm:text-3xl" data-testid="member-name">
          {m.fullName}
        </h1>
        <p className="mt-1 text-ink-soft">
          {d.member.code} <span className="font-mono text-ink">{m.memberCode}</span> · {format(d.member.registeredOn, { date: formatDate(m.createdAt, locale) })}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge tone={memberStatusTone(m.status)}>{label(d.codes.memberStatus, m.status)}</Badge>
          <Badge tone={representationTone(m.representationStatus)}>{d.members.representation} : {label(d.codes.representationStatus, m.representationStatus)}</Badge>
        </div>
      </header>

      {m.sameWhatsappCount > 0 && (
        <div role="alert" className="mb-6 flex items-start gap-3 rounded-xl border border-gold-600/50 bg-gold-100 p-4 text-amber-900" data-testid="duplicate-warning">
          <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <p className="text-sm font-medium">{format(d.member.duplicateWarning, { count: m.sameWhatsappCount })}</p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Section id="s-contact" title={d.member.contact}>
            <Row term={d.member.email}>
              <a className="text-sky-700 underline" href={`mailto:${m.email}`}>
                {m.email}
              </a>
            </Row>
            <Row term={d.member.whatsapp}>
              <a className="text-sky-700 underline" href={waLink(m.whatsapp)} target="_blank" rel="noopener noreferrer">
                {m.whatsapp}
              </a>
            </Row>
            <Row term={d.member.location}>
              {m.city}, {countryName(m.country, locale)}
            </Row>
          </Section>

          <Section id="s-profile" title={d.member.profile}>
            <Row term={d.member.profession}>{label(d.codes.profession, m.profession)}</Row>
            {m.professionOther && <Row term={d.member.professionOther}>{m.professionOther}</Row>}
            <Row term={d.member.experience}>{label(d.codes.experience, m.experienceLevel)}</Row>
            <Row term={d.member.availability}>{label(d.codes.availability, m.weeklyAvailability)}</Row>
            <Row term={d.member.interests}>
              <Tags codes={m.interests} map={d.codes.interest} />
            </Row>
            {m.interestsOther && <Row term={d.member.interestsOther}>{m.interestsOther}</Row>}
            <Row term={d.member.language}>{label(d.codes.locale, m.locale)}</Row>
          </Section>

          <Section id="s-goals" title={d.member.objectives}>
            <Row term={d.member.motivations}>
              <Tags codes={m.motivations} map={d.codes.motivation} />
            </Row>
            {m.motivationsOther && <Row term={d.member.motivationsOther}>{m.motivationsOther}</Row>}
            <Row term={d.member.mainObjective}>{label(d.codes.objective, m.mainObjective)}</Row>
            <Row term={d.member.objectiveDetails}>{m.objectiveDetails}</Row>
            <Row term={d.member.twelveMonthGoal}>{m.twelveMonthGoal}</Row>
          </Section>

          <Section id="s-part" title={d.member.participation}>
            <Row term={d.member.programs}>
              <Tags codes={m.programs} map={d.codes.program} />
            </Row>
            <Row term={d.member.participationTypes}>
              <Tags codes={m.participationTypes} map={d.codes.participation} />
            </Row>
            <Row term={d.member.engagement}>{label(d.codes.engagement, m.engagementLevel)}</Row>
          </Section>

          <Section id="s-rep" title={d.member.representationSection}>
            <Row term={d.member.representationInterest}>{label(d.codes.representationInterest, m.representationInterest)}</Row>
            {m.representationCountry && <Row term={d.member.representationCountry}>{countryName(m.representationCountry, locale)}</Row>}
            {m.representationCity && <Row term={d.member.representationCity}>{m.representationCity}</Row>}
            {m.representationMotivation && <Row term={d.member.representationMotivation}>{m.representationMotivation}</Row>}
            {m.representationExperience && <Row term={d.member.representationExperience}>{m.representationExperience}</Row>}
            {m.representationContribution && <Row term={d.member.representationContribution}>{m.representationContribution}</Row>}
          </Section>

          <Card aria-labelledby="s-consents">
            <h2 id="s-consents" className="mb-2 text-lg font-semibold">
              {d.member.consents}
            </h2>
            <ul className="space-y-1 text-sm" data-testid="consents">
              <li>{format(d.member.terms, { date: date(m.termsAcceptedAt) })}</li>
              <li>{format(d.member.privacy, { date: date(m.privacyAcceptedAt) })}</li>
              <li>{format(d.member.legalVersion, { version: m.legalVersion })}</li>
              <li>
                {m.marketingConsent
                  ? m.marketingConfirmedAt
                    ? format(d.member.marketingYes, { date: date(m.marketingConfirmedAt) })
                    : d.member.marketingPending
                  : d.member.marketingNo}
              </li>
            </ul>
            <p className="mt-3 text-xs text-ink-soft">{format(d.member.updatedOn, { date: date(m.updatedAt) })}</p>
          </Card>
        </div>

        <div className="space-y-6">
          <ManagePanel member={m} onSaved={setMember} />
          <AccessPanel member={m} />
          {canWrite && m.representationStatus === 'approved' && <PaymentLinkPanel member={m} />}
          <Card aria-labelledby="s-actions">
            <h2 id="s-actions" className="mb-3 text-lg font-semibold">
              {d.member.quickContact}
            </h2>
            <div className="flex flex-col gap-2">
              <a className={linkButtonClass} href={`mailto:${m.email}`} data-testid="mailto-link">
                <Mail className="size-4" aria-hidden="true" />
                {d.member.writeEmail}
              </a>
              <a className={linkButtonClass} href={waLink(m.whatsapp)} target="_blank" rel="noopener noreferrer" data-testid="whatsapp-link">
                <MessageCircle className="size-4" aria-hidden="true" />
                {d.member.openWhatsapp}
              </a>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

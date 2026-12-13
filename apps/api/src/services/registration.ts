import type { RegistrationData, RegistrationResponse } from '@yodina/shared';
import { LEGAL_VERSION } from '@yodina/shared';
import type { Env } from '../env';
import { newId, newMemberCode } from '../lib/ids';
import { normalizeEmail } from '../lib/normalize';
import { log } from '../lib/logger';
import { enqueueStatement, recentlyQueued } from '../repositories/outbox';
import { findByEmail, insertMemberStatements } from '../repositories/members';

const isUnique = (e: unknown, col: string) =>
  e instanceof Error && /UNIQUE constraint failed/i.test(e.message) && e.message.includes(col);

/**
 * Enregistre une inscription. Retourne la réponse publique et la liste des emails à expédier.
 * - nouvel email : membre + choix + programmes + emails dans UNE transaction (batch) ;
 * - email déjà inscrit : réponse neutre + notification au propriétaire de l'adresse (limitée à 1/24 h).
 */
export async function registerMember(
  env: Env,
  data: RegistrationData,
): Promise<{ response: RegistrationResponse; outboxIds: string[] }> {
  const db = env.DB;
  const emailNormalized = normalizeEmail(data.email);

  for (let attempt = 0; attempt < 4; attempt++) {
    const meta = { id: newId(), memberCode: newMemberCode(), emailNormalized, legalVersion: LEGAL_VERSION };
    const outboxIds: string[] = [];
    const emails = [enqueueStatement(db, { type: 'registration_confirmation', to: data.email, memberId: meta.id, locale: data.locale })];
    if (data.marketingConsent) {
      emails.push(enqueueStatement(db, { type: 'marketing_optin', to: data.email, memberId: meta.id, locale: data.locale }));
    }
    try {
      await db.batch([...insertMemberStatements(db, data, meta), ...emails.map((e) => e.stmt)]);
      outboxIds.push(...emails.map((e) => e.id));
      return { response: { outcome: 'created', memberCode: meta.memberCode, programs: [...new Set(data.programs)] }, outboxIds };
    } catch (e) {
      if (isUnique(e, 'email_normalized')) break; // doublon d'email
      if (isUnique(e, 'member_code')) continue; // collision d'identifiant : on retente
      log.error('registration_failed', { reason: e instanceof Error ? e.message.slice(0, 120) : 'unknown' });
      throw e;
    }
  }

  // Doublon : on ne révèle rien dans la réponse ; on prévient le propriétaire de l'adresse.
  const existing = await findByEmail(db, emailNormalized);
  const outboxIds: string[] = [];
  if (existing) {
    const since = new Date(Date.now() - 24 * 3600_000).toISOString();
    if (!(await recentlyQueued(db, existing.email, 'registration_duplicate', since))) {
      const e = enqueueStatement(db, { type: 'registration_duplicate', to: existing.email, memberId: existing.id, locale: existing.locale });
      await e.stmt.run();
      outboxIds.push(e.id);
    }
  }
  return { response: { outcome: 'duplicate' }, outboxIds };
}

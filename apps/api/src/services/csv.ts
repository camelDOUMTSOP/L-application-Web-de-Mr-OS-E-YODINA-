import type { AdminTransaction } from '@yodina/shared';
import type { ExportRow } from '../repositories/members';

/** Neutralise l'injection de formules (Excel/Sheets) et échappe selon RFC 4180. */
export function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const COLUMNS: [header: string, pick: (r: ExportRow) => unknown][] = [
  ['member_code', (r) => r.member_code],
  ['created_at', (r) => r.created_at],
  ['status', (r) => r.status],
  ['full_name', (r) => r.full_name],
  ['email', (r) => r.email],
  ['country', (r) => r.country],
  ['city', (r) => r.city],
  ['whatsapp', (r) => r.whatsapp_e164],
  ['profession', (r) => r.profession],
  ['programs', (r) => r.programs],
  ['interests', (r) => r.interests],
  ['motivations', (r) => r.motivations],
  ['main_objective', (r) => r.main_objective],
  ['experience_level', (r) => r.experience_level],
  ['weekly_availability', (r) => r.weekly_availability],
  ['participation_types', (r) => r.participation],
  ['engagement_level', (r) => r.engagement_level],
  ['representation_interest', (r) => r.representation_interest],
  ['representation_status', (r) => r.representation_status],
  ['representation_country', (r) => r.representation_country],
  ['representation_city', (r) => r.representation_city],
  ['marketing_consent_confirmed', (r) => (r.marketing_active ? 'yes' : 'no')],
];

/** CSV UTF-8 avec BOM (lisible par Excel). Les textes libres sont volontairement exclus. */
export function toCsv(rows: ExportRow[]): string {
  return table(COLUMNS, rows);
}

function table<T>(columns: [header: string, pick: (r: T) => unknown][], rows: T[]): string {
  const lines = [columns.map(([h]) => h).join(',')];
  for (const r of rows) lines.push(columns.map(([, pick]) => csvCell(pick(r))).join(','));
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

/** Centièmes → décimal avec point (« 2500000 » → « 25000.00 »). */
const decimal = (minor: number | null) => (minor === null ? '' : (minor / 100).toFixed(2));

/** Rapport financier. Le nom du payeur est exclu : seul l'identifiant interne du membre figure. */
export function financeCsv(rows: AdminTransaction[]): string {
  return table<AdminTransaction>(
    [
      ['created_at', (r) => r.createdAt],
      ['paid_at', (r) => r.paidAt],
      ['status', (r) => r.status],
      ['offer', (r) => r.offerCode],
      ['installment', (r) => r.installment],
      ['currency', (r) => r.currency],
      ['price', (r) => decimal(r.amountMinor)],
      ['charged', (r) => decimal(r.chargedMinor)],
      ['fee', (r) => decimal(r.feeMinor)],
      ['net', (r) => decimal(r.netMinor)],
      ['refunded', (r) => decimal(r.refundedMinor)],
      ['country', (r) => r.country],
      ['network', (r) => r.network],
      ['transaction_ref', (r) => r.transactionRef],
      ['receipt', (r) => r.receiptNumber],
      ['order_id', (r) => r.orderId],
      ['member_id', (r) => r.memberId],
    ],
    rows,
  );
}

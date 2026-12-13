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
  const lines = [COLUMNS.map(([h]) => h).join(',')];
  for (const r of rows) lines.push(COLUMNS.map(([, pick]) => csvCell(pick(r))).join(','));
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

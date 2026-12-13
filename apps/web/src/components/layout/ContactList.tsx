import { Mail, MapPin, MessageCircle, Phone, Users } from 'lucide-react';
import { SITE } from '../../config/site';
import { format, useDict } from '../../i18n';
import { FacebookIcon } from '../ui/icons';

interface ContactListProps {
  /** `dark` : sur fond marine ; `light` : sur fond clair. */
  tone?: 'dark' | 'light';
  className?: string;
}

/** Coordonnées officielles (source unique : config/site.ts). Utilisé dans le pied de page, le menu mobile et la page Contact. */
export function ContactList({ tone = 'light', className = '' }: ContactListProps) {
  const c = useDict().layout.contacts;
  const dark = tone === 'dark';
  const link = `inline-flex min-h-11 items-center gap-2 rounded-md font-medium underline-offset-4 hover:underline ${dark ? 'text-white hover:text-gold' : 'text-navy hover:text-sky-700'}`;
  const icon = `h-5 w-5 shrink-0 ${dark ? 'text-gold' : 'text-sky-700'}`;
  const pill = `inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold ${dark ? 'border-white/30 text-white hover:bg-white hover:text-navy' : 'border-navy/25 text-navy hover:bg-navy hover:text-white'}`;
  const hidden = <span className="sr-only"> {c.opensNewTab}</span>;

  return (
    <ul className={`space-y-1 ${className}`}>
      <li className="flex items-start gap-3 py-2">
        <MapPin className={`${icon} mt-0.5`} aria-hidden="true" />
        <span>
          <span className="sr-only">{c.address} : </span>
          {SITE.address}
        </span>
      </li>
      {SITE.phones.map((p) => (
        <li key={p.tel} className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <a href={`tel:${p.tel}`} className={link} aria-label={format(c.call, { number: p.display })}>
            <Phone className={icon} aria-hidden="true" />
            <span className="tabular-nums">{p.display}</span>
          </a>
          <a
            href={p.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className={pill}
            aria-label={format(c.whatsappNumber, { number: p.display })}
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            WhatsApp
            {hidden}
          </a>
        </li>
      ))}
      <li>
        <a href={SITE.whatsappGroup} target="_blank" rel="noopener noreferrer" className={link}>
          <Users className={icon} aria-hidden="true" />
          {c.groupCta}
          {hidden}
        </a>
      </li>
      <li>
        <a href={SITE.facebook} target="_blank" rel="noopener noreferrer" className={link}>
          <FacebookIcon className={icon} />
          {c.facebookCta}
          {hidden}
        </a>
      </li>
      {SITE.contactEmail ? (
        <li>
          <a href={`mailto:${SITE.contactEmail}`} className={link}>
            <Mail className={icon} aria-hidden="true" />
            {SITE.contactEmail}
          </a>
        </li>
      ) : null}
    </ul>
  );
}

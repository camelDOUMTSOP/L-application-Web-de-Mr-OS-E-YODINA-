import { OFFICIAL_CONTACTS } from '@yodina/shared';

/** Coordonnées officielles (source unique : @yodina/shared) + réglages propres au site public. */
export const SITE = {
  ...OFFICIAL_CONTACTS,
  tagline: 'Your Dream In Action',
  /** À renseigner quand le domaine et la messagerie existent. */
  contactEmail: null as string | null,
  siteUrl: (import.meta.env.VITE_SITE_URL ?? 'https://yodina.example').replace(/\/$/, ''),
  turnstileSiteKey: import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '1x00000000000000000000AA',
} as const;

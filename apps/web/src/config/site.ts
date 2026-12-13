/** Coordonnées et liens officiels de YODINA (cahier des charges, §6 et §15). */
export const SITE = {
  name: 'YODINA',
  tagline: 'Your Dream In Action',
  address: 'Ville de Beni, Nord-Kivu, République démocratique du Congo',
  phones: [
    { display: '+243 970 212 187', whatsapp: 'https://wa.me/243970212187', tel: '+243970212187' },
    { display: '+242 826 910 062', whatsapp: 'https://wa.me/242826910062', tel: '+242826910062' },
  ],
  whatsappGroup: 'https://chat.whatsapp.com/DmbP8PMa2UL7mDF998g5To?s=cl&p=a&iam=2',
  facebook: 'https://www.facebook.com/profile.php?id=61596538677653',
  /** À renseigner quand le domaine et la messagerie existent. */
  contactEmail: null as string | null,
  siteUrl: (import.meta.env.VITE_SITE_URL ?? 'https://yodina.example').replace(/\/$/, ''),
  turnstileSiteKey: import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '1x00000000000000000000AA',
} as const;

import type { Dict } from '../../types';

export const layout: Dict['layout'] = {
  nav: {
    home: 'Home',
    about: 'About',
    domains: 'Our goals',
    programs: 'Our programmes',
    testimonials: 'Testimonials',
    contact: 'Contact',
  },
  primaryNav: 'Main navigation',
  mobileNav: 'Mobile navigation',
  menuOpen: 'Open menu',
  menuClose: 'Close menu',
  menuLabel: 'Menu',
  homeLink: 'YODINA — back to home',
  languageGroup: 'Site language',
  switchTo: { fr: 'Show the site in French', en: 'Show the site in English' },
  currentLanguage: { fr: 'French (current language)', en: 'English (current language)' },
  topbar: {
    label: 'Official contact details',
    whatsapp: 'WhatsApp',
  },
  contacts: {
    address: 'Address',
    phones: 'Phone and WhatsApp',
    whatsappNumber: 'WhatsApp {number}',
    call: 'Call {number}',
    group: 'Community WhatsApp group',
    groupCta: 'Join the WhatsApp group',
    facebook: 'Facebook page',
    facebookCta: 'Follow YODINA on Facebook',
    email: 'Email',
    opensNewTab: '(opens in a new tab)',
  },
  footer: {
    about:
      'YODINA is an international community open to anyone who wants to learn, start something and build new opportunities.',
    exploreTitle: 'Explore',
    contactTitle: 'Get in touch',
    legalTitle: 'Legal information',
    privacy: 'Privacy policy',
    terms: 'Terms of use',
    join: 'Free registration',
    copyright: '© YODINA. All rights reserved.',
    ariaNav: 'Footer',
  },
};

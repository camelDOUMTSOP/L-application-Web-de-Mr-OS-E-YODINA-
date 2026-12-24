import type { Dict } from '../../types';

export const confirmation: Dict['confirmation'] = {
  loading: 'Loading…',
  created: {
    title: 'CONGRATULATIONS AND WELCOME TO THE YODINA FAMILY! 🎉',
    paragraphs: [
      'We are delighted to welcome you to our community.',
      'You have just taken a new step towards your personal, professional and digital development.',
      'At YODINA, we believe that every person has a potential that deserves to be discovered and developed.',
      'Together, let us learn, share, grow and build a better future.',
      'Thank you for your trust and welcome to the YODINA adventure!',
    ],
    statusTitle: 'Your registration is saved',
    statusText: 'A confirmation email is on its way. Remember to check your spam folder too.',
    memberCodeLabel: 'Your member ID',
    memberCodeHint: 'Keep it safe: the administration may ask for it.',
    copy: 'Copy',
    copied: 'Copied!',
    copyError: 'Could not copy: select the ID and copy it by hand.',
    programsTitle: 'Free support programs you chose',
  },
  duplicate: {
    title: 'Thank you for your request',
    text: 'If this address was not already registered, you will receive a confirmation email in a few minutes. Remember to check your spam folder too.',
    help: 'If you receive nothing, contact the administration: we will help you.',
  },
  payment: {
    title: 'You have nothing to pay',
    member: 'YODINA membership is free.',
    representative: 'Would you like to become an official representative? No payment is requested today. YODINA reviews your application first. If it is accepted, you receive a personal link to pay for your mandate.',
    link: 'See the mandate conditions',
  },
  nextTitle: 'What now?',
  nextIntro: 'Stay in touch with the community:',
  actions: {
    whatsappGroup: 'Join the WhatsApp group',
    contactAdmin: 'Contact the administration',
    facebook: 'Follow the Facebook page',
    home: 'Back to home',
    newTab: '(opens in a new tab)',
  },
};

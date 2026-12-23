import type { Dict } from '../../types';

export const representative: Dict['representative'] = {
  hero: {
    eyebrow: 'Official mandate',
    title: 'Become an official YODINA representative',
    lead: 'Represent the community in your city or country, with a {years}-year mandate.',
  },
  apply: 'Submit my application',
  ask: 'Ask a question',
  integrity: {
    title: 'A responsibility, not a title to buy',
    text: 'Becoming an official representative does not mean buying a title or a promise of financial success. It means taking on a responsibility, contributing to the growth of the community and promoting the values of leadership, solidarity, collaboration and personal development.',
    noGuarantee: 'The representation fee covers the conditions of access to the mandate and its associated benefits. It does not guarantee income, employment or financial profit.',
  },
  fees: {
    title: 'Financial terms',
    lead: 'Becoming a YODINA member remains free. Only the official representative mandate carries a fee.',
    totalLabel: 'Representation fee',
    mandate: 'For a {years}-year mandate',
    first: '1st instalment',
    firstText: 'First payment.',
    second: '2nd instalment',
    secondText: 'Within {months} months of the first payment.',
    grace: 'An additional {days} days are granted to settle the 2nd instalment. After that, the application must be renewed, under the conditions communicated by the administration.',
  },
  refund: {
    title: 'Refunds',
    text: 'If your application is not accepted, or if the representation conditions cannot be met after review, the amounts already paid are refunded within {hours} hours of the administration’s final decision.',
  },
  benefits: {
    title: 'What you receive',
    items: [
      'Official recognition as a YODINA representative in your country or city',
      'International leadership status within the community',
      'Priority support in YODINA’s areas of action',
      'Introductions to entrepreneurs and professionals in the network',
      'Privileged access to YODINA’s strategic training and platforms',
      'The possibility of taking part in international trips and conferences organised or supported by YODINA, subject to invitations, selection criteria and availability',
      'Visibility and recognition within the community’s administrative framework',
    ],
  },
  duties: {
    title: 'What you commit to',
    items: [
      'Promoting YODINA’s activities, vision and values',
      'Respecting the administration’s internal policies, procedures and guidance',
      'Keeping the community’s information and data confidential',
      'Supporting and guiding registered members in your city or country',
      'Encouraging exchange and collaboration between members, entrepreneurs and professionals',
      'Representing YODINA with integrity, responsibility and professionalism',
    ],
  },
  compare: {
    title: 'Member or official representative?',
    member: {
      title: 'YODINA member',
      items: [
        'Takes part in the community and its activities',
        'Accesses services and training open to members',
        'Exchanges, shares and collaborates with other members',
        'Joins initiatives without an official mandate',
      ],
    },
    representative: {
      title: 'Official representative',
      items: [
        'Holds an official {years}-year mandate in a city or country',
        'Works closely with the administration',
        'Develops and coordinates the community in their area',
        'Supports local members and helps them connect',
      ],
    },
  },
  steps: {
    title: 'How to apply',
    items: [
      { title: 'Register for free', text: 'At the last question of the form, say that you would like to represent YODINA and present your project.' },
      { title: 'YODINA reviews your application', text: 'Answering “yes” is not an appointment: YODINA’s administration decides.' },
      { title: 'Accepted? You receive your link', text: 'You only pay once you have been accepted. A personal link restates the terms before any payment.' },
    ],
  },
  cta: { title: 'Ready to represent YODINA?', text: 'Submitting your application is free and is part of your registration.' },
  teaser: {
    title: 'Represent YODINA in your city or country',
    text: 'Discover the official representative mandate: responsibilities, benefits and financial terms.',
    cta: 'See the terms',
  },
};

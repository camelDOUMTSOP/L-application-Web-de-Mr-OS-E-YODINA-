import type { Dict } from '../../types';

export const programs: Dict['programs'] = {
  hero: {
    eyebrow: 'Our programmes',
    title: 'Three support programmes, all free',
    lead: 'Registering with YODINA and these three programmes are free. Choose the one that suits you, or several at once.',
  },
  freeBanner: {
    title: 'Free, clear and no surprises',
    text: 'No payment is requested to register or to access these programmes. Only the optional official representative mandate carries a fee; its terms are presented on a separate page.',
  },
  coversLabel: 'What this programme covers',
  join: 'Join YODINA',
  items: [
    {
      id: 'personal-development',
      title: 'Personal development',
      intro:
        'A programme to strengthen your self-confidence, build your discipline, improve your communication and learn to become a good leader.',
      covers: [
        'Self-confidence',
        'Managing time and priorities',
        'Discipline and motivation',
        'Public speaking',
        'Leadership and responsibility',
        'Setting and achieving goals',
        'Coping with difficulties and failure',
      ],
    },
    {
      id: 'business-entrepreneurship',
      title: 'Business and entrepreneurship',
      intro:
        'A programme to discover the basics of business, develop ideas, learn to start a venture and better understand economic opportunities.',
      covers: [
        'Discovering entrepreneurship',
        'Finding business ideas',
        'Starting and managing a small business',
        'Marketing and sales',
        'Finding customers',
        'Financial management of an activity',
        'Developing existing projects',
        'Discovering business opportunities',
      ],
    },
    {
      id: 'digital-technology',
      title: 'Digital and technology',
      intro:
        'A programme to discover digital tools, artificial intelligence, digital marketing and the possibilities offered by the Internet.',
      covers: [
        'Professional use of the Internet',
        'Computing and office tools',
        'Artificial intelligence',
        'Digital marketing',
        'Content creation',
        'Professional social networks',
        'E-commerce',
        'Website creation',
        'Online work opportunities',
        'Digital security',
      ],
    },
  ],
  steps: {
    title: 'How does it work?',
    items: [
      {
        title: 'Fill in the form',
        text: 'A short, step-by-step journey with help on every question.',
      },
      {
        title: 'Choose your programmes',
        text: 'Select one or more free programmes that interest you.',
      },
      {
        title: 'Join the community',
        text: 'A confirmation page welcomes you and invites you to join our WhatsApp group.',
      },
    ],
  },
  cta: {
    title: 'Ready to start?',
    text: 'Your registration is free and takes only a few minutes.',
    primary: 'I am joining YODINA',
  },
};

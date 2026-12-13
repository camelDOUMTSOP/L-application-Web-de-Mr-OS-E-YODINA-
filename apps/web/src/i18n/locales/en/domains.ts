import type { Dict } from '../../types';

export const domains: Dict['domains'] = {
  hero: {
    eyebrow: 'Our goals',
    title: 'Six areas of action to grow together',
    lead: 'YODINA is built around six major goals, from personal development to lifelong learning. Each one answers a concrete need of our members.',
  },
  indexLabel: 'The six areas',
  objectiveLabel: 'Goal',
  actionsLabel: 'Our actions will notably cover',
  ambitionLabel: 'Our ambition',
  items: [
    {
      id: 'personal-development',
      title: 'Personal development and self-confidence',
      short: 'Personal development',
      intro:
        'We want to help every member know themselves better, discover their abilities and develop a positive mindset.',
      actions: [
        'Building self-confidence',
        'Managing time and priorities',
        'Discipline and motivation',
        'Public speaking',
        'Leadership and responsibility',
        'Setting and achieving goals',
        'Coping with difficulties and failure',
      ],
      ambition: 'Help each person become a better version of themselves.',
    },
    {
      id: 'entrepreneurship',
      title: 'Entrepreneurship, business and financial independence',
      short: 'Entrepreneurship and business',
      intro:
        'We want to encourage members to discover entrepreneurship and to develop income-generating activities.',
      actions: [
        'Discovering entrepreneurship',
        'Finding business ideas',
        'Starting and managing a small business',
        'Marketing and sales',
        'Finding customers',
        'Financial management of an activity',
        'Developing existing projects',
        'Discovering business opportunities',
      ],
      ambition: 'Help members turn their ideas into concrete and lasting projects.',
    },
    {
      id: 'digital',
      title: 'Digital transformation and digital skills',
      short: 'Digital and digital skills',
      intro:
        'We want to make digital tools accessible to everyone, including people who are starting with little computer knowledge.',
      actions: [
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
      ambition: 'Prepare our members for the opportunities of the digital world.',
    },
    {
      id: 'solidarity',
      title: 'Mutual support, solidarity and opportunities',
      short: 'Support and opportunities',
      intro:
        'We want to build a network in which members can share their knowledge, their experience and their opportunities.',
      actions: [
        'Sharing useful information',
        'Mutual support between members',
        'Professional networking',
        'Sharing training and job opportunities',
        'Community initiatives',
        'Collaboration projects',
        'Welcoming and guiding new members',
      ],
      ambition:
        'Make YODINA a family where everyone can learn from others and bring something positive.',
    },
    {
      id: 'leadership',
      title: 'Leadership, networking and representation',
      short: 'Leadership and representation',
      intro:
        'We want to identify and encourage people able to represent, organise and develop the community in their cities and countries.',
      actions: [
        'Developing leadership skills',
        'Communication and public speaking',
        'Team management',
        'Organising community activities',
        'Professional networking',
        'Collaboration between countries',
        'Training local leaders',
      ],
      ambition: 'Build an international network of responsible and committed representatives.',
    },
    {
      id: 'lifelong-learning',
      title: 'Lifelong learning and professional development',
      short: 'Lifelong learning',
      intro:
        'We want to promote permanent learning and give members the means to develop new skills.',
      actions: [
        'Practical training',
        'Online workshops',
        'Conferences and meetings',
        'Experience-sharing sessions',
        'Support programmes',
        'Educational resources',
        'Meetings with professionals',
      ],
      ambition: 'Allow everyone to keep learning and making progress, whatever their starting level.',
    },
  ],
  cta: {
    title: 'Does an area speak to you?',
    text: 'Choose your free support programmes when you register.',
    primary: 'Join YODINA',
    secondary: 'See our programmes',
  },
};

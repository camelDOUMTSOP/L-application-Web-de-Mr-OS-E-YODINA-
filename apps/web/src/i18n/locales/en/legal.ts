import type { LegalDict } from '../fr/legal';

/** Version projet — à faire valider par la direction de YODINA. Passages [entre crochets] = à compléter. */
export const legal: LegalDict = {
  draftBanner: 'Draft version — to be reviewed and approved by YODINA’s management before publication.',
  versionLabel: 'Version of the texts: {version}',
  placeholderNote: 'Passages in [square brackets] are to be completed by YODINA.',
  tocLabel: 'Contents',
  backToTop: 'Back to top',
  privacy: {
    eyebrow: 'Legal information',
    title: 'Privacy policy',
    lead: 'This policy explains which personal data YODINA collects when you use this site, why, how it is protected and how to exercise your rights.',
    sections: [
      {
        id: 'responsable',
        title: '1. Who is responsible for your data?',
        paragraphs: [
          'The data controller is YODINA, international community for development and opportunities, located at: City of Beni, North Kivu, Democratic Republic of the Congo.',
        ],
        items: [
          'Legal name: [to be completed]',
          'Registration number / legal status: [to be completed]',
          'Legal representative: [to be completed]',
          'Contact email for personal data: [to be completed]',
        ],
        after: [
          'In the meantime, you can reach us through the official contact details shown at the bottom of every page (phone and WhatsApp numbers, Facebook page) or through the form on the Contact page.',
        ],
      },
      {
        id: 'donnees',
        title: '2. What data do we collect?',
        paragraphs: ['We only collect the data needed for the purposes described below.'],
        items: [
          'Registration form — identity and contact: full name, email address, country of residence, city, WhatsApp number.',
          'Registration form — profile: occupation, interests.',
          'Registration form — motivations and goals: motivations, main goal and optional details, experience level, weekly availability, twelve-month goal.',
          'Registration form — chosen programmes (personal development, business and entrepreneurship, digital and technology).',
          'Registration form — participation: types of participation wished for, level of commitment.',
          'Registration form — local representation (optional): interest, country, city, motivation, experience and planned contribution.',
          'Consents: acceptance of the terms of use, the privacy policy and the data processing, with the date and version of the texts accepted; optional consent to marketing communications, recorded separately.',
          'Contact form: name, email address and the content of your message.',
          'Testimonials (only if you give one): display name, country and text, published with your explicit agreement.',
          'Technical data strictly necessary for the operation and security of the site (for example the IP address and technical logs handled by our host), and the result of the anti-bot check.',
        ],
        after: [
          'We do not ask for any sensitive data (origin, health, opinions, etc.). Please do not enter any in free-text fields.',
        ],
      },
      {
        id: 'finalites',
        title: '3. Why do we use your data? (purposes and legal bases)',
        paragraphs: [],
        items: [
          'Process your registration, create your member record and confirm your arrival — basis: your membership request and YODINA’s legitimate interest in running its community.',
          'Contact you by email or WhatsApp to welcome you, guide you to your programmes and organise community life — basis: your membership request.',
          'Reply to messages sent through the contact form — basis: your request.',
          'Organise and improve our programmes and produce internal statistics (by country, by programme, etc.) — basis: legitimate interest.',
          'Review applications for local representation, where you have indicated an interest — basis: your request.',
          'Keep the site secure and prevent abuse and automated submissions — basis: legitimate interest.',
          'Send you news and information from YODINA — basis: your optional consent, separate from registration (see section 4).',
          'Publish a testimonial — basis: your explicit consent, which you can withdraw at any time.',
          'Comply with our legal obligations, where applicable — basis: legal obligation.',
        ],
        after: [
          'The legal bases above are a proposal [to be validated against the applicable law: Democratic Republic of the Congo, members’ countries of residence, and the European GDPR for residents of the European Union].',
        ],
      },
      {
        id: 'marketing',
        title: '4. Marketing communications (optional)',
        paragraphs: [
          'If you wish, you can tick a separate box to receive our news and information about YODINA’s activities. This box is never mandatory: your registration and your free programmes do not depend on this choice.',
          'Your email address is confirmed through a validation link before anything is sent. Every message includes a simple way to unsubscribe, and you can also withdraw your consent at any time by contacting us.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'destinataires',
        title: '5. Who receives your data?',
        paragraphs: ['Your data is neither sold nor handed over for advertising. It is accessible to:'],
        items: [
          'authorised YODINA staff (administrators with restricted, authenticated access);',
          'our technical service providers: Cloudflare (hosting of the site and API, database, network and Turnstile anti-bot check) and Resend (sending of confirmation and communication emails);',
          'SasPay, our payment provider, only if you pay for a representative mandate: your name, email address and the amount. YODINA never receives your Mobile Money code or card details;',
          'other approved members, only what you choose to show: your display name, your country and your messages in the discussions; and, if you turn it on in your profile, your city, occupation, introduction and WhatsApp number;',
          'the competent authorities, only where the law requires it.',
        ],
        after: [
          'If you join our WhatsApp group or follow our Facebook page, those services apply their own privacy policies.',
        ],
      },
      {
        id: 'transferts',
        title: '6. International transfers',
        paragraphs: [
          'Our providers may process data in countries other than your country of residence. We choose providers that commit by contract to protecting the data. [To be completed: references of the applicable transfer safeguards, depending on the providers retained.]',
        ],
        items: [],
        after: [],
      },
      {
        id: 'conservation',
        title: '7. How long do we keep your data? (proposal)',
        paragraphs: ['Proposed periods, [to be validated by YODINA’s management]:'],
        items: [
          'Registration and profile data: during your membership of the community, then [3 years] after your last activity, before deletion or anonymisation.',
          'Contact form messages: [12 months] after the last exchange.',
          'Marketing consent: until withdrawn; minimal proof of the withdrawal is then kept so that your choice is respected.',
          'Published testimonials: until you ask for removal.',
          'Technical security logs: short period, defined by the host.',
        ],
        after: ['You can ask for your data to be deleted at any time (see section 8).'],
      },
      {
        id: 'droits',
        title: '8. Your rights and how to exercise them',
        paragraphs: ['You have the following rights over your data:'],
        items: [
          'access: know which data we hold about you;',
          'rectification: have inaccurate data corrected;',
          'erasure: ask for your data to be deleted;',
          'objection and restriction: object to some processing or ask for it to be restricted;',
          'portability: receive your data in a common format, where applicable;',
          'withdrawal of consent at any time (marketing communications, testimonial), without affecting what took place before;',
          'complaint to the competent data protection authority.',
        ],
        after: [
          'To exercise your rights, contact us through the official contact details (phone numbers / WhatsApp, Facebook page, the Contact page form or email address [to be completed]). We may ask for reasonable proof of identity. We reply within [to be completed, for example 30 days].',
        ],
      },
      {
        id: 'mineurs',
        title: '9. Minors',
        paragraphs: [
          'Registration with YODINA is reserved for people aged at least {minAge}. If we find that a younger person has registered, we delete their record. A parent or guardian who believes a minor has submitted their data can contact us at any time.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'securite',
        title: '10. Security',
        paragraphs: ['We take reasonable measures to protect your data:'],
        items: [
          'encrypted connection (HTTPS) across the whole site;',
          'server-side data validation and queries protected against injection;',
          'administration access limited to authorised people, with strong authentication and separate roles;',
          'logging of sensitive administration actions;',
          'anti-bot protection on forms and collection limited to useful data.',
        ],
        after: [
          'No system is infallible, so we cannot guarantee absolute security. In the event of a data breach likely to affect you, we will inform you in accordance with the applicable law [to be completed].',
        ],
      },
      {
        id: 'cookies',
        title: '11. Cookies and trackers',
        paragraphs: [
          'The member space uses a single, strictly necessary cookie: it keeps you signed in for up to 30 days and is removed when you sign out.',
          'This site uses no tracking, advertising or third-party audience-measurement cookies. The anti-bot check (Cloudflare Turnstile) may use strictly necessary technical elements to protect forms. If we ever add a privacy-friendly audience-measurement tool, this policy will be updated before it is switched on.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'modifications',
        title: '12. Changes to this policy',
        paragraphs: [
          'We may update this policy. The version in force is shown at the top of the page. In case of an important change, we will inform you and, if necessary, ask for your agreement again.',
        ],
        items: [],
        after: [],
      },
    ],
  },
  terms: {
    eyebrow: 'Legal information',
    title: 'Terms of use',
    lead: 'These terms describe the rules for using the YODINA website and community. By registering, you accept them.',
    sections: [
      {
        id: 'objet',
        title: '1. Purpose',
        paragraphs: [
          'The YODINA website presents YODINA, the international community for development and opportunities, lets you register for free, choose support programmes and contact the team. These terms govern the use of the site and of the community.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'editeur',
        title: '2. Site publisher',
        paragraphs: ['The site is published by YODINA, City of Beni, North Kivu, Democratic Republic of the Congo.'],
        items: [
          'Legal name: [to be completed]',
          'Registration number / legal status: [to be completed]',
          'Legal representative / publication director: [to be completed]',
          'Hosting: Cloudflare, Inc. [address to be completed]',
        ],
        after: [],
      },
      {
        id: 'inscription',
        title: '3. Registration and eligibility',
        paragraphs: [
          'Registration is open to people aged at least {minAge}.',
          'You undertake to provide accurate and up-to-date information, to register only once and to tell us about any change to your contact details.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'gratuite',
        title: '4. Free of charge',
        paragraphs: [
          'Registration with YODINA and the three programmes presented as free (personal development, business and entrepreneurship, digital and technology) are free. No payment may be required to access them.',
          'The official representative mandate is optional and carries a representation fee. Its price, due dates and refund conditions are shown on the “Become a representative” page and communicated before any payment. This fee does not guarantee income, employment or financial profit.',
          'If other paid services were offered later, they would be clearly identified, announced with their price, and kept separate from the free offer.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'resultats',
        title: '5. No promise of results',
        paragraphs: [
          'YODINA offers learning, mutual-support and guidance activities. YODINA does not guarantee income, employment or the success of any project: results depend on each person’s commitment. Content and exchanges are educational and do not constitute personalised financial, legal or professional advice.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'conduite',
        title: '6. Rules of conduct',
        paragraphs: ['Within the community (site, WhatsApp group, activities), you undertake to:'],
        items: [
          'respect other members and the team, with no harassment, discrimination, threats or hate speech;',
          'not post unlawful, misleading or defamatory content;',
          'not impersonate another person or YODINA;',
          'not use the community for unsolicited canvassing, scams, pyramid schemes or spam;',
          'not disrupt the operation of the site (intrusion attempts, automated submissions, etc.).',
        ],
        after: [],
      },
      {
        id: 'propriete',
        title: '7. Intellectual property',
        paragraphs: [
          'The YODINA name and the site’s texts, graphics and content belong to YODINA or their authors. Any reproduction or reuse without prior written permission is prohibited, except uses allowed by law.',
          'If you entrust us with a testimonial or other content, you allow us to publish it only under the conditions you have accepted, and you may ask for its removal at any time.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'donnees',
        title: '8. Personal data',
        paragraphs: [
          'The processing of your personal data is described in our privacy policy, which forms part of these terms.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'tiers',
        title: '9. Third-party links and services',
        paragraphs: [
          'The site links to third-party services (WhatsApp, Facebook, etc.). YODINA is not responsible for their content or practices; they are subject to their own terms.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'responsabilite',
        title: '10. Availability and liability',
        paragraphs: [
          'We do our best to keep the site available and accurate, but it is provided “as is”: interruptions or errors may occur. To the extent permitted by law, YODINA is not liable for indirect damage resulting from the use of the site or from decisions taken on the basis of its content.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'suspension',
        title: '11. Suspension and exclusion',
        paragraphs: [
          'If these terms are not respected, YODINA may suspend or close a registration, having, where possible, invited the person to explain. You may also leave the community and ask for your data to be deleted at any time.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'modifications',
        title: '12. Changes to the terms',
        paragraphs: [
          'These terms may change. The version in force is shown at the top of the page; in case of an important change, we will inform you.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'droit',
        title: '13. Governing law and disputes',
        paragraphs: [
          'These terms are governed by [to be completed: applicable law]. In case of a dispute, we first favour an amicable solution; failing that, [to be completed: competent court].',
        ],
        items: [],
        after: [],
      },
      {
        id: 'contact',
        title: '14. Contact',
        paragraphs: [
          'For any question about these terms, use the official contact details shown at the bottom of the page or the form on the Contact page.',
        ],
        items: [],
        after: [],
      },
    ],
  },
};

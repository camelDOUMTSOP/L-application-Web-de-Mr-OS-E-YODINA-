import { OFFICIAL_CONTACTS, REPRESENTATIVE_TERMS, secondInstallmentDates, type Locale } from '@yodina/shared';

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const PROGRAM_NAMES: Record<Locale, Record<string, string>> = {
  fr: {
    personal_development: 'Développement personnel',
    business_entrepreneurship: 'Business et entrepreneuriat',
    digital_technology: 'Digital et technologie',
  },
  en: {
    personal_development: 'Personal development',
    business_entrepreneurship: 'Business and entrepreneurship',
    digital_technology: 'Digital and technology',
  },
};

const T = {
  fr: {
    tagline: 'Ensemble, apprenons, évoluons et construisons un avenir meilleur.',
    confirmSubject: 'Bienvenue dans la famille YODINA !',
    hello: (n: string) => `Bonjour ${n},`,
    welcome:
      "Nous sommes heureux de vous accueillir dans notre communauté. Votre inscription a bien été enregistrée.",
    idLabel: 'Votre identifiant membre',
    programsLabel: 'Accompagnements choisis',
    next: 'Rejoignez dès maintenant la communauté :',
    wa: 'Rejoindre le groupe WhatsApp',
    fb: 'Suivre notre page Facebook',
    contact: 'Nous contacter sur WhatsApp',
    thanks: 'Merci pour votre confiance et bienvenue dans l\'aventure YODINA !',
    dupSubject: 'Vous êtes déjà inscrit(e) chez YODINA',
    dupBody: 'Quelqu\'un (probablement vous) a tenté de s\'inscrire avec cette adresse email, mais elle est déjà enregistrée. Aucune nouvelle inscription n\'a été créée.',
    dupId: 'Votre identifiant membre est :',
    dupIgnore: 'Si ce n\'était pas vous, vous pouvez ignorer ce message.',
    optSubject: 'Confirmez votre souhait de recevoir les actualités YODINA',
    optBody: 'Vous avez demandé à recevoir des communications de YODINA (actualités, événements). Pour confirmer, cliquez sur le bouton ci-dessous. Sans confirmation, vous ne recevrez aucune communication promotionnelle.',
    optBtn: 'Je confirme',
    optIgnore: 'Si vous n\'êtes pas à l\'origine de cette demande, ignorez ce message.',
    contactSubject: (s: string) => `[YODINA] Nouveau message : ${s}`,
    linkSubject: 'Votre candidature de représentant est acceptée',
    linkBody: 'YODINA a accepté votre candidature de représentant officiel. Pour commencer votre mandat, réglez la première tranche avec votre lien personnel.',
    linkBtn: 'Voir les conditions et payer',
    linkPrivate: 'Ce lien est personnel : ne le partagez pas. Il servira aussi pour la deuxième tranche.',
    noGuarantee: 'Les frais de représentation ne garantissent ni revenus, ni emploi, ni bénéfices financiers.',
    receiptSubject: (n: string) => `Votre reçu YODINA ${n}`,
    receiptBody: 'Nous avons bien reçu votre paiement. Merci !',
    receipt: { number: 'Reçu n°', member: 'Identifiant membre', what: 'Objet', item: (n: number) => `Mandat de représentant officiel, tranche ${n} sur 2`, amount: 'Montant', fee: 'Frais de transaction', total: 'Total payé', date: 'Date' },
    secondDue: (d: string) => `La deuxième tranche est à régler avant le ${d}, avec un délai supplémentaire de ${REPRESENTATIVE_TERMS.graceDays} jours.`,
    receiptBtn: 'Voir mes paiements',
    loginSubject: 'Votre lien de connexion YODINA',
    loginBody: 'Voici votre lien personnel pour entrer dans votre espace membre. Il ne fonctionne qu’une seule fois et expire rapidement.',
    loginBtn: 'Entrer dans mon espace',
    loginIgnore: 'Ne partagez ce lien avec personne. Si vous n’avez rien demandé, ignorez ce message.',
    replySubject: (s: string) => `Réponse de YODINA : ${s}`,
    replyBody: 'L’administration de YODINA a répondu à votre message :',
    footer: 'YODINA — Communauté internationale de développement et d\'opportunités',
    unsub: 'Se désabonner des communications',
  },
  en: {
    tagline: 'Together, let us learn, grow and build a better future.',
    confirmSubject: 'Welcome to the YODINA family!',
    hello: (n: string) => `Hello ${n},`,
    welcome: 'We are delighted to welcome you to our community. Your registration has been recorded.',
    idLabel: 'Your member ID',
    programsLabel: 'Selected support programs',
    next: 'Join the community right now:',
    wa: 'Join the WhatsApp group',
    fb: 'Follow our Facebook page',
    contact: 'Contact us on WhatsApp',
    thanks: 'Thank you for your trust and welcome to the YODINA adventure!',
    dupSubject: 'You are already registered with YODINA',
    dupBody: 'Someone (probably you) tried to register with this email address, but it is already registered. No new registration was created.',
    dupId: 'Your member ID is:',
    dupIgnore: 'If this was not you, you can ignore this message.',
    optSubject: 'Confirm that you want to receive YODINA news',
    optBody: 'You asked to receive communications from YODINA (news, events). To confirm, click the button below. Without confirmation, you will not receive any promotional communication.',
    optBtn: 'I confirm',
    optIgnore: 'If you did not make this request, please ignore this message.',
    contactSubject: (s: string) => `[YODINA] New message: ${s}`,
    linkSubject: 'Your representative application is accepted',
    linkBody: 'YODINA has accepted your application as an official representative. To start your mandate, pay the first instalment with your personal link.',
    linkBtn: 'See the terms and pay',
    linkPrivate: 'This link is personal: do not share it. You will also use it for the second instalment.',
    noGuarantee: 'The representation fee does not guarantee income, employment or financial profit.',
    receiptSubject: (n: string) => `Your YODINA receipt ${n}`,
    receiptBody: 'We have received your payment. Thank you!',
    receipt: { number: 'Receipt no.', member: 'Member ID', what: 'Item', item: (n: number) => `Official representative mandate, instalment ${n} of 2`, amount: 'Amount', fee: 'Transaction fee', total: 'Total paid', date: 'Date' },
    secondDue: (d: string) => `The second instalment is due by ${d}, with an additional ${REPRESENTATIVE_TERMS.graceDays} days.`,
    receiptBtn: 'See my payments',
    loginSubject: 'Your YODINA sign-in link',
    loginBody: 'Here is your personal link to enter your member space. It works only once and expires quickly.',
    loginBtn: 'Enter my space',
    loginIgnore: 'Do not share this link with anyone. If you did not request it, ignore this message.',
    replySubject: (s: string) => `Reply from YODINA: ${s}`,
    replyBody: 'YODINA’s administration has replied to your message:',
    footer: 'YODINA — International community for development and opportunities',
    unsub: 'Unsubscribe from communications',
  },
} as const;

function layout(locale: Locale, body: string, footerExtra = ''): string {
  const t = T[locale];
  return `<!doctype html><html lang="${locale}"><body style="margin:0;background:#F1F5F9;font-family:Arial,Helvetica,sans-serif;color:#1B2A3B">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:12px;overflow:hidden">
<tr><td style="background:#12345A;padding:24px 28px"><div style="font-size:24px;font-weight:700;letter-spacing:3px;color:#fff">YODINA</div><div style="margin-top:4px;font-size:13px;color:#F4C542">Your Dream In Action</div></td></tr>
<tr><td style="padding:28px;font-size:16px;line-height:1.6">${body}</td></tr>
<tr><td style="background:#F1F5F9;padding:16px 28px;font-size:12px;color:#4A5B6E">${esc(t.footer)}<br>${esc(OFFICIAL_CONTACTS.address)}${footerExtra}</td></tr>
</table></td></tr></table></body></html>`;
}

const button = (href: string, label: string, bg = '#12345A', fg = '#fff') =>
  `<a href="${esc(href)}" style="display:inline-block;margin:6px 8px 6px 0;padding:12px 22px;background:${bg};color:${fg};text-decoration:none;border-radius:999px;font-weight:700;font-size:15px">${esc(label)}</a>`;

export function renderConfirmation(
  locale: Locale,
  m: { fullName: string; memberCode: string; programs: string[] },
): RenderedEmail {
  const t = T[locale];
  const names = m.programs.map((p) => PROGRAM_NAMES[locale][p] ?? p);
  const html = layout(
    locale,
    `<p>${esc(t.hello(m.fullName))}</p><p>${esc(t.welcome)}</p>
<p style="margin:20px 0;padding:14px 18px;background:#FDF2CC;border-radius:8px"><strong>${esc(t.idLabel)} :</strong> <span style="font-size:20px;font-weight:700;letter-spacing:1px;color:#12345A">${esc(m.memberCode)}</span></p>
<p><strong>${esc(t.programsLabel)} :</strong></p><ul>${names.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
<p>${esc(t.next)}</p>
<p>${button(OFFICIAL_CONTACTS.whatsappGroup, t.wa, '#16A36A')}${button(OFFICIAL_CONTACTS.facebook, t.fb)}${button(OFFICIAL_CONTACTS.phones[0].whatsapp, t.contact, '#38BDF8', '#0B2340')}</p>
<p>${esc(t.thanks)}</p><p style="color:#4A5B6E;font-style:italic">${esc(t.tagline)}</p>`,
  );
  const text = [
    t.hello(m.fullName), '', t.welcome, '', `${t.idLabel} : ${m.memberCode}`, `${t.programsLabel} : ${names.join(', ')}`, '',
    `${t.wa} : ${OFFICIAL_CONTACTS.whatsappGroup}`, `${t.fb} : ${OFFICIAL_CONTACTS.facebook}`, '', t.thanks,
  ].join('\n');
  return { subject: t.confirmSubject, html, text };
}

export function renderDuplicate(locale: Locale, m: { fullName: string; memberCode: string }): RenderedEmail {
  const t = T[locale];
  const html = layout(
    locale,
    `<p>${esc(t.hello(m.fullName))}</p><p>${esc(t.dupBody)}</p><p>${esc(t.dupId)} <strong style="color:#12345A">${esc(m.memberCode)}</strong></p><p style="color:#4A5B6E">${esc(t.dupIgnore)}</p>`,
  );
  return { subject: t.dupSubject, html, text: `${t.hello(m.fullName)}\n\n${t.dupBody}\n${t.dupId} ${m.memberCode}\n\n${t.dupIgnore}` };
}

export function renderMarketingOptin(locale: Locale, confirmUrl: string, unsubscribeUrl: string): RenderedEmail {
  const t = T[locale];
  const html = layout(
    locale,
    `<p>${esc(t.optBody)}</p><p>${button(confirmUrl, t.optBtn, '#16A36A')}</p><p style="color:#4A5B6E">${esc(t.optIgnore)}</p>`,
    `<br><a href="${esc(unsubscribeUrl)}" style="color:#4A5B6E">${esc(t.unsub)}</a>`,
  );
  return { subject: t.optSubject, html, text: `${t.optBody}\n\n${confirmUrl}\n\n${t.optIgnore}\n${t.unsub}: ${unsubscribeUrl}` };
}

export function renderContactNotification(
  locale: Locale,
  m: { name: string; email: string; subject: string; message: string },
): RenderedEmail {
  const t = T[locale];
  const html = layout(
    locale,
    `<p><strong>${esc(m.name)}</strong> &lt;${esc(m.email)}&gt;</p><p><strong>${esc(m.subject)}</strong></p><p style="white-space:pre-wrap">${esc(m.message)}</p>`,
  );
  return { subject: t.contactSubject(m.subject.replace(/[\r\n]+/g, ' ')), html, text: `${m.name} <${m.email}>\n\n${m.subject}\n\n${m.message}` };
}

export function renderPaymentLink(locale: Locale, m: { fullName: string; url: string }): RenderedEmail {
  const t = T[locale];
  const html = layout(
    locale,
    `<p>${esc(t.hello(m.fullName))}</p><p>${esc(t.linkBody)}</p><p>${button(m.url, t.linkBtn)}</p><p>${esc(t.linkPrivate)}</p><p style="color:#4A5B6E">${esc(t.noGuarantee)}</p>`,
  );
  return { subject: t.linkSubject, html, text: [t.hello(m.fullName), '', t.linkBody, '', m.url, '', t.linkPrivate, t.noGuarantee].join('\n') };
}

export function renderPaymentReceipt(
  locale: Locale,
  r: {
    fullName: string; memberCode: string; url: string; receiptNumber: string; installment: number;
    currency: string; amountMinor: number; feeMinor: number; chargedMinor: number; paidAt: string;
  },
): RenderedEmail {
  const t = T[locale];
  const money = (minor: number) => `${new Intl.NumberFormat(locale, { minimumFractionDigits: 2 }).format(minor / 100)} ${r.currency}`;
  const date = (iso: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso));
  const rows: [string, string][] = [
    [t.receipt.number, r.receiptNumber],
    [t.receipt.member, r.memberCode],
    [t.receipt.what, t.receipt.item(r.installment)],
    [t.receipt.date, date(r.paidAt)],
    [t.receipt.amount, money(r.amountMinor)],
    [t.receipt.fee, money(r.feeMinor)],
    [t.receipt.total, money(r.chargedMinor)],
  ];
  const due = r.installment === 1 ? t.secondDue(date(secondInstallmentDates(r.paidAt).dueAt)) : '';
  const html = layout(
    locale,
    `<p>${esc(t.hello(r.fullName))}</p><p>${esc(t.receiptBody)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;border-top:1px solid #D9E1EA">${rows
      .map(([k, v]) => `<tr><td style="padding:8px 0;border-bottom:1px solid #D9E1EA;color:#4A5B6E">${esc(k)}</td><td align="right" style="padding:8px 0;border-bottom:1px solid #D9E1EA;font-weight:700">${esc(v)}</td></tr>`)
      .join('')}</table>${due ? `<p>${esc(due)}</p>` : ''}<p>${button(r.url, t.receiptBtn)}</p>`,
  );
  return {
    subject: t.receiptSubject(r.receiptNumber),
    html,
    text: [t.hello(r.fullName), '', t.receiptBody, '', ...rows.map(([k, v]) => `${k} : ${v}`), '', due, r.url].join('\n'),
  };
}

export function renderMemberLogin(locale: Locale, m: { fullName: string; url: string }): RenderedEmail {
  const t = T[locale];
  const html = layout(locale, `<p>${esc(t.hello(m.fullName))}</p><p>${esc(t.loginBody)}</p><p>${button(m.url, t.loginBtn)}</p><p style="color:#4A5B6E">${esc(t.loginIgnore)}</p>`);
  return { subject: t.loginSubject, html, text: [t.hello(m.fullName), '', t.loginBody, '', m.url, '', t.loginIgnore].join('\n') };
}

export function renderMessageReply(locale: Locale, m: { name: string; subject: string; reply: string }): RenderedEmail {
  const t = T[locale];
  const html = layout(locale, `<p>${esc(t.hello(m.name))}</p><p>${esc(t.replyBody)}</p><p style="white-space:pre-wrap;padding:14px 18px;background:#F1F5F9;border-radius:8px">${esc(m.reply)}</p>`);
  return { subject: t.replySubject(m.subject.replace(/[\r\n]+/g, ' ')), html, text: [t.hello(m.name), '', t.replyBody, '', m.reply].join('\n') };
}

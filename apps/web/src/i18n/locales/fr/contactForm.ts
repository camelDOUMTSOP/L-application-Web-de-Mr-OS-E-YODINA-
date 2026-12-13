export const contactForm = {
  formLabel: 'Formulaire de contact',
  intro: 'Toutes les questions sont obligatoires. Nous vous répondons dès que possible.',
  fields: {
    name: { label: 'Nom et prénom', placeholder: 'Votre prénom et votre nom' },
    email: {
      label: 'Adresse e-mail',
      hint: 'C’est à cette adresse que nous vous répondrons.',
      placeholder: 'nom@exemple.com',
    },
    subject: { label: 'Sujet', placeholder: 'De quoi voulez-vous parler ?' },
    message: { label: 'Votre message', placeholder: 'Écrivez votre message ici' },
  },
  fieldLabels: {
    name: 'Nom et prénom',
    email: 'Adresse e-mail',
    subject: 'Sujet',
    message: 'Message',
    turnstileToken: 'Vérification de sécurité',
  },
  submit: 'Envoyer le message',
  sending: 'Envoi en cours…',
  success: {
    title: 'Message envoyé',
    text: 'Merci ! Nous avons bien reçu votre message et nous vous répondrons dès que possible.',
    again: 'Envoyer un autre message',
  },
  errors: {
    validation: 'Certaines informations n’ont pas été acceptées. Vérifiez les champs signalés.',
    turnstile: 'La vérification de sécurité a échoué. Veuillez la refaire, puis renvoyer votre message.',
    rateLimited: 'Trop de messages en peu de temps. Patientez quelques minutes, puis réessayez.',
    network: 'Connexion impossible. Vérifiez votre connexion Internet, puis réessayez. Votre message est conservé.',
    unknown: 'Un problème est survenu de notre côté. Votre message est conservé : réessayez dans un instant.',
  },
};

/**
 * Textes juridiques — VERSION PROJET.
 * À faire relire et valider par la direction de YODINA (et un conseil juridique) avant publication.
 * Les passages entre [crochets] sont des champs « à compléter » mis en évidence à l'affichage.
 * `{minAge}` et `{version}` sont remplacés à l'exécution (MIN_AGE / LEGAL_VERSION de @yodina/shared).
 */
export interface LegalSection {
  id: string;
  title: string;
  paragraphs: string[];
  items: string[];
  after: string[];
}

export interface LegalDocument {
  eyebrow: string;
  title: string;
  lead: string;
  sections: LegalSection[];
}

export interface LegalDict {
  draftBanner: string;
  versionLabel: string;
  placeholderNote: string;
  tocLabel: string;
  backToTop: string;
  privacy: LegalDocument;
  terms: LegalDocument;
}

export const legal: LegalDict = {
  draftBanner: 'Version projet — à faire relire et valider par la direction de YODINA avant publication.',
  versionLabel: 'Version des textes : {version}',
  placeholderNote: 'Les passages entre [crochets] sont à compléter par YODINA.',
  tocLabel: 'Sommaire',
  backToTop: 'Haut de page',
  privacy: {
    eyebrow: 'Informations légales',
    title: 'Politique de confidentialité',
    lead: 'Cette politique explique quelles données personnelles YODINA collecte lorsque vous utilisez ce site, pourquoi, comment elles sont protégées et comment exercer vos droits.',
    sections: [
      {
        id: 'responsable',
        title: '1. Qui est responsable de vos données ?',
        paragraphs: [
          'Le responsable du traitement est YODINA, communauté internationale de développement et d’opportunités, dont l’adresse est : Ville de Beni, Nord-Kivu, République démocratique du Congo.',
        ],
        items: [
          'Dénomination légale : [à compléter]',
          'Numéro d’enregistrement / statut juridique : [à compléter]',
          'Représentant légal : [à compléter]',
          'Adresse e-mail de contact pour les données personnelles : [à compléter]',
        ],
        after: [
          'En attendant, vous pouvez nous joindre par les coordonnées officielles indiquées en bas de chaque page (téléphones et WhatsApp, page Facebook) ou par le formulaire de la page Contact.',
        ],
      },
      {
        id: 'donnees',
        title: '2. Quelles données collectons-nous ?',
        paragraphs: ['Nous ne collectons que les données utiles aux finalités décrites plus bas.'],
        items: [
          'Formulaire d’inscription — identité et contact : nom et prénom, adresse e-mail, pays de résidence, ville, numéro WhatsApp.',
          'Formulaire d’inscription — profil : profession, centres d’intérêt.',
          'Formulaire d’inscription — motivations et objectifs : motivations, objectif principal et précisions éventuelles, niveau d’expérience, disponibilité hebdomadaire, objectif à douze mois.',
          'Formulaire d’inscription — accompagnements choisis (développement personnel, business et entrepreneuriat, digital et technologie).',
          'Formulaire d’inscription — participation : types de participation souhaités, niveau d’engagement.',
          'Formulaire d’inscription — représentation locale (facultatif) : intérêt, pays, ville, motivation, expérience et contribution envisagée.',
          'Consentements : acceptation des conditions d’utilisation, de la politique de confidentialité et du traitement des données, avec la date et la version des textes acceptés ; consentement facultatif aux communications marketing, enregistré séparément.',
          'Formulaire de contact : nom, adresse e-mail et contenu de votre message.',
          'Témoignages (uniquement si vous en donnez un) : nom d’affichage, pays et texte, publiés avec votre accord explicite.',
          'Données techniques strictement nécessaires au fonctionnement et à la sécurité du site (par exemple l’adresse IP et des journaux techniques traités par notre hébergeur), ainsi que le résultat de la vérification anti-robot.',
        ],
        after: [
          'Nous ne demandons aucune donnée sensible (origine, santé, opinions, etc.). Merci de ne pas en saisir dans les champs libres.',
        ],
      },
      {
        id: 'finalites',
        title: '3. Pourquoi utilisons-nous vos données ? (finalités et bases légales)',
        paragraphs: [],
        items: [
          'Traiter votre inscription, créer votre dossier de membre et vous confirmer votre arrivée — base : votre demande d’adhésion et l’intérêt légitime de YODINA à gérer sa communauté.',
          'Vous contacter par e-mail ou WhatsApp pour vous accueillir, vous orienter vers vos accompagnements et organiser la vie de la communauté — base : votre demande d’adhésion.',
          'Répondre à vos messages envoyés via le formulaire de contact — base : votre demande.',
          'Organiser et améliorer nos accompagnements, produire des statistiques internes (par pays, par accompagnement, etc.) — base : intérêt légitime.',
          'Étudier les candidatures à la représentation locale, lorsque vous avez indiqué votre intérêt — base : votre demande.',
          'Assurer la sécurité du site, prévenir les abus et les envois automatisés — base : intérêt légitime.',
          'Vous envoyer des informations et actualités de YODINA — base : votre consentement facultatif, distinct de l’inscription (voir section 4).',
          'Publier un témoignage — base : votre consentement explicite, retirable à tout moment.',
          'Respecter nos obligations légales, le cas échéant — base : obligation légale.',
        ],
        after: [
          'Les bases légales ci-dessus sont une proposition [à faire valider selon le droit applicable : République démocratique du Congo, pays de résidence des membres, et règlement européen RGPD pour les résidents de l’Union européenne].',
        ],
      },
      {
        id: 'marketing',
        title: '4. Communications marketing (facultatif)',
        paragraphs: [
          'Vous pouvez, si vous le souhaitez, cocher une case distincte pour recevoir nos actualités et informations sur les activités de YODINA. Cette case n’est jamais obligatoire : votre inscription et vos accompagnements gratuits ne dépendent pas de ce choix.',
          'Votre adresse e-mail est confirmée par un lien de validation avant tout envoi. Chaque message comporte un moyen simple de vous désabonner, et vous pouvez aussi retirer votre consentement à tout moment en nous contactant.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'destinataires',
        title: '5. Qui reçoit vos données ?',
        paragraphs: ['Vos données ne sont ni vendues ni cédées à des fins publicitaires. Elles sont accessibles :'],
        items: [
          'au personnel habilité de YODINA (administrateurs disposant d’un accès restreint et authentifié) ;',
          'à nos sous-traitants techniques : Cloudflare (hébergement du site et de l’API, base de données, réseau et vérification anti-robot Turnstile) et Resend (envoi des e-mails de confirmation et de communication) ;',
          'à SasPay, prestataire de paiement, uniquement si vous payez un mandat de représentant : votre nom, votre adresse e-mail et le montant. YODINA ne reçoit ni votre code Mobile Money ni les données de votre carte ;',
          'aux autres membres validés, uniquement ce que vous choisissez de montrer : votre nom affiché, votre pays et vos messages dans les discussions ; et, si vous l’activez dans votre profil, votre ville, votre situation, votre présentation et votre numéro WhatsApp ;',
          'aux autorités compétentes, uniquement si la loi l’exige.',
        ],
        after: [
          'Si vous rejoignez notre groupe WhatsApp ou suivez notre page Facebook, ces services appliquent leurs propres politiques de confidentialité.',
        ],
      },
      {
        id: 'transferts',
        title: '6. Transferts internationaux',
        paragraphs: [
          'Nos prestataires peuvent traiter les données dans des pays différents de votre pays de résidence. Nous choisissons des prestataires qui s’engagent contractuellement à protéger les données. [À compléter : références des garanties de transfert applicables, selon les prestataires retenus.]',
        ],
        items: [],
        after: [],
      },
      {
        id: 'conservation',
        title: '7. Combien de temps conservons-nous vos données ? (proposition)',
        paragraphs: ['Durées proposées, [à valider par la direction de YODINA] :'],
        items: [
          'Données d’inscription et de profil : pendant votre appartenance à la communauté, puis [3 ans] après votre dernière activité, avant suppression ou anonymisation.',
          'Messages du formulaire de contact : [12 mois] après le dernier échange.',
          'Consentement marketing : jusqu’à son retrait ; une preuve minimale du retrait est ensuite conservée pour respecter votre choix.',
          'Témoignages publiés : jusqu’à votre demande de retrait.',
          'Journaux techniques de sécurité : durée courte, définie par l’hébergeur.',
        ],
        after: [
          'Vous pouvez demander la suppression de vos données à tout moment (voir section 8).',
        ],
      },
      {
        id: 'droits',
        title: '8. Vos droits et comment les exercer',
        paragraphs: ['Vous disposez des droits suivants sur vos données :'],
        items: [
          'accès : savoir quelles données nous détenons sur vous ;',
          'rectification : faire corriger des données inexactes ;',
          'effacement : demander la suppression de vos données ;',
          'opposition et limitation : vous opposer à certains traitements ou demander leur limitation ;',
          'portabilité : récupérer vos données dans un format courant, lorsque c’est applicable ;',
          'retrait du consentement à tout moment (communications marketing, témoignage), sans effet sur ce qui a eu lieu avant ;',
          'réclamation auprès de l’autorité de protection des données compétente.',
        ],
        after: [
          'Pour exercer vos droits, contactez-nous via les coordonnées officielles (téléphones / WhatsApp, page Facebook, formulaire de la page Contact ou adresse e-mail [à compléter]). Nous pouvons vous demander une vérification d’identité raisonnable. Nous répondons dans un délai de [à compléter, par exemple 30 jours].',
        ],
      },
      {
        id: 'mineurs',
        title: '9. Mineurs',
        paragraphs: [
          'L’inscription à YODINA est réservée aux personnes âgées d’au moins {minAge} ans. Si nous constatons qu’une personne plus jeune s’est inscrite, nous supprimons son dossier. Un parent ou tuteur qui pense qu’un mineur a transmis ses données peut nous contacter à tout moment.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'securite',
        title: '10. Sécurité',
        paragraphs: ['Nous prenons des mesures raisonnables pour protéger vos données :'],
        items: [
          'connexion chiffrée (HTTPS) sur l’ensemble du site ;',
          'validation des données côté serveur et requêtes protégées contre les injections ;',
          'accès à l’administration limité aux personnes autorisées, avec authentification renforcée et rôles distincts ;',
          'journalisation des actions d’administration sensibles ;',
          'protection anti-robot sur les formulaires et limitation du volume de collecte aux données utiles.',
        ],
        after: [
          'Aucun système n’étant infaillible, nous ne pouvons garantir une sécurité absolue. En cas de violation de données susceptible de vous affecter, nous vous en informerons conformément à la loi applicable [à compléter].',
        ],
      },
      {
        id: 'cookies',
        title: '11. Cookies et traceurs',
        paragraphs: [
          'L’espace membre utilise un seul cookie, strictement nécessaire : il vous garde connecté pendant 30 jours au maximum et disparaît quand vous vous déconnectez.',
          'Ce site n’utilise aucun cookie de suivi, de publicité ou de mesure d’audience tiers. La vérification anti-robot (Cloudflare Turnstile) peut utiliser des éléments techniques strictement nécessaires pour protéger les formulaires. Si nous ajoutons un jour un outil de mesure d’audience respectueux de la vie privée, cette politique sera mise à jour avant son activation.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'modifications',
        title: '12. Modifications de cette politique',
        paragraphs: [
          'Nous pouvons faire évoluer cette politique. La version en vigueur est indiquée en haut de page. En cas de changement important, nous vous en informerons et, si nécessaire, nous vous demanderons de nouveau votre accord.',
        ],
        items: [],
        after: [],
      },
    ],
  },
  terms: {
    eyebrow: 'Informations légales',
    title: 'Conditions d’utilisation',
    lead: 'Ces conditions décrivent les règles d’utilisation du site YODINA et de la communauté. En vous inscrivant, vous les acceptez.',
    sections: [
      {
        id: 'objet',
        title: '1. Objet',
        paragraphs: [
          'Le site YODINA présente la communauté internationale de développement et d’opportunités YODINA, permet de s’y inscrire gratuitement, de choisir des accompagnements et de contacter l’équipe. Ces conditions encadrent l’usage du site et de la communauté.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'editeur',
        title: '2. Éditeur du site',
        paragraphs: ['Le site est édité par YODINA, Ville de Beni, Nord-Kivu, République démocratique du Congo.'],
        items: [
          'Dénomination légale : [à compléter]',
          'Numéro d’enregistrement / statut juridique : [à compléter]',
          'Représentant légal / directeur de la publication : [à compléter]',
          'Hébergement : Cloudflare, Inc. [adresse à compléter]',
        ],
        after: [],
      },
      {
        id: 'inscription',
        title: '3. Inscription et conditions d’accès',
        paragraphs: [
          'L’inscription est ouverte aux personnes âgées d’au moins {minAge} ans.',
          'Vous vous engagez à fournir des informations exactes et à jour, à ne vous inscrire qu’une seule fois et à nous signaler tout changement de coordonnées.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'gratuite',
        title: '4. Gratuité',
        paragraphs: [
          'L’inscription à YODINA et les trois accompagnements présentés comme gratuits (développement personnel, business et entrepreneuriat, digital et technologie) sont gratuits. Aucun paiement ne peut être exigé pour y accéder.',
          'Le mandat de représentant officiel est facultatif et comporte des frais de représentation. Son prix, ses échéances et ses conditions de remboursement sont indiqués sur la page « Devenir représentant » et communiqués avant tout paiement. Ces frais ne garantissent ni revenus, ni emploi, ni bénéfices financiers.',
          'Si d’autres services payants étaient proposés ultérieurement, ils seraient clairement identifiés, annoncés avec leur prix, et séparés de l’offre gratuite.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'resultats',
        title: '5. Aucune promesse de résultat',
        paragraphs: [
          'YODINA propose des activités d’apprentissage, d’entraide et d’accompagnement. YODINA ne garantit ni revenus, ni emploi, ni réussite d’un projet : les résultats dépendent de l’engagement de chacun. Les contenus et échanges ont une visée éducative et ne constituent pas un conseil financier, juridique ou professionnel personnalisé.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'conduite',
        title: '6. Règles de conduite',
        paragraphs: ['Dans la communauté (site, groupe WhatsApp, activités), vous vous engagez à :'],
        items: [
          'respecter les autres membres et l’équipe, sans harcèlement, discrimination, menaces ni propos haineux ;',
          'ne pas publier de contenu illicite, trompeur ou diffamatoire ;',
          'ne pas usurper l’identité d’une autre personne ni de YODINA ;',
          'ne pas utiliser la communauté pour du démarchage non sollicité, des arnaques, des pyramides financières ou du spam ;',
          'ne pas perturber le fonctionnement du site (tentatives d’intrusion, envois automatisés, etc.).',
        ],
        after: [],
      },
      {
        id: 'propriete',
        title: '7. Propriété intellectuelle',
        paragraphs: [
          'Le nom YODINA, les textes, graphismes et contenus du site appartiennent à YODINA ou à leurs auteurs. Toute reproduction ou réutilisation sans autorisation écrite préalable est interdite, hors usages permis par la loi.',
          'Si vous nous confiez un témoignage ou un contenu, vous nous autorisez à le publier uniquement dans les conditions que vous avez acceptées, et vous pouvez demander son retrait à tout moment.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'donnees',
        title: '8. Données personnelles',
        paragraphs: [
          'Le traitement de vos données personnelles est décrit dans notre politique de confidentialité, qui fait partie de ces conditions.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'tiers',
        title: '9. Liens et services tiers',
        paragraphs: [
          'Le site renvoie vers des services tiers (WhatsApp, Facebook, etc.). YODINA n’est pas responsable de leur contenu ni de leurs pratiques ; ils sont soumis à leurs propres conditions.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'responsabilite',
        title: '10. Disponibilité et responsabilité',
        paragraphs: [
          'Nous faisons notre possible pour que le site soit disponible et exact, mais il est fourni « en l’état » : des interruptions ou erreurs peuvent survenir. Dans la mesure permise par la loi, YODINA n’est pas responsable des dommages indirects résultant de l’usage du site ou de décisions prises sur la base de ses contenus.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'suspension',
        title: '11. Suspension et exclusion',
        paragraphs: [
          'En cas de non-respect de ces conditions, YODINA peut suspendre ou clôturer une inscription, après avoir, si possible, invité la personne à s’expliquer. Vous pouvez aussi quitter la communauté et demander la suppression de vos données à tout moment.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'modifications',
        title: '12. Modification des conditions',
        paragraphs: [
          'Ces conditions peuvent évoluer. La version en vigueur est indiquée en haut de page ; en cas de changement important, nous vous en informerons.',
        ],
        items: [],
        after: [],
      },
      {
        id: 'droit',
        title: '13. Droit applicable et litiges',
        paragraphs: [
          'Ces conditions sont régies par [à compléter : droit applicable]. En cas de litige, nous privilégions d’abord une solution amiable ; à défaut, [à compléter : juridiction compétente].',
        ],
        items: [],
        after: [],
      },
      {
        id: 'contact',
        title: '14. Contact',
        paragraphs: [
          'Pour toute question sur ces conditions, utilisez les coordonnées officielles indiquées en bas de page ou le formulaire de la page Contact.',
        ],
        items: [],
        after: [],
      },
    ],
  },
};

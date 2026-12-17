# Exploitation, sauvegardes, RGPD

## Sauvegarde et restauration (D1)
- **Time Travel** (restauration à un instant donné, 30 jours) :
  `npx wrangler d1 time-travel info yodina` · `npx wrangler d1 time-travel restore yodina --timestamp=<ISO>`
- **Export complet** (à planifier chaque semaine, à stocker hors Cloudflare, chiffré) :
  `npx wrangler d1 export yodina --remote --output=backup-$(date +%F).sql`
- **Restauration depuis un export** : créer une base vide, `npx wrangler d1 execute <base> --remote --file=backup.sql`.
- Tester une restauration au moins une fois avant le lancement et à chaque trimestre.

## Droits des personnes (RGPD)
- **Accès / rectification** : à la demande par email/WhatsApp ; l'administrateur consulte la fiche et corrige via la base (procédure documentée par la direction).
- **Effacement** : anonymiser le membre, par exemple
  `UPDATE members SET full_name='Supprimé', email='deleted-<id>@invalid', email_normalized='deleted-<id>@invalid', whatsapp_e164='+0', city='-', twelve_month_goal='-', objective_details=NULL, admin_note=NULL, deleted_at=<now> WHERE id='<id>';`
  puis supprimer ses lignes `member_choices`. Journaliser la demande hors base (registre interne).
- **Conservation proposée** : inscriptions actives conservées tant que le membre reste actif ; rejetées/archivées : 12 mois ; messages de contact : 12 mois ; `email_outbox` : purge des lignes `sent` de plus de 90 jours. **À valider par la direction.**

## Surveillance et maintenance
- Logs Worker : tableau de bord Cloudflare (`observability` activé) — les logs ne contiennent pas de données personnelles.
- Emails bloqués : `SELECT type, status, attempts, last_error FROM email_outbox WHERE status <> 'sent';`
- Dépendances : `npm audit` et mise à jour mensuelle ; la CI exécute typecheck, lint, tests, build, e2e.
- Ajouter un administrateur : GitHub → *Actions* → **Ajouter un administrateur** → *Run workflow* (adresse e-mail, rôle).
  L'adresse n'est pas écrite dans le dépôt. **Ensuite**, l'ajouter à la politique Cloudflare Access « Administrateurs YODINA »
  (Zero Trust → Stratégies), sinon elle ne pourra pas se connecter.
- Retirer un administrateur : le désactiver (`is_active = 0`) et le retirer de la politique Access.

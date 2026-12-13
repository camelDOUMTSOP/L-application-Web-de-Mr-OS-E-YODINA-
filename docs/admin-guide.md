# Guide d'administration

Accès : `https://admin.<domaine>` → connexion Cloudflare Access (email autorisé + code reçu). Rôles :

| Rôle | Droits |
|---|---|
| `viewer` | Consulter tableau de bord, membres, messages, témoignages |
| `manager` | + changer les statuts, notes, messages, témoignages, **exporter en CSV** |
| `owner` | + journal d'audit |

- **Tableau de bord** : total, nouvelles inscriptions (7/30 j), en attente, intérêt pour la représentation, répartitions (pays, profession, programmes, participation, disponibilité, niveau).
- **Membres** : recherche (nom, email, identifiant, ville, téléphone) et filtres ; **fiche** avec toutes les réponses, consentements datés, alerte si le numéro WhatsApp est partagé.
- **Statut** : `pending → approved/rejected/archived`. **Représentation** : `interested → under_review → approved/declined` (décision humaine, jamais automatique).
- **Export CSV** : respecte les filtres ; sans textes libres (minimisation) ; chaque export est journalisé. Le fichier contient des données personnelles : le stocker de façon sécurisée et le supprimer après usage.
- **Témoignages** : un témoignage n'est publiable qu'avec le consentement de la personne (case obligatoire). Ne jamais publier de faux témoignage.

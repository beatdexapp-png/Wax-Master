# Adresse de repli WaxDrop : https://waxdrop-fr.netlify.app (préparée le 30/11/2026, PAS en ligne)

Pourquoi : waxdrop.fr est suspendu au registre AFNIC (clientHold depuis le 27/11), Safari affiche « impossible d'ouvrir la page ».
Le site (GitHub Pages) et le serveur (Supabase) marchent. Il manque juste une adresse joignable.

Cette branche (repli/netlify-2026-11-30) = main + 4 liens de partage qui suivent l'adresse courante
(image de story, lien « Partager », code de label, bouton « Copier le lien » de l'écran d'installation).
Sur waxdrop.fr rien ne change (même texte qu'avant). Cache sw : waxdrop-v78-repli.

## Activer (après le oui d'Alexi), dans cet ordre
1. Supabase > Authentication > URL Configuration > Redirect URLs : ajouter `https://waxdrop-fr.netlify.app/**`
   (sans ça, la connexion Google et le lien « mot de passe oublié » renvoient vers waxdrop.fr, qui est mort).
   Ne PAS changer la Site URL (waxdrop.fr), pour que tout revienne tout seul quand le domaine sera rétabli.
2. Netlify (équipe Beat Dex Team, déjà connectée) : créer le site `waxdrop-fr` et déployer le dossier de cette branche
   (publish = « . », pas de build ; netlify.toml déjà dans le dépôt).
3. Stripe (facultatif mais conseillé) : dans les 7 liens de paiement, « Après le paiement » → remplacer
   `https://waxdrop.fr/` par `https://waxdrop-fr.netlify.app/` (garder le `?paye=…` tel quel).
   Sans ça, le paiement et le crédit marchent quand même (webhook), seule la page de retour est morte.
4. Google Cloud : rien à faire (le retour Google passe par ptoncebyqakclxqnmlzk.supabase.co/auth/v1/callback).
5. Prévenir les joueurs (TikTok/Instagram/Discord) : à décider par Alexi, rien n'est publié.

## Ce que les joueurs vivent sur l'adresse de repli
- Leur compte et leur collection sont sur le serveur : il suffit de se reconnecter (e-mail ou Google).
- La session, le catalogue en cache et l'appli « écran d'accueil » sont liés à l'adresse : à refaire une fois
  (reconnexion, catalogue retéléchargé ~3 Mo, réinstallation sur l'écran d'accueil si voulu).
- Notifications push : à réactiver depuis la nouvelle adresse.

## Revenir à waxdrop.fr quand le domaine est rétabli
Rien à défaire côté serveur. Supprimer (ou laisser) le site Netlify, retirer l'URL de repli de Supabase si voulu,
remettre les liens Stripe sur waxdrop.fr. main n'a jamais reçu cette branche.

## Coût
Netlify gratuit : quota mensuel limité (bande passante en crédits). catalog.json pèse ~3 Mo compressé par nouveau
joueur : à surveiller si le trafic remonte fort (~quelques milliers de premiers chargements par mois tiennent).

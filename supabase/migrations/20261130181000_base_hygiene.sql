-- 30/11/2026 (vérif complète) : conseils Supabase réparables sans effet pour les joueurs.
-- 1) Politiques RLS wallets_own et purchases_own : auth.uid() évalué une fois par requête au lieu d'une fois par ligne (advisor auth_rls_initplan).
alter policy wallets_own on public.wallets using (uid = (select auth.uid()));
alter policy purchases_own on public.purchases using (uid = (select auth.uid()));
-- 2) Index en double sur bourse_trades : bt_card et bt_card_ts sont identiques (card, ts). On garde bt_card_ts.
drop index if exists public.bt_card;
-- 3) Fonctions de maintenance lourdes (46 s et 25 s) appelables par n'importe quel joueur connecté : réservées au serveur (cron = postgres).
--    Repris tel quel de 20261104122000_securite_classement.sql (validé par Alexi le 05/11), le client ne les appelle pas.
revoke execute on function public.catalog_cache_refresh() from anon, authenticated, public;
revoke execute on function public.cards_sync_st() from anon, authenticated, public;

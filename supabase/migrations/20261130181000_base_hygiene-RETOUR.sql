-- Retour arrière de 20261130181000_base_hygiene.sql
alter policy wallets_own on public.wallets using (uid = auth.uid());
alter policy purchases_own on public.purchases using (uid = auth.uid());
create index if not exists bt_card on public.bourse_trades using btree (card, ts);
grant execute on function public.catalog_cache_refresh() to authenticated;
grant execute on function public.cards_sync_st() to authenticated;

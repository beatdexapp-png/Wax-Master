-- 30/11/2026 (vérif complète) : Bourse plus rapide, même résultat au chiffre près.
-- bourse_list calculait 440 prix un par un (40 sons x 11 points) : 0,9 à 3 s par appel, souvent coupé à 8 s (erreurs 500).
-- Ici : liste des 40 sons d'abord, puis les prix en lot (card_values sur les 40 à la fois, 10 appels au lieu de 440).
-- bourse_up : même principe (160 prix un par un -> 2 appels en lot).
-- Retour arrière : supabase/migrations/20261130180000_bourse_vitesse-RETOUR.sql
create or replace function public.bourse_list(p_f text default 'hot'::text, p_q text default null::text, p_r integer default null::integer)
 returns jsonb language plpgsql stable security definer set search_path to ''
as $function$
declare v_uid uuid := auth.uid(); own jsonb; d jsonb; rows jsonb; ix numeric; ids text[]; v_pro boolean;
begin
  if v_uid is null then raise exception 'Connexion requise'; end if;
  select w.owned, w.day, coalesce(w.pass_until > now(), false) into own, d, v_pro from public.wallets w where w.uid = v_uid;
  own := coalesce(own, '{}'::jsonb); v_pro := coalesce(v_pro, false);
  select array_agg(s.id order by s.o) into ids from (
    select c.id, row_number() over (order by c.r desc, case when p_f = 'top' then (select coalesce(h.n, 0) from public.card_held h where h.card = c.id) end, c.id) o
    from public.cards c
    where (p_r is null or c.r = p_r) and (
      (p_q is not null and length(trim(p_q)) > 1 and (c.t ilike '%' || trim(p_q) || '%' or c.a ilike '%' || trim(p_q) || '%'))
      or (p_q is null and p_f = 'mine' and own ? c.id)
      or (p_q is null and p_f = 'top' and c.r >= 3)
      or (p_q is null and p_f = 'hot' and (
           c.id in (select t.card from public.bourse_trades t where t.ts > now() - interval '7 days')
           or c.id in (select h.card from public.card_held h where h.n > 0)
           or c.artist_id in (select a.artist_id from public.catalog_albums a where length(a.release_date) = 10 and a.release_date >= to_char(now() - interval '7 days', 'YYYY-MM-DD')))))
    order by c.r desc, case when p_f = 'top' then (select coalesce(h.n, 0) from public.card_held h where h.card = c.id) end, c.id limit 40) s;
  with vv as materialized (select g.h, v.id, v.v from generate_series(24, 0, -3) g(h) cross join lateral public.card_values(ids, now() - make_interval(hours => g.h)) v),
  v0 as materialized (select v.id, v.v from public.card_values(ids, now() - interval '1 day') v),
  pr as (select c.id, c.r,
      (select greatest(1, round(x.v))::int from vv x where x.id = c.id and x.h = 0) p,
      (select greatest(1, round(y.v))::int from v0 y where y.id = c.id) p0,
      (select jsonb_agg(x.v order by x.h desc) from vv x where x.id = c.id) sp
    from public.cards c where c.id = any(ids))
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'p', p, 'buy', ceil(p * 1.05)::int, 'sell', greatest(1, floor(p * 0.95))::int,
      'chg', round((p - p0) * 100.0 / greatest(p0, 1), 1), 'sp', sp, 'own', coalesce((own->>id)::int, 0), 'can', (r < 5 or v_pro))
      order by case when p_f = 'top' and p_q is null then p else 0 end desc, abs(p - p0) * 1.0 / greatest(p0, 1) desc, array_position(ids, id)), '[]'::jsonb),
    round(avg((p - p0) * 100.0 / greatest(p0, 1)), 1)
  into rows, ix from pr;
  return jsonb_build_object('pro', v_pro, 'rows', rows, 'ix', coalesce(ix, 0),
    'buys', 5 - coalesce(case when d->>'d' = to_char(now() at time zone 'utc', 'YYYY-MM-DD') then (d->>'buy')::int end, 0),
    'sells', 5 - coalesce(case when d->>'d' = to_char(now() at time zone 'utc', 'YYYY-MM-DD') then (d->>'bsell')::int end, 0));
end $function$;

create or replace function public.bourse_up()
 returns jsonb language sql stable security definer set search_path to ''
as $function$
  with c as (select t.card, max(t.ts) ts from public.bourse_trades t where t.ts > now() - interval '2 days' group by t.card order by max(t.ts) desc limit 80),
  ids as (select array_agg(card) a from c),
  n as materialized (select v.id, greatest(1, round(v.v))::int p from ids cross join lateral public.card_values(ids.a, now()) v),
  y as materialized (select v.id, greatest(1, round(v.v))::int p0 from ids cross join lateral public.card_values(ids.a, now() - interval '1 day') v),
  p as (select c.card, n.p, y.p0 from c join n on n.id = c.card join y on y.id = c.card)
  select coalesce(jsonb_agg(jsonb_build_object('id', card, 'p', p, 'chg', round((p - p0) * 100.0 / greatest(p0, 1), 1)) order by (p - p0) * 1.0 / greatest(p0, 1) desc), '[]'::jsonb)
  from (select * from p where p > p0 and auth.uid() is not null order by (p - p0) * 1.0 / greatest(p0, 1) desc limit 10) z
$function$;

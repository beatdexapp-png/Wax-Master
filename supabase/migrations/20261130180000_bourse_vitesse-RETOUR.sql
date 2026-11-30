-- Retour arrière de 20261130180000_bourse_vitesse.sql : remet bourse_list et bourse_up exactement comme le 30/11/2026 avant la vérif.
CREATE OR REPLACE FUNCTION public.bourse_list(p_f text DEFAULT 'hot'::text, p_q text DEFAULT NULL::text, p_r integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_uid uuid := auth.uid(); own jsonb; d jsonb; rows jsonb; ix numeric;
begin
  if v_uid is null then raise exception 'Connexion requise'; end if;
  select w.owned, w.day into own, d from public.wallets w where w.uid = v_uid;
  own := coalesce(own, '{}'::jsonb);
  with cand as (
    select c.id, c.r from public.cards c
    where (p_r is null or c.r = p_r) and (
      (p_q is not null and length(trim(p_q)) > 1 and (c.t ilike '%' || trim(p_q) || '%' or c.a ilike '%' || trim(p_q) || '%'))
      or (p_q is null and p_f = 'mine' and own ? c.id)
      or (p_q is null and p_f = 'top' and c.r >= 3)
      or (p_q is null and p_f = 'hot' and (
           c.id in (select t.card from public.bourse_trades t where t.ts > now() - interval '7 days')
           or c.id in (select h.card from public.card_held h where h.n > 0)
           or c.artist_id in (select a.artist_id from public.catalog_albums a where length(a.release_date) = 10 and a.release_date >= to_char(now() - interval '7 days', 'YYYY-MM-DD')))))
    order by c.r desc, case when p_f = 'top' then (select coalesce(h.n, 0) from public.card_held h where h.card = c.id) end, c.id limit 40),
  pr as (select c.id, c.r, public.card_price(c.id) p, public.card_price(c.id, now() - interval '1 day') p0 from cand c)
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'p', p, 'buy', ceil(p * 1.05)::int, 'sell', greatest(1, floor(p * 0.95))::int,
      'chg', round((p - p0) * 100.0 / greatest(p0, 1), 1), 'sp', (select jsonb_agg(public.card_value(id, now() - make_interval(hours => h)) order by h desc) from generate_series(24, 0, -3) h), 'own', coalesce((own->>id)::int, 0), 'can', (r < 5 or exists (select 1 from public.wallets w2 where w2.uid = v_uid and w2.pass_until > now()))) order by case when p_f = 'top' and p_q is null then p else 0 end desc, abs(p - p0) * 1.0 / greatest(p0, 1) desc), '[]'::jsonb),
    round(avg((p - p0) * 100.0 / greatest(p0, 1)), 1)
  into rows, ix from pr;
  return jsonb_build_object('pro', exists (select 1 from public.wallets w2 where w2.uid = v_uid and w2.pass_until > now()), 'rows', rows, 'ix', coalesce(ix, 0),
    'buys', 5 - coalesce(case when d->>'d' = to_char(now() at time zone 'utc', 'YYYY-MM-DD') then (d->>'buy')::int end, 0),
    'sells', 5 - coalesce(case when d->>'d' = to_char(now() at time zone 'utc', 'YYYY-MM-DD') then (d->>'bsell')::int end, 0));
end $function$;

CREATE OR REPLACE FUNCTION public.bourse_up()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with c as (select t.card, max(t.ts) ts from public.bourse_trades t where t.ts > now() - interval '2 days' group by t.card order by max(t.ts) desc limit 80),
  p as (select c.card, public.card_price(c.card) p, public.card_price(c.card, now() - interval '1 day') p0 from c)
  select coalesce(jsonb_agg(jsonb_build_object('id', card, 'p', p, 'chg', round((p - p0) * 100.0 / greatest(p0, 1), 1)) order by (p - p0) * 1.0 / greatest(p0, 1) desc), '[]'::jsonb)
  from (select * from p where p > p0 and auth.uid() is not null order by (p - p0) * 1.0 / greatest(p0, 1) desc limit 10) z
$function$;

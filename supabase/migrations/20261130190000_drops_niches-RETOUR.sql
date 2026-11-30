-- Retour arrière des drops de niche (30/11/2026) : remet les fonctions d'avant puis supprime la table.
select cron.unschedule('drop-niches');

CREATE OR REPLACE FUNCTION public.draw_card2(minr integer, boost jsonb, ev jsonb, p_v timestamp with time zone)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare wt numeric[] := array[62,26,8,2.5,0.6,0.05]; tot numeric := 0; roll numeric; rr int := minr; i int; cid text;
  arts text[]; gen text; mult numeric; tops text[]; stys text[];
  pl jsonb := nullif(current_setting('wd.pool', true), '')::jsonb; pn int; fr int := nullif(current_setting('wd.force', true), '')::int;
begin
  for i in 0..5 loop wt[i+1] := wt[i+1] * coalesce((boost->>(i::text))::numeric, 1); end loop;
  if ev ? 'divin' then wt[6] := wt[6] * (ev->>'divin')::numeric; end if;
  for i in minr..5 loop tot := tot + wt[i+1]; end loop;
  roll := random() * tot;
  for i in minr..5 loop roll := roll - wt[i+1]; if roll <= 0 then rr := i; exit; end if; end loop;
  if fr is not null then if rr < fr then rr := fr; end if; perform set_config('wd.force', '', true); end if;
  if pl is not null then pn := coalesce((pl->>'n')::int, 0);
    if pn <= 0 then pl := null; else perform set_config('wd.pool', (pl || jsonb_build_object('n', pn - 1))::text, true); end if;
  end if;
  if ev ? 'artists' then select array_agg(x) into arts from jsonb_array_elements_text(ev->'artists') x; end if;
  if jsonb_typeof(ev->'top') = 'array' then select array_agg(x) into tops from jsonb_array_elements_text(ev->'top') x; end if;
  if jsonb_typeof(ev->'sty') = 'array' then select array_agg(x) into stys from jsonb_array_elements_text(ev->'sty') x; end if;
  gen := ev->>'genre'; mult := coalesce((ev->>'mult')::numeric, 1);
  loop
    if pl is not null then
      select c.id into cid from public.cards c where c.r = rr and not coalesce(c.hidden,false) and (c.src = 'base' or (p_v is not null and c.created_at <= p_v))
        and (pl->>'st' is null or c.st = pl->>'st')
        and (pl->>'y0' is null or c.y between (pl->>'y0')::int and (pl->>'y1')::int)
        and (pl->>'ak' is null or c.ak = pl->>'ak')
        and (pl->>'alk' is null or c.alk = pl->>'alk')
        order by random() limit 1;
      if cid is null and (pl ? 'ak' or pl ? 'alk') then
        select c.id into cid from public.cards c where c.r < rr and not coalesce(c.hidden,false) and (c.src = 'base' or (p_v is not null and c.created_at <= p_v))
          and (pl->>'ak' is null or c.ak = pl->>'ak') and (pl->>'alk' is null or c.alk = pl->>'alk')
          order by c.r desc, random() limit 1;
      end if;
      exit when cid is not null;
    end if;
    select c.id into cid from public.cards c where c.r = rr and not coalesce(c.hidden,false) and (c.src = 'base' or (p_v is not null and c.created_at <= p_v))
      order by -ln(1 - random()) / ((case c.g when 'FR' then 1.6 else 1 end)
        * (case when arts is not null and c.a = any(arts) then mult else 1 end)
        * (case when gen is not null and c.g = gen then mult else 1 end)
        * (case when tops is not null and c.ak = any(tops) then 3 else 1 end)
        * (case when stys is not null and c.st = any(stys) then 2.5 else 1 end))
      limit 1;
    exit when cid is not null or rr = 0;
    rr := rr - 1;
  end loop;
  return cid;
end $function$;

CREATE OR REPLACE FUNCTION public.l4_info(w wallets)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.l4_daily := public.l4_daily_get();
begin
  return jsonb_build_object('pity', coalesce((w.claims->'l4'->>'pity')::int, 0), 'every', 60,
    'day', jsonb_build_object('ak', r.ak, 'a', r.a), 'sorties', r.sorties, 'styles', r.styles, 'eras', r.eras,
    'young', public.l4_young(w.uid));
end $function$;

CREATE OR REPLACE FUNCTION public.l4_pool(p text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.l4_daily := public.l4_daily_get(); k text := split_part(p, ':', 1); v text := substr(p, length(split_part(p, ':', 1)) + 2); y0 int;
begin
  if k = 'st' and exists (select 1 from jsonb_array_elements(r.styles) x where x->>'k' = v) then return jsonb_build_object('st', v, 'n', 5);
  elsif k = 'era' and exists (select 1 from jsonb_array_elements(r.eras) x where x->>'k' = v) then
    y0 := v::int; return jsonb_build_object('y0', case when y0 = 1960 then 0 else y0 end, 'y1', case when y0 = 2020 then 9999 when y0 = 1960 then 1989 else y0 + 9 end, 'n', 5);
  elsif k = 'art' and v = r.ak then return jsonb_build_object('ak', v, 'n', 2);
  elsif k = 'alb' and exists (select 1 from jsonb_array_elements(r.sorties) x where x->>'alk' = v) then return jsonb_build_object('alk', v, 'n', 2);
  end if;
  raise exception 'Ce booster n''est pas disponible aujourd''hui';
end $function$;

drop function if exists public.niche_refresh();
drop table if exists public.drop_niches;

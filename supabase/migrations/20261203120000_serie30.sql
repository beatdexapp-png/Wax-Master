-- Série de 30 jours avec WaxDrop Pro offert (03/12/2026).
-- Remplace eco_l3 (action 'streak') et l3_info (ajoute v=2, cyc=30, pg). Rien d'autre ne change (missions, réserve, drops).
-- Pro offert : pass_until = now() + 30 jours, seulement si le joueur n'est pas Pro ; stripe_apply n'est pas touché.
-- Retour arrière : ~/waxdrop/sauvegardes/2026-12-03-serie30/RETOUR-serie30.sql (= supabase/migrations/20261203120000_serie30-RETOUR.sql)
CREATE OR REPLACE FUNCTION public.l3_info(w wallets)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare per interval := public.l3_per(w); fa timestamptz := coalesce(w.free_at, now()); st int; nx timestamptz;
  s jsonb := coalesce(w.claims->'stk', '{}'::jsonb); pd date := public.l3_today(); v_last date; n int; sh int; live int;
begin
  st := public.l3_stock(fa, per);
  nx := case when st >= 10 then null when now() < fa then fa else fa + per * st end;
  v_last := (s->>'last')::date; n := coalesce((s->>'n')::int, 0); sh := coalesce((s->>'sh')::int, 1);
  live := case when v_last is null then 0 when v_last >= pd - 1 then n when v_last = pd - 2 and sh >= 1 then n else 0 end;
  return jsonb_build_object('cap', 10, 'per', extract(epoch from per)::int, 'stock', st, 'next', nx,
    'stk', jsonb_build_object('n', live, 'last', v_last, 'sh', case when live = 0 then 1 else sh end, 'done', v_last = pd,
      'play', ((w.stats->>'last')::timestamptz at time zone 'Europe/Paris')::date = pd, 'pd', pd,
      'v', 2, 'cyc', 30, 'pg', s->>'pg'));
end $function$
;
CREATE OR REPLACE FUNCTION public.eco_l3(p_op text, p_a jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid(); w public.wallets; d jsonb; res jsonb; per interval; f0 timestamptz; rsv boolean := false;
  tdy text := to_char(now() at time zone 'utc', 'YYYY-MM-DD'); own0 jsonb; ids text[]; nn int := 0; na int := 0; pts int := 0;
  v_k text; nk text; s jsonb; pd date; v_last date; n int; sh int; pos int; rw jsonb;
  v_coins int; v_bonus int; v_gold int; v_pro boolean; v_pg date; v_pu timestamptz;
begin
  if v_uid is null then raise exception 'Connexion requise'; end if;
  w := public.w_lock(v_uid);
  per := public.l3_per(w);

  d := coalesce(w.day, '{}'::jsonb);
  if coalesce(d->>'d', '') <> tdy then
    d := jsonb_build_object('d', tdy, 'open', 0, 'newT', 0, 'bid', 0, 'recycle', 0, 'trade', 0, 'sell', 0, 'buy', 0, 'bsell', 0, 'cl', '{}'::jsonb);
  end if;
  if jsonb_typeof(d->'ms') is distinct from 'array' then
    d := d || public.l3_pick(w);
    update public.wallets set day = d where uid = v_uid;
    w.day := d;
  end if;

  if p_op = 'streak' then
    s := coalesce(w.claims->'stk', '{}'::jsonb); pd := public.l3_today();
    v_last := (s->>'last')::date; n := coalesce((s->>'n')::int, 0); sh := coalesce((s->>'sh')::int, 1);
    if v_last = pd then raise exception 'Série déjà validée aujourd''hui'; end if;
    if coalesce(((w.stats->>'last')::timestamptz at time zone 'Europe/Paris')::date <> pd, true) then
      raise exception 'Ouvre un drop aujourd''hui pour valider ta série'; end if;
    if v_last = pd - 1 then n := n + 1;
    elsif v_last = pd - 2 and sh >= 1 then n := n + 1; sh := 0;
    else n := 1; sh := 1; end if;
    -- Série de 30 jours (03/12/2026) : une récompense chaque jour, paliers J7, J14, J21, J30 = 30 jours de WaxDrop Pro.
    -- Semaine 1 identique à l'ancienne série de 7 jours. Après J30, le cycle repart au J1 (la série, elle, continue de compter).
    pos := ((n - 1) % 30) + 1;
    if pos in (1, 8, 15, 22, 29) then sh := 1; end if;
    rw := (array['{"c":40}', '{"c":60}', '{"b":1}', '{"c":100}', '{"b":2}', '{"c":150}', '{"g":1,"c":200}',
                 '{"c":80}', '{"c":100}', '{"b":1}', '{"c":150}', '{"b":2}', '{"c":200}', '{"g":2,"c":300}',
                 '{"c":100}', '{"c":150}', '{"b":2}', '{"c":200}', '{"b":2}', '{"c":250}', '{"g":2,"b":3,"c":400}',
                 '{"c":150}', '{"c":200}', '{"b":2}', '{"c":250}', '{"b":3}', '{"c":300}', '{"b":3}', '{"c":400}',
                 '{"pro":30}'])[pos]::jsonb;
    v_pg := (s->>'pg')::date;
    v_pu := w.pass_until;
    if pos = 30 then
      v_pro := coalesce(w.pass_until > now(), false);
      if v_pro or (v_pg is not null and v_pg > pd - 28) then
        -- déjà Pro (abonnement Stripe ou Pro offert en cours) : équivalent du prix du Pro en wax coins (≈ 3 000)
        rw := '{"g":2,"b":5,"c":500,"alt":1}'::jsonb;
      else
        v_pu := now() + interval '30 days'; v_pg := pd;
      end if;
    end if;
    v_coins := w.coins + coalesce((rw->>'c')::int, 0); v_bonus := w.bonus + coalesce((rw->>'b')::int, 0); v_gold := w.gold + coalesce((rw->>'g')::int, 0);
    update public.wallets set coins = v_coins, bonus = v_bonus, gold = v_gold, sxp = sxp + 20 * least(pos, 15), pass_until = v_pu,
      claims = jsonb_set(coalesce(claims, '{}'::jsonb), '{stk}', jsonb_build_object('n', n, 'last', pd, 'sh', sh) || case when v_pg is null then '{}'::jsonb else jsonb_build_object('pg', v_pg) end), updated_at = now()
      where uid = v_uid returning * into w;
    update public.profiles set coins = v_coins where id = v_uid;
    return jsonb_build_object('n', n, 'pos', pos, 'rw', rw, 'pu', w.pass_until, 'w', public.l3_w(w));

  elsif p_op = 'mission_swap' then
    v_k := p_a->>'k';
    if coalesce(d->>'rr', '') = '1' then raise exception 'Tu as déjà changé une mission aujourd''hui'; end if;
    if v_k is null or not (d->'ms' ? v_k) then raise exception 'Mission inconnue'; end if;
    if coalesce(d->'cl'->>v_k, '') = '1' then raise exception 'Mission déjà récupérée'; end if;
    select x into nk from unnest(public.l3_pool(w.top)) x where not (d->'ms' ? x) order by random() limit 1;
    if nk is null then raise exception 'Aucune autre mission disponible'; end if;
    select jsonb_agg(case when e = v_k then nk else e end order by o) into s from jsonb_array_elements_text(d->'ms') with ordinality t(e, o);
    d := jsonb_set(d, '{ms}', s) || '{"rr":1}'::jsonb;
    if v_k = 'art' then d := d - 'ak'; end if;
    update public.wallets set day = d, updated_at = now() where uid = v_uid returning * into w;
    return jsonb_build_object('k', nk, 'w', public.l3_w(w));
  end if;

  if p_op = 'mission' and not (d->'ms' ? coalesce(p_a->>'k', '')) then
    raise exception 'Cette mission n''est pas dans tes missions du jour';
  end if;
  if p_op = 'open' and coalesce(p_a->>'kind', 'std') = 'free' and coalesce(w.bonus, 0) <= 0 then
    if public.l3_stock(w.free_at, per) <= 0 then raise exception 'Pas de drop gratuit'; end if;
    f0 := greatest(coalesce(w.free_at, now()), now() - per * 9) + per;
    update public.wallets set free_at = now() - interval '1 second' where uid = v_uid;
    rsv := true;
  end if;
  own0 := coalesce(w.owned, '{}'::jsonb);

  res := public.eco_base(p_op, p_a);

  if rsv then update public.wallets set free_at = f0 where uid = v_uid; end if;

  if p_op in ('open', 'craft', 'bbuy') then
    if p_op = 'open' then select coalesce(array_agg(x), '{}') into ids from jsonb_array_elements_text(coalesce(res->'cards', '[]'::jsonb)) x;
    else ids := array[p_a->>'id']; end if;
    select count(distinct z.id), count(distinct z.id) filter (where c.ak = d->>'ak') into nn, na
      from unnest(ids) z(id) join public.cards c on c.id = z.id where coalesce((own0->>z.id)::int, 0) <= 0;
    pts := (case when p_op = 'open' then 10 else 0 end) + 5 * nn + 50 * coalesce(jsonb_array_length(res->'ul'), 0);
    if p_op = 'bbuy' then pts := 5 * nn; end if;
    if na > 0 then
      update public.wallets set day = public.j_inc(day, 'art', na) where uid = v_uid;
    end if;
    if pts > 0 then
      insert into public.week_pts(uid, wk, pts) values (v_uid, public.label_wk(), pts)
        on conflict (uid, wk) do update set pts = public.week_pts.pts + excluded.pts;
    end if;
  end if;

  select * into w from public.wallets where uid = v_uid;
  return res || jsonb_build_object('w', (coalesce(res->'w', '{}'::jsonb)) || jsonb_build_object('free_at', w.free_at, 'day', w.day, 'l3', public.l3_info(w)), 'wpts', pts);
end $function$
;

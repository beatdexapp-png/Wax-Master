-- Retour arrière du bug #922 : remet eco tel qu'il était avant le 07/12/2026 (inventaire complet renvoyé à chaque ouverture).
CREATE OR REPLACE FUNCTION public.eco(p_op text, p_a jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_uid uuid := auth.uid(); w public.wallets; res jsonb; own0 jsonb; ids text[]; nn int := 0; ser jsonb;
begin
  if v_uid is null then raise exception 'Connexion requise'; end if;
  if p_op = 'fuse' then
    res := public.l5_fuse(v_uid, coalesce(p_a, '{}'::jsonb));
    res := res || jsonb_build_object('w', coalesce(public.eco_l4('state', '{}'::jsonb)->'w', '{}'::jsonb));
  else
    if p_op = 'open' then select owned into own0 from public.wallets where uid = v_uid; end if;
    res := public.eco_l4(p_op, p_a);
    if p_op = 'open' and jsonb_typeof(res->'cards') = 'array' then
      select array_agg(e) into ids from jsonb_array_elements_text(res->'cards') e;
      select count(distinct e) into nn from unnest(ids) e where coalesce((coalesce(own0, '{}'::jsonb)->>e)::int, 0) <= 0;
      ser := public.l5_ed_give(v_uid, ids);
      perform public.l5_pull_log(v_uid, ids, ser);
      perform public.l5_chal_add(v_uid, ids, nn);
      res := res || jsonb_build_object('ser', ser);
    elsif p_op = 'bsell' and p_a ? 'id' then
      update public.l5_wish set hit_at = now(), hit_p = (res->>'price')::int, seen = false where card = p_a->>'id' and uid <> v_uid;
    end if;
  end if;
  select * into w from public.wallets where uid = v_uid;
  if w.uid is null then return res; end if;
  return res || jsonb_build_object('w', coalesce(res->'w', '{}'::jsonb) || jsonb_build_object('l5', public.l5_info(w)));
end $function$;

-- WaxDrop, 30/11/2026 : drops de niche (drill FR, boom bap, cloud rap, afro, rap belge…).
-- Une niche = une liste d'artistes du catalogue (et éventuellement un style et une plage d'années).
-- Ouverte avec un drop gratuit ou normal, comme les boosters de style : même prix, mêmes chances de rareté,
-- les 5 cartes viennent de la niche (si la niche n'a aucune carte de la rareté tirée, la carte vient de tout le catalogue, comme pour les styles).
-- Une niche n'est proposée que si elle a au moins 150 cartes visibles, 5 artistes et 3 cartes Légendaires ou mieux (niche_refresh).
-- Retour arrière : 20261130190000_drops_niches-RETOUR.sql.

create table if not exists public.drop_niches(
  k text primary key check (k ~ '^[a-z0-9-]{2,24}$'),
  nom text not null,
  sous text,
  ord int not null default 100,
  aks text[],                 -- artistes (clé ak) ; null = pas de filtre artiste
  st text,                    -- style (cards.st) ; null = pas de filtre
  y0 int, y1 int,             -- plage d'années ; null = pas de limite
  n int not null default 0,   -- cartes visibles (calculé par niche_refresh)
  arts int not null default 0,
  hauts int not null default 0, -- cartes Légendaire ou mieux
  actif boolean not null default false,
  at timestamptz default now()
);
alter table public.drop_niches enable row level security;   -- aucune politique : lue seulement par les fonctions

create or replace function public.niche_refresh() returns void
language plpgsql security definer set search_path to '' as $$
begin
  update public.drop_niches d set n = x.n, arts = x.arts, hauts = x.hauts,
    actif = (x.n >= 150 and x.arts >= 5 and x.hauts >= 3), at = now()
  from (select d2.k, count(c.id) n, count(distinct c.ak) arts, count(c.id) filter (where c.r >= 3) hauts
        from public.drop_niches d2 left join public.cards c on not coalesce(c.hidden, false)
          and (d2.aks is null or c.ak = any(d2.aks)) and (d2.st is null or c.st = d2.st)
          and (d2.y0 is null or c.y >= d2.y0) and (d2.y1 is null or c.y <= d2.y1)
        group by d2.k) x
  where x.k = d.k;
end $$;

-- boosters : nouvelle clé « ni:<niche> »
create or replace function public.l4_pool(p text)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare r public.l4_daily := public.l4_daily_get(); k text := split_part(p, ':', 1); v text := substr(p, length(split_part(p, ':', 1)) + 2); y0 int; ni public.drop_niches;
begin
  if k = 'st' and exists (select 1 from jsonb_array_elements(r.styles) x where x->>'k' = v) then return jsonb_build_object('st', v, 'n', 5);
  elsif k = 'era' and exists (select 1 from jsonb_array_elements(r.eras) x where x->>'k' = v) then
    y0 := v::int; return jsonb_build_object('y0', case when y0 = 1960 then 0 else y0 end, 'y1', case when y0 = 2020 then 9999 when y0 = 1960 then 1989 else y0 + 9 end, 'n', 5);
  elsif k = 'art' and v = r.ak then return jsonb_build_object('ak', v, 'n', 2);
  elsif k = 'alb' and exists (select 1 from jsonb_array_elements(r.sorties) x where x->>'alk' = v) then return jsonb_build_object('alk', v, 'n', 2);
  elsif k = 'ni' then
    select * into ni from public.drop_niches where drop_niches.k = v and actif;
    if found then
      return jsonb_strip_nulls(jsonb_build_object('ni', ni.k, 'aks', to_jsonb(ni.aks), 'st', ni.st,
        'y0', case when ni.y0 is null and ni.y1 is null then null else coalesce(ni.y0, 0) end,
        'y1', case when ni.y0 is null and ni.y1 is null then null else coalesce(ni.y1, 9999) end, 'n', 5));
    end if;
  end if;
  raise exception 'Ce booster n''est pas disponible aujourd''hui';
end $function$;

-- tirage : filtre artistes de la niche (pl.aks) ; le reste est identique à la version en ligne
create or replace function public.draw_card2(minr integer, boost jsonb, ev jsonb, p_v timestamp with time zone)
 returns text language plpgsql security definer set search_path to '' as $function$
declare wt numeric[] := array[62,26,8,2.5,0.6,0.05]; tot numeric := 0; roll numeric; rr int := minr; i int; cid text;
  arts text[]; gen text; mult numeric; tops text[]; stys text[]; pks text[];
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
  if pl is not null and jsonb_typeof(pl->'aks') = 'array' then select array_agg(x) into pks from jsonb_array_elements_text(pl->'aks') x; end if;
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
        and (pks is null or c.ak = any(pks))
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

-- infos envoyées au jeu : + la liste des niches ouvertes (clé, nom, sous-titre, nombre de cartes et d'artistes)
create or replace function public.l4_info(w public.wallets)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare r public.l4_daily := public.l4_daily_get();
begin
  return jsonb_build_object('pity', coalesce((w.claims->'l4'->>'pity')::int, 0), 'every', 60,
    'day', jsonb_build_object('ak', r.ak, 'a', r.a), 'sorties', r.sorties, 'styles', r.styles, 'eras', r.eras,
    'niches', (select coalesce(jsonb_agg(jsonb_build_object('k', d.k, 'n', d.nom, 's', d.sous, 'c', d.n, 'a', d.arts) order by d.ord, d.k), '[]'::jsonb)
               from public.drop_niches d where d.actif),
    'young', public.l4_young(w.uid));
end $function$;

revoke all on table public.drop_niches from public, anon, authenticated;
revoke all on function public.niche_refresh(), public.l4_pool(text), public.l4_info(public.wallets),
  public.draw_card2(integer, jsonb, jsonb, timestamptz) from public, anon, authenticated;

-- recalcul chaque nuit (nouveaux sons, sons cachés) : une niche qui passe sous le minimum disparaît du jeu toute seule
select cron.schedule('drop-niches', '17 4 * * *', 'select public.niche_refresh()');

-- niches (plugg et rap québécois restent inactives tant que le catalogue n'a pas assez d'artistes ; jersey club : aucun artiste au catalogue, pas créée)
insert into public.drop_niches(k, nom, sous, ord, aks, st, y0, y1) values
('drill-fr', 'Drill FR', 'Freeze Corleone, Gazo, Ziak…', 0, array['freeze-corleone', 'sp-51e4cbfd-4484-4e15-933c-f89ae74cb962', 'sp-4d434e7a-f549-4656-9c82-8309a707a93b', 'kerchak', 'gazo', 'sp-d46628cf-fa87-4d47-8608-aae0f5e12880', 'sp-ec611d8a-d9f9-4211-ba2a-50d5a734ceed'], null, 2015, null),
('drill-uk', 'Drill UK', 'Headie One, Digga D, Central Cee…', 1, array['sp-176271d4-4465-46ba-bb87-c01e22ebe3a1', 'sp-e26aebea-e2f4-48c6-ac42-b4ef54d2e787', 'sp-2e2c71a6-1ac8-4442-ba00-c4dea71abd64', 'sp-a688dc7a-c743-4ec2-9355-c3dcdb30bf0e', 'central-cee', 'sp-6fd50ef2-3a31-402e-bb53-3199cc6eae4a', 'sp-33883b31-17e4-411f-bf97-1b6203027abe', 'sp-ba15cb04-ec8f-4ae7-b761-5477d063a69c', 'sp-016fcdc6-e7fa-4272-a28d-f54d890ac771', 'sp-4eef9890-6670-435d-b130-466435a9da86', 'sp-171e11df-9bb8-43e7-96ec-a0b523a7d1fa', 'sp-7fcc7fcb-616e-4833-9d5a-fe5dd0ac5c28', 'sp-3aac8aa7-e604-471f-ae4c-1d50c3f2b92e', 'sp-1ad4c169-1fa8-406f-8c47-483b45cd94ee', 'sp-b28dd333-e06e-4b6b-91bd-dc15ccd73c00'], null, 2014, null),
('drill-us', 'Drill US', 'Chief Keef, King Von, Pop Smoke…', 2, array['sp-1b1f50d1-4746-468b-a6a2-7db7200d3dfc', 'sp-c9cd225b-4883-428e-82c2-73e0b6282fb6', 'sp-a542a08c-9434-4028-8da5-3120c4fdd3fb', 'sp-932c3246-fb33-4640-91dd-eb1eea4494ee', 'sp-13108baf-5129-47b5-a174-5f720012155a', 'sp-9118f524-be76-4eaf-875c-ccf15e2a2ad6', 'sp-c5ced819-24a0-4ed0-a301-c3609427416e', 'sp-253c9ae7-850b-46be-8fbb-65e9fa621058', 'sp-632fa0e1-3428-4b9e-9d0d-956c76b3ab1c', 'sp-2b4d4837-37d1-4a1b-b670-324d9a094112', 'sp-3457ec06-fa9f-481f-b5c7-2a8804e432a0', 'sp-680e190e-c4dd-43ea-98f0-685556e77f02', 'sp-0c6b2d2b-4086-45db-b135-0ebbcd1dfc49', 'sp-7397a15b-53a8-4020-8764-553bc2bed90c', 'sp-c0e8695d-c655-4055-a264-08f289efc03b', 'sp-fba34d55-082f-4e78-a6c4-5927af5d6714'], null, 2012, null),
('boom-bap', 'Boom bap', 'Nas, Wu-Tang Clan, IAM, Lunatic…', 3, array['sp-fc4568b6-cbe3-4a3d-8409-28510c19e3e2', 'sp-a3a3457c-619c-4b15-95f8-3c239a52e7e7', 'sp-e1164802-5a16-46cc-90f3-42f2d6a9762d', 'sp-4e954b02-fae2-4bd7-9547-e055a6ac0527', 'nas', 'sp-19e7f2b3-8331-414c-906b-4869daa0eeba', 'sp-550cb78b-4995-4873-baea-76ef265531f5', 'sp-bf2e15d0-4b77-469e-bfb4-f8414415baca', 'sp-5zbzDats0HBBPuir5QWKWm', 'sp-f1c0d18c-6101-4aa2-ae47-8df5b7280fde', 'sp-4ddg7PH5OuSossiSBWgueu', 'sp-0febdcf7-4e1f-4661-9493-b40427de2c13', 'sp-80b3cf5e-18fe-4c59-98c7-e5bb87210710', 'sp-607a36bb-e965-486d-b9ae-f635ba53c1b4', 'oxmo-puccino', 'sp-d26817d3-9b70-432f-ab90-6b3928028048', 'sp-c0c1183e-6940-48ca-8f96-98250fcb3ef1', 'sp-f5c4c27e-5902-4fc0-adfb-7775da3d5363', 'sp-031bc934-28c9-491a-8648-c078450187dc', 'sp-9ef8042a-2528-4f5c-b7c1-5e72b1efe170', 'sp-a661f3c4-4c38-4ec1-93a9-4fec5b16577e', 'sp-c87fb851-0e58-41ee-b5bc-fce62106f7e3', 'sp-ef376f0e-d8b8-44b3-bdc9-9102b6486ec5', 'sp-a633ebb5-b81a-400f-b5df-0e625ea81fe9', 'sp-efe85b46-488f-4fbf-adf8-a9ca1cf26d0b', 'sp-b3c94036-6166-41d2-91a2-dc3a0b5fa188', 'sp-94dbfe2e-ca48-4e08-a5a8-e1e74136c63d', 'sp-3d0e05e9-c1aa-4d57-a8e6-cb6ab5b6d930', 'sp-3b39abeb-0064-4eed-9ddd-ee47a45c54cb', 'sp-c6b786b4-0695-4fdc-954d-09612e74d9aa', 'sp-2OTfhbxhBO1u1bAuCy6ouu', 'mc-solaar', 'sp-1ae90b4b-2061-451a-bf07-82af378f2157', 'sp-d75d1f08-bbb8-4eae-9877-399ca9121197', 'sp-6be76035-ed0f-4cba-9e7d-a37002814d6a', 'sp-bb3cbea2-5ad4-4917-bc84-8a1975d40315', 'sp-c0a1179b-b14a-4d68-a3c1-1fdab16ed602', 'sp-8ffb6b8e-3933-4f93-b315-8f5293b1b350', 'sp-dfbc2d9e-d1c0-442b-970f-af28bb597537', 'alpha-wann', 'sp-ae5e8cc8-931d-4756-b315-4075609a2ec2', 'sp-5c3b9fcd-19f5-476c-9dad-e8a179ef6728', 'sp-386b69b4-e188-4f4f-8b2d-2a375fc6608d', 'sp-811ce22a-0974-448c-ab8d-42629857e1ad', 'sp-9cb468f4-2894-4381-9ee4-42fbfe67b6b6', 'sp-9757ae7d-44b1-4d63-81ce-b463fe27b9ae', 'sp-184e0e76-67b1-4eb9-9e9a-185e5d138bbc', 'sp-9f42ba3d-3cfc-499c-ba16-7226f56b622f', 'sp-4f025aa8-99a3-4f78-9026-cb885e1aafa8', 'sp-2quhaEEtVvUNS0HwL1EJNn', 'sp-a8ebde98-7e91-46c7-992c-90039ba42017', 'supreme-ntm', 'sp-3bc7fff6-8466-4d6f-a04f-b5964660455e', 'sp-d50548a0-3cfd-4d7a-964b-0aef6545d819', 'sp-9689aa5a-4471-4fb4-9721-07cecda0fa9f', 'sp-609e7afd-3552-4102-9501-7611858ea320', 'sp-940a9649-efd1-4cf0-b682-19331f2dbb27', 'sp-925228de-bbe5-4c7b-b76f-78e382ec9148', 'iam', 'sp-cff77480-7ba4-4206-b1a8-e1b98b38f07c', 'sp-e8565ebf-bbed-4b5a-9014-20fe7e55b110', 'sp-c4dc0648-cf89-4e38-81de-28ab8a2a41b9', 'sp-3Mo6O9iqKSw3Mn6v5zZfEy', 'sp-31218a8b-548d-4f33-bd9c-628bdde36c64', 'sp-81e22786-abab-4d68-8414-2d90c2360361', 'sp-4fzFhikTT18JyVfaJHk9B8', 'sp-08a1d2cc-4e44-4da5-a37a-d41e93ea518b', 'sp-e49c41f2-0637-44cd-a61d-cc79269e5aee'], null, null, null),
('old-school', 'Old school', 'Le rap de 1986 à 2004', 4, null, 'Rap', 1986, 2004),
('underground', 'Underground', 'MF DOOM, Earl Sweatshirt, Népal…', 5, array['sp-cbcbb22c-3a8d-46af-b4ba-09c98f0d7931', 'sp-aba64937-3334-4c65-90a1-4e6b9d4d7ada', '8ruki', 'sp-167a6f86-2c26-43fe-82f0-e4c8a39ea490', 'sp-f30fea51-fa9c-4067-bc49-fc43236e89ba', 'sp-9a91d910-9669-4043-819a-c2567b9a8bd0', 'sp-8b22acd6-20e6-4463-a75c-c14b5cfdb666', 'sp-5468e013-de40-433c-acfb-69ceae0271c5', 'sp-eb1d279d-a204-4611-830f-746d398b7ac0', 'sp-d9241f5b-721a-4e08-a25a-acd83ed878cc', 'sp-d91b0b0d-76e7-42ce-86be-1d058f479280', 'sp-c6b786b4-0695-4fdc-954d-09612e74d9aa', 'sp-705f2dd9-8e8a-4d43-aa4c-c8bf1049077e', 'luv-resval', 'sp-304c731f-ea4f-407c-b4fc-65131b1b2b37', 'sp-b5aa7895-c9c1-4350-9f2b-b55ff085609c', 'sp-01900e53-b65b-4cfd-9be5-febf427be683', 'sp-9f42ba3d-3cfc-499c-ba16-7226f56b622f', 'sp-4c4fa077-b351-4558-9013-b31e1fbd1d24', 'sp-85a55a8c-c042-40d6-9dc5-fb85d0d926cf', 'sp-c02f19ae-33b4-44c0-8cbf-d04d7c2ac5ee', 'sp-f9133036-ab3d-4e97-bd11-7a2c98ad148a', 'sp-ea9078ef-20ca-4506-81ea-2ae5fe3a42e8', 'sp-c42e60f4-4520-4954-b6e4-82bbdf532c11', 'sp-188711ed-c99b-439c-844a-ca831f63a727', 'sp-4e024037-14b7-4aea-99ad-c6ace63b9620', 'prince-waly'], null, null, null),
('cloud-rap', 'Cloud rap', 'Lil B, Night Lovell, PNL…', 6, array['sp-1550f952-c91b-40d7-9b4d-d26a259ee932', 'sp-c25963ac-b289-4d99-a8dc-06c0ce757f0c', 'pnl', 'sp-e167a029-fd9f-43c1-96c2-c3da6b15164f', 'sp-ed75f6a1-d0ad-4151-b200-109cff301f02'], null, 2009, null),
('rage', 'Rage', 'Playboi Carti, Yeat, Ken Carson…', 7, array['sp-95b0d5b3-2815-4ffc-9bfe-2ace8300b463', 'sp-7c1faced-d7f7-4002-a553-d67cb1fdd08e', 'sp-6a45326d-df49-474e-8169-e3524914331b', 'sp-987d3d86-0d7a-4292-ae96-a8d59e456436', 'sp-4585749c-5489-4699-9daf-1ffa9717179f', 'sp-860d7dc2-618d-437e-a3bb-7b91c2d40095', 'jolagreen23', 'sp-c733243e-8a91-4a2c-8fd6-4c7a164efc0c', 'sp-9e6a6a2f-f696-4cc0-87f1-e4f712e46802', 'sp-8032cf05-d916-4b2a-9c53-6e75d4a24bd8', 'sp-cfa0e221-4717-4281-bff3-46c88d45bf93', 'sp-2baf3276-ed6a-4349-8d2e-f4601e7b2167', 'sp-a02367f7-9fe0-4ef1-94e1-ff8ec8115f36', 'sp-35214d53-009b-45d9-8a00-6664325b9e2a', 'h-jeunecrack', 'sp-e6638267-aadd-4e3c-a171-15f46dba27de'], null, 2019, null),
('trap-atl', 'Trap d’Atlanta', 'Gucci Mane, Future, Migos…', 8, array['sp-59eda569-b380-4958-b98c-051d1667b3e1', 'sp-36494952-f434-45d8-a958-8b4acdbcf8a8', 'sp-dcad99e7-3c3e-4c78-bf8a-68203e17da48', 'sp-d9547d08-4c2e-47fc-9451-b8e3f889716e', 'sp-48262e82-db9f-4a92-b650-dfef979b73ec', 'sp-022a76e2-429b-4c88-8736-005003ee0f26', 'sp-79c9b9a6-4b78-4738-8b81-95b066321ea9', 'sp-fcd285b1-ce9f-477f-a577-6933cde84210', 'sp-59c2a349-e284-4925-9165-ec7f79ca142a', 'sp-100b8734-f4f0-4536-9960-47f7c59d1b4c', 'sp-0221734a-35a8-40f7-b5c5-2f61a200bc7c', 'sp-876eaf5b-e416-44a2-824e-52ec90580fdc', 'sp-874367ae-8bb4-43eb-87f4-809f792ba66f', 'sp-37b2cb82-ef79-4d46-a184-a549450aa231', 'sp-f7ba7fbe-c6bd-4ac0-bee9-c25c558d7d62', 'sp-800760de-bdf8-43a2-8fe0-44a2401a5515', 'sp-dff0d392-4cd5-4052-9fbb-f485df3891e5', 'sp-92631c53-91ed-48f5-a09d-a104ba69cdc7', 'sp-6143403a-df6c-429e-8ee6-ef869896b0da', 'sp-59db3d82-86ea-451f-881f-dffc8ec387c9', 'sp-d42a5768-ada1-4fb6-85fd-f61aba6264e0', 'sp-70f5bb6e-9b87-4500-9c9f-2e1d373d07da'], null, 2003, null),
('detroit', 'Detroit', 'BabyTron, Sada Baby, Babyface Ray…', 9, array['sp-dc1e73d5-4ff6-4c40-bbd6-493f4dd0d047', 'sp-6aa62195-a483-4667-bd6b-8e16efd77944', 'sp-babeb28b-5142-4af9-a3c5-9987315f1fc3', 'sp-4214aa04-64b0-442a-982b-0560e6d3a5bd', 'sp-2599deb1-b209-400f-a7c7-17654bd0c939', 'sp-e09f441c-4c6a-44c6-a0c1-4682f16fc3c9', 'sp-d82481ab-4f2e-4fd7-af2f-9dbaa38704da', 'sp-ba6d50dc-fbc1-40f9-9b61-a5b39cb869f5', 'sp-5c62381b-acc8-4e3d-baf8-e9fd4b5480b5', 'sp-bba662f6-ba6b-4e43-9798-d4b4a7e5bcf4', 'sp-89683dc4-71a7-4473-866d-671e0bae7457', 'sp-a98813f5-9b93-44c3-b479-b826c778f165'], null, 2015, null),
('memphis', 'Memphis', 'Three 6 Mafia, Young Dolph, GloRilla…', 10, array['sp-a8754ac4-a85e-4f48-a81f-eecd482570ef', 'sp-c45d161f-83ce-4464-ba41-44202e6916d9', 'sp-c5460e21-d5e7-4e26-ab4c-ba9c627809f8', 'sp-8971fa37-c402-474a-b897-e2bbc145b59d', 'sp-3f334aae-57d4-4787-a048-beec335d47e0', 'sp-39964eb9-3bf1-42c2-9cd6-b14079aef98c', 'sp-b02ec63e-e78d-43e5-a594-462e95036e8d', 'sp-2a7ef045-ca10-4cb5-8fe9-1f5d38e84bc2', 'sp-5166d07d-1b50-4f63-bfcb-70fab0e5528e', 'sp-8b8985eb-f71f-4229-9f11-171a7aac98c1', 'sp-82cc5b8b-22e8-48e3-9f97-6ab39ac316d6'], null, null, null),
('sud-us', 'Dirty South', 'UGK, Scarface, Lil Jon…', 11, array['sp-a5bd836d-8d8f-48a5-b0b7-dbb18b3264dd', 'sp-08962fc5-ed17-453b-9c68-ff7922eb4957', 'sp-505cc7ac-b92c-46dd-94f2-e22b18fdcf57', 'sp-8ba17cf6-bec2-4ae4-9820-b1cda47adc08', 'sp-dcf5807c-ef1f-4291-b452-6824080ecac4', 'sp-7d0b6027-8132-4417-8c4c-ef0bbf9161c0', 'sp-e0f5273c-637e-4e10-8304-81f2f9a31523', 'sp-d3f12a9c-5df8-4a7b-8bbe-6a697e299a5c', 'sp-7e966957-9b0b-4e19-b8a0-4206535d8052', 'sp-115dc8c9-cb04-4dd6-859e-39739eb57215', 'sp-c1f5d7c6-1bce-45f1-bb80-f9c74bb9c740', 'sp-1cfe52d7-181a-4b3a-8041-d8bf9ccef57b', 'sp-a78ca453-3a53-4b19-8b2d-61b10dd45558', 'sp-ba9afaf0-ef3a-42a6-afe0-f924193629bb', 'sp-d25f6294-686a-4569-b1b9-fe64bfef2519', 'sp-03f77665-e514-49c1-b398-067c3e3e51e0', 'sp-4fbc55bb-61be-4eb7-b4b4-c08c68b4e060', 'sp-9603810b-5d6d-41a6-aca8-330ef966d55c', 'sp-34dc70df-8b2c-4bb0-a132-0958671a509c', 'sp-a95384b1-6aec-468c-ae0d-8c6daf87c4c2'], null, null, null),
('g-funk', 'West Coast', 'Dr. Dre, Snoop Dogg, 2Pac…', 12, array['sp-a449973b-074b-4cf0-a4d6-f11fa2d1073f', 'sp-07cc14fb-4784-4a25-804b-2686ed5ef52c', 'sp-4efc4d86-18b5-4b6f-9380-6b8910482d37', 'sp-85d7666c-d3ce-4e2c-8b1b-f20db7cdae4f', 'sp-6786ab5e-0d99-4aa6-8aad-9b5f42965ddb', 'sp-1d11e2a1-4531-4d61-a8c7-7b5c6a608fd2', 'sp-8e0fe7bd-bd17-4d25-9b68-1e6a60705477', 'snoop-dogg', 'sp-9034f787-3e79-44fe-89c1-8a082d556eec', 'sp-6b1cf581-17a9-42c3-927b-d1e2797b1695', 'sp-405528df-2632-4730-80fc-83e775a97651', 'sp-a6f5f408-e37e-444a-a0dc-ea41a152dfcf', 'sp-410bbb19-8309-4a0b-9f87-3d65bde4a826', 'sp-c3009d7a-51ac-4c9c-888a-04f5c3c4be0c', 'dr-dre', '2pac', 'sp-3a54bffa-2314-44a2-927b-60144119c780'], null, null, null),
('grime', 'Grime', 'Skepta, Wiley, Dizzee Rascal…', 13, array['sp-d0f61299-9caa-4e6b-8b10-2839de120b27', 'sp-57879ca6-44aa-4b75-9a97-b801f57a1331', 'sp-0476663e-5e1b-4102-8d15-e6ec8d481a3a', 'sp-fa094e8e-ce2f-41f5-829f-a7f650b76084', 'sp-8ec6bf47-d22f-4a2f-b930-0f7feb10ea3f', 'sp-a2006708-8bc2-41bc-a9e9-72d14d7ce850', 'sp-27d5e639-aa98-409e-a8c4-755cd43b305a', 'sp-ad0bd7eb-fe4f-44e5-addb-037775f0ea87', 'sp-62ffd9ee-13a1-49ed-8721-d07fd0b2f07d', 'sp-6a5ccce6-9e38-4548-8884-b9f0f341500f', 'sp-1155431a-d35e-4863-9ae0-e3c24eb61aa9', 'sp-1a99cc88-aea3-4fe3-96b9-20791667f65f', 'stormzy', 'sp-2c889972-702b-4926-9624-0c5c4ef2b35e', 'skepta', 'sp-58998667-6dba-4436-a94c-b3ca20cd4234', 'sp-2bf3971e-8595-4bd2-aace-8a71c42afb66', 'sp-3d551d86-c970-4c0d-90b6-b9f0b9eb2943'], null, null, null),
('rap-belge', 'Rap belge', 'Damso, Hamza, Shay…', 14, array['sp-1mMUzAMrNqoTHgtxA0dZi6', 'damso', 'sp-b6e08f19-dca8-4009-aefe-9feb9f1aa1f2', 'sp-a0accc4c-54e9-4815-a6c5-62d374008f68', 'sp-6a2244c9-3122-454e-b83d-b23e2968884e', 'sp-785498ee-99f4-4699-8caf-2c742e996559', 'sp-5c1b9ce3-88f0-40cb-8cb2-fe46dd561981', 'sp-5d0f9f5b-7ea4-475d-be58-9359a7f580a5', 'sp-b50ad7ac-ab66-4496-b535-b8899ba67cd6', 'sp-20b36b99-c141-4ff6-8dfd-c6d2d26bb424', 'sp-105e3ab0-adef-458e-823d-908fa0872c67', 'sp-beb0d47d-d6a9-4140-bc5c-a67ee2070acb', 'sp-e49c41f2-0637-44cd-a61d-cc79269e5aee'], null, null, null),
('rap-marseille', 'Rap marseillais', 'IAM, Jul, SCH…', 15, array['sp-2z2TRvloJt4EfUNQp9rHAi', 'jul', 'naps', 'sch', 'sp-4ddg7PH5OuSossiSBWgueu', 'sp-06197802-6234-4767-89f5-92197b763fe5', 'sp-745c1d3d-09d7-442a-aec5-a1f755fa82f8', 'sp-617884f3-e53c-4ec7-bd83-7231ad5d7788', 'sp-efe85b46-488f-4fbf-adf8-a9ca1cf26d0b', 'sp-6be76035-ed0f-4cba-9e7d-a37002814d6a', 'sp-4b069a10-27f6-49a4-95bf-09964ada481e', 'sp-e52815f0-0db9-49b2-acb7-1af6b2dfa936', 'sp-dfbc2d9e-d1c0-442b-970f-af28bb597537', 'sp-4f025aa8-99a3-4f78-9026-cb885e1aafa8', 'sp-9f54c4ba-d2b8-45b1-8600-25a9bd54e685', 'sp-3bc7fff6-8466-4d6f-a04f-b5964660455e', 'sp-9ec53f69-9207-4489-b095-6d79391583ec', 'iam', '13-organise'], null, null, null),
('afro', 'Afro', 'Burna Boy, Wizkid, Fally Ipupa…', 16, array['sp-455a23c4-ec18-4e87-893d-db79514eb50b', 'sp-45d921dd-aaf9-4f72-9a8c-101ec24b9186', 'sp-1d919a5e-1515-4e5f-b327-415398083098', 'sp-0c980a2b-ca09-4d04-ad80-e7c2ce9621fb', 'sp-78a19169-ac75-4868-b504-7e2e073118e0', 'sp-a9ae7d4b-10f0-4da8-8b8c-21722a074a54', 'sp-4d09a017-4e09-47a7-b274-a7e0767ac4e0', 'sp-2bf761c6-4bcf-4cfc-a388-8fcb2eea8cc8', 'sp-2b37ba5e-2162-46ca-bbad-f076f6a333bd', 'sp-efc5d365-a448-4e2f-9b5f-4a7c84be725c', 'sp-eca85dd0-f1fb-4e83-8c47-61403f479254', 'sp-9d9f7ce8-e1cf-4413-b2c9-b90b69bc17f6', 'sp-c4ac4b97-2eac-46f6-85ae-f916c93847e4', 'mhd', 'sp-720c46ba-a0e4-4b58-aee2-3bd70c70901f', 'sp-eb07b315-9399-4e4c-8c16-3e97ec66d1ce', 'sp-eb1febcf-9902-4962-9dc4-8fe4d7fc25b4', 'sp-7013c772-2236-42f3-8590-2e2292d2ca5e', 'sp-d0b358fa-a79c-4b23-aaba-29c080709417', 'sp-5b2a8faa-ffee-4706-a1a8-58f109bc8ca2', 'sp-ef572aef-6d79-493c-9ffc-113dbc7296cc', 'sp-b63bd4fd-2050-4c92-a237-576f6f6c97cb', 'sp-6e3dad50-bc58-4050-9b54-94670e3c0bd3', 'sp-d9fcecbd-49f7-4467-b70b-3e3267fca7ce', 'sp-bf0f98ec-4fc0-41fc-ae04-6160935e6b7a', 'sp-b9958e75-41ba-4d62-9edc-2af171e562cf', 'sp-caee69a4-7f3d-40f4-9857-b5cdad222f7e', 'sp-6d450dc7-7597-46cb-be95-79ebbe5be0b6', 'sp-34641729-258a-485a-8819-7bf87ca5e572'], null, null, null),
('rnb-alt', 'R&B alternatif', 'Frank Ocean, SZA, The Weeknd…', 17, array['sp-ceb3f5b7-9f1a-430f-afbe-976fdcf30482', 'sp-d0c7656d-8169-4f77-9dbe-b8f24e40105d', 'sp-f23ef341-33bd-47c1-b83c-846a78581f05', 'sp-201412c6-7ced-472b-87a9-9259ec3c07d3', 'sp-d8fd8d9b-473b-4f06-83c8-869b1bb9de89', 'sp-07832b42-8826-4ab1-acd3-c49a2f595ffe', 'sp-e520459c-dff4-491d-a6e4-c97be35e0044', 'sp-a7472b5e-9b6e-48a6-b910-37c940487086', 'sp-ca9766a0-1c30-43e6-a213-bac1334efc4a', 'sp-b46e298d-d3a5-4695-a03e-63e8c523b23e', 'sp-272989c8-5535-492d-a25c-9f58803e027f', 'sp-c8b03190-306c-4120-bb0b-6f2ebfc06ea9', 'sp-ad322b8b-31b2-437d-8fd8-1af13c1d7b91'], null, 2010, null),
('pop-urbaine', 'Pop urbaine', 'Aya Nakamura, Dadju, Tayc…', 18, array['sp-4sbXXFzEWJY2zsZjelerjX', 'sp-b2fbd053-4380-412c-95d2-35c6da8f1011', 'sp-c05e50ac-63f1-4f65-a9d6-154ce3e82654', 'sp-2c907ae4-162f-4b02-b86a-0aa8fec45c49', 'sp-507ccf29-0d49-4219-a1a2-1b98f8e91ad0', 'sp-0c980a2b-ca09-4d04-ad80-e7c2ce9621fb', 'sp-b40f0299-fa59-41fb-80bb-cbc091c5452f', 'sp-7IlRNXHjoOCgEAWN5qYksg', 'sp-617884f3-e53c-4ec7-bd83-7231ad5d7788', 'sp-d03d13ab-c055-4028-80a1-c1329abf8550', 'soolking', 'sp-465cc0d9-9429-471d-bc35-c3def57a9320', 'sp-ad29aaaf-c93b-4841-8730-380a2c85986a', 'sp-aad54e51-0619-4b21-a69b-d0901d2ef7e0', 'sp-02f5184f-f0fa-4088-aba7-cd0f3bf01b05', 'sp-dc51567e-a9fe-4fd1-9724-9d0cca4af0d0', 'sp-f3a2cc8a-7a6d-4ba4-a04a-3f6b18b64e01', 'sp-2d3241e8-ef2e-4fa4-840c-2d362dcd151c', 'sp-0052c396-de2c-4fca-8bd8-d30f73cc92d7', 'sp-7713d35f-a6dd-434e-aeae-73d87a9ec68a', 'sp-7b23be52-3ddb-47ee-a6bf-b2ad8542920b', 'maitre-gims'], null, 2005, null),
('plugg', 'Plugg', 'kanii, Bay Swag…', 19, array['sp-69d6d79d-4069-449e-9a2b-8f34051aaea5', 'sp-1df4ebe1-48d3-4397-bf44-04323af730d0'], null, 2016, null),
('rap-quebecois', 'Rap québécois', 'Rowjay…', 20, array['sp-c1c1b0d3-19db-46ed-8b08-24ade91d0057'], null, null, null)
on conflict (k) do update set nom = excluded.nom, sous = excluded.sous, ord = excluded.ord, aks = excluded.aks, st = excluded.st, y0 = excluded.y0, y1 = excluded.y1;
select public.niche_refresh();

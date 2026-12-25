-- Badges gagnés dans les jeux. Le jeu les annonce au launcher, qui les envoie ici.
-- Seuls les badges de cette liste sont acceptés. Ils sont décoratifs : ils ne donnent aucun droit.
create table if not exists public.badges_jeux (
  jeu text not null check (jeu ~ '^[a-z0-9-]{2,40}$'),
  badge text not null check (badge ~ '^[a-z0-9-]{2,40}$'), primary key (jeu,badge)
);
alter table public.badges_jeux enable row level security; revoke all on public.badges_jeux from anon, authenticated;
insert into public.badges_jeux(jeu,badge) values
  ('minuit','premiere-nuit'),
  ('minuit','avant-le-bal'),
  ('minuit','la-boite'),
  ('minuit','premier-boss'),
  ('minuit','tapis-cloue'),
  ('minuit','lustre-eteint'),
  ('minuit','six-heures'),
  ('minuit','colette'),
  ('minuit','registre-complet'),
  ('minuit','fin'),
  ('minuit','sans-mourir'),
  ('minuit','cauchemar')
on conflict do nothing;

create or replace function public.gagner_badges(p_jeu text, p_badges text[]) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); begin
  if p_badges is null or cardinality(p_badges) > 100 then raise exception 'jeu_invalide'; end if;
  perform public.kd_limite(u,'badges',60,interval '1 hour');
  if public.kd_restreint(u,p_jeu) then return; end if;
  insert into public.badges(membre,badge) select u, j.jeu || ':' || j.badge from public.badges_jeux j
    where j.jeu = p_jeu and j.badge = any(p_badges) and exists (select 1 from public.profils where id = u) on conflict do nothing;
end $$;

-- Les badges sont rendus dans l'ordre où ils ont été gagnés.
create or replace function public.synchroniser(p_jeu text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); av public.profils; ecart int; begin
  select * into av from public.profils where id = u for update;
  if not found then return jsonb_build_object('profil', null); end if;
  if p_jeu is not null then
    if public.kd_restreint(u,p_jeu) then p_jeu := null; end if;
    if p_jeu is not null and p_jeu !~ '^[a-z0-9-]{2,40}$' then raise exception 'jeu_invalide'; end if;
    -- Le serveur compte le temps lui-même, d'un battement au suivant.
    ecart := case when av.jeu = p_jeu and av.vu_le > now() - interval '180 seconds' then extract(epoch from now() - av.vu_le)::int else 0 end;
    if p_jeu is not null then insert into public.temps_jeu as t (membre,jeu,secondes) values (u,p_jeu,0)
      on conflict (membre,jeu) do update set secondes = t.secondes + ecart, derniere = now(); end if;
    insert into public.badges(membre,badge) select u,'cle' where p_jeu = 'minuit' on conflict do nothing;
    insert into public.badges(membre,badge) select u,'galaxie' where (select count(*) from public.temps_jeu where membre = u) >= 3 on conflict do nothing;
  end if;
  update public.profils set vu_le = now(), jeu = p_jeu where id = u returning * into av;
  return jsonb_build_object(
    'profil', public.kd_fiche(av) || jsonb_build_object('statut',av.statut,'banniere',av.banniere,'phrase',av.phrase,'insigne',av.insigne,
      'profil',av.vis_profil,'jeux',av.vis_jeux,'temps',av.vis_temps,'niveau',public.kd_niveau(u),'cree_le',av.cree_le),
    'parties', coalesce((select jsonb_agg(jsonb_build_object('jeu',jeu,'secondes',secondes,'derniere',derniere)) from public.temps_jeu where membre = u), '[]'),
    'badges', coalesce((select jsonb_agg(badge order by gagne_le, badge) from public.badges where membre = u), '[]'),
    'amis', coalesce((select jsonb_agg(public.kd_fiche(q) || jsonb_build_object('statut',public.kd_presence(q),
        'jeu', case when public.kd_presence(q) = 'jeu' then q.jeu end, 'epingle', exists (select 1 from public.epingles e where e.qui = u and e.cible = q.id), 'visibilite', q.vis_profil))
        from public.amities m join public.profils q on q.id = case when m.a = u then m.b else m.a end where u in (m.a,m.b) and m.acceptee), '[]'),
    'recu', coalesce((select jsonb_agg(public.kd_fiche(q)) from public.amities m join public.profils q on q.id = m.demandeur where u in (m.a,m.b) and not m.acceptee and m.demandeur <> u), '[]'),
    'envoye', coalesce((select jsonb_agg(public.kd_fiche(q)) from public.amities m join public.profils q on q.id = case when m.a = u then m.b else m.a end where m.demandeur = u and not m.acceptee), '[]'),
    'bloques', coalesce((select jsonb_agg(public.kd_fiche(q)) from public.blocages x join public.profils q on q.id = x.cible where x.qui = u), '[]')) || public.kd_studio_joueur(u);
end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure as s from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('gagner_badges','synchroniser') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.s);
    execute format('grant execute on function %s to authenticated', f.s);
  end loop;
end $$;

-- KING DUCK · base de données des comptes
-- Aucune table n'est lisible directement : le launcher passe uniquement par les fonctions ci-dessous.

create table if not exists public.profils (
  id uuid primary key references auth.users(id) on delete cascade,
  pseudo text not null,
  cle text not null unique,
  avatar smallint not null default 4 check (avatar between 0 and 8),
  statut text not null default 'dispo' check (statut in ('dispo','occupe','invisible')),
  banniere text not null default 'baie' check (banniere in ('baie','aurore','nuages','neons','espace')),
  phrase smallint not null default 0 check (phrase between 0 and 7),
  insigne text not null default 'couronne',
  vis_profil text not null default 'prive' check (vis_profil in ('prive','amis','public')),
  vis_jeux text not null default 'prive' check (vis_jeux in ('prive','amis','public')),
  vis_temps text not null default 'prive' check (vis_temps in ('prive','amis','public')),
  jeu text, vu_le timestamptz,
  accepte_le timestamptz not null default now(),
  cree_le timestamptz not null default now(),
  pseudo_le timestamptz
);
create table if not exists public.amities (
  a uuid not null references public.profils(id) on delete cascade,
  b uuid not null references public.profils(id) on delete cascade,
  demandeur uuid not null, acceptee boolean not null default false,
  cree_le timestamptz not null default now(),
  primary key (a,b), check (a < b), check (demandeur in (a,b))
);
create index if not exists amities_b on public.amities(b);
create table if not exists public.blocages (
  qui uuid not null references public.profils(id) on delete cascade,
  cible uuid not null references public.profils(id) on delete cascade,
  cree_le timestamptz not null default now(), primary key (qui,cible), check (qui <> cible)
);
create index if not exists blocages_cible on public.blocages(cible);
create table if not exists public.epingles (
  qui uuid not null references public.profils(id) on delete cascade,
  cible uuid not null references public.profils(id) on delete cascade, primary key (qui,cible)
);
create index if not exists epingles_cible on public.epingles(cible);
create table if not exists public.temps_jeu (
  membre uuid not null references public.profils(id) on delete cascade,
  jeu text not null check (jeu ~ '^[a-z0-9-]{2,40}$'),
  secondes integer not null default 0, masque boolean not null default false,
  derniere timestamptz not null default now(), primary key (membre,jeu)
);
create table if not exists public.badges (
  membre uuid not null references public.profils(id) on delete cascade,
  badge text not null, gagne_le timestamptz not null default now(), primary key (membre,badge)
);
create table if not exists public.signalements (
  id bigint generated always as identity primary key,
  auteur uuid references public.profils(id) on delete set null,
  cible uuid references public.profils(id) on delete set null,
  pseudo_cible text, motif text not null check (length(motif) <= 60),
  detail text not null default '' check (length(detail) <= 400),
  traite boolean not null default false, cree_le timestamptz not null default now()
);
create index if not exists signalements_auteur on public.signalements(auteur);
create index if not exists signalements_cible on public.signalements(cible);
create table if not exists public.codes_secours (
  membre uuid not null references auth.users(id) on delete cascade,
  empreinte bytea not null, primary key (membre,empreinte)
);
create table if not exists public.limites (
  membre uuid not null references auth.users(id) on delete cascade,
  quoi text not null, debut timestamptz not null, n integer not null, primary key (membre,quoi)
);

do $$ declare t text; begin
  foreach t in array array['profils','amities','blocages','epingles','temps_jeu','badges','signalements','codes_secours','limites'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- ---------- outils internes ----------
create or replace function public.kd_cle(p text) returns text language sql immutable set search_path = '' as $$
  select translate(lower(p), 'àâäáãåçéèêëíìîïñóòôöõúùûüýÿ', 'aaaaaaceeeeiiiinooooouuuuyy') $$;

create or replace function public.kd_pseudo_ok(p text) returns boolean language sql immutable set search_path = '' as $$
  select p ~ '^[[:alnum:]_.-]{3,20}$' and p ~ '[[:alpha:]]' and length(regexp_replace(p,'[^0-9]','','g')) < 8
    and lower(p) !~ '\.(com|org|fr|net|be|ch|io|gg|me|eu|co|ca|info|dev)$'
    and public.kd_cle(p) !~ '^(kingduck|king-duck|king_duck|king\.duck|admin|administrateur|moderateur|moderation|support|itow.|systeme)' $$;

create or replace function public.kd_uid() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid(); begin
  if u is null then raise exception 'non_connecte'; end if;
  -- Avec la double authentification active, le mot de passe seul ne donne accès à rien.
  if coalesce(auth.jwt()->>'aal','aal1') <> 'aal2'
     and exists (select 1 from auth.mfa_factors f where f.user_id = u and f.status::text = 'verified')
    then raise exception 'a2f_requise'; end if;
  return u;
end $$;

create or replace function public.kd_limite(u uuid, p_quoi text, p_max int, p_duree interval) returns void
language plpgsql security definer set search_path = '' as $$
declare c int; begin
  insert into public.limites as l values (u, p_quoi, now(), 1)
  on conflict (membre,quoi) do update set
    n = case when l.debut < now() - p_duree then 1 else l.n + 1 end,
    debut = case when l.debut < now() - p_duree then now() else l.debut end
  returning n into c;
  if c > p_max then raise exception 'trop_de_demandes'; end if;
end $$;

create or replace function public.kd_amis(x uuid, y uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.amities where a = least(x,y) and b = greatest(x,y) and acceptee) $$;
create or replace function public.kd_bloque(x uuid, y uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocages where (qui=x and cible=y) or (qui=y and cible=x)) $$;
create or replace function public.kd_niveau(u uuid) returns int language sql stable security definer set search_path = '' as $$
  select 1 + floor(sqrt(coalesce(sum(secondes),0) / 1800.0))::int from public.temps_jeu where membre = u $$;
create or replace function public.kd_presence(p public.profils) returns text language sql stable set search_path = '' as $$
  select case when p.statut = 'invisible' or p.vu_le is null or p.vu_le < now() - interval '150 seconds' then 'absent'
              when p.jeu is not null and p.vis_jeux <> 'prive' and p.vis_profil <> 'prive' then 'jeu' else p.statut end $$;
create or replace function public.kd_fiche(p public.profils) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'pseudo', p.pseudo, 'avatar', p.avatar) $$;

-- ---------- profil ----------
create or replace function public.pseudo_libre(p_pseudo text) returns text language sql stable security definer set search_path = '' as $$
  select case when not public.kd_pseudo_ok(p_pseudo) then 'invalide'
    when exists (select 1 from public.profils where cle = public.kd_cle(p_pseudo)) then 'pris' else 'libre' end $$;

create or replace function public.creer_profil(p_pseudo text, p_avatar int, p_accord boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); begin
  if p_accord is not true then raise exception 'accord_requis'; end if;
  if not public.kd_pseudo_ok(p_pseudo) then raise exception 'pseudo_invalide'; end if;
  insert into public.profils(id,pseudo,cle,avatar) values (u, p_pseudo, public.kd_cle(p_pseudo), p_avatar);
  insert into public.badges(membre,badge) values (u,'couronne') on conflict do nothing;
exception when unique_violation then
  if exists (select 1 from public.profils where id = u) then return; end if;
  raise exception 'pseudo_pris';
end $$;

create or replace function public.changer_pseudo(p_pseudo text) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); begin
  if not public.kd_pseudo_ok(p_pseudo) then raise exception 'pseudo_invalide'; end if;
  if exists (select 1 from public.profils where id = u and pseudo_le > now() - interval '7 days') then raise exception 'pseudo_trop_tot'; end if;
  update public.profils set pseudo = p_pseudo, cle = public.kd_cle(p_pseudo), pseudo_le = now() where id = u;
exception when unique_violation then raise exception 'pseudo_pris';
end $$;

create or replace function public.regler_profil(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); b text := p->>'insigne'; vp text; vj text; vt text; begin
  if b is not null and b <> 'aucun' and not exists (select 1 from public.badges where membre = u and badge = b) then raise exception 'badge_non_gagne'; end if;
  update public.profils set avatar = coalesce((p->>'avatar')::int, avatar), statut = coalesce(p->>'statut', statut),
    banniere = coalesce(p->>'banniere', banniere), phrase = coalesce((p->>'phrase')::int, phrase), insigne = coalesce(b, insigne),
    vis_profil = coalesce(p->>'vis_profil', vis_profil), vis_jeux = coalesce(p->>'vis_jeux', vis_jeux), vis_temps = coalesce(p->>'vis_temps', vis_temps)
  where id = u returning vis_profil, vis_jeux, vis_temps into vp, vj, vt;
  -- Les jeux ne sont jamais plus visibles que le profil, ni les durées plus que les jeux.
  if array_position(array['prive','amis','public'], vj) > array_position(array['prive','amis','public'], vp) then vj := vp; end if;
  if array_position(array['prive','amis','public'], vt) > array_position(array['prive','amis','public'], vj) then vt := vj; end if;
  update public.profils set vis_jeux = vj, vis_temps = vt where id = u;
end $$;

create or replace function public.masquer_jeu(p_jeu text, p_masque boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); begin
  update public.temps_jeu set masque = p_masque where membre = u and jeu = p_jeu; end $$;

-- ---------- battement : présence, temps de jeu et tout le réseau en un seul appel ----------
create or replace function public.synchroniser(p_jeu text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); av public.profils; ecart int; begin
  select * into av from public.profils where id = u for update;
  if not found then return jsonb_build_object('profil', null); end if;
  if p_jeu is not null then
    if p_jeu !~ '^[a-z0-9-]{2,40}$' then raise exception 'jeu_invalide'; end if;
    -- Le serveur compte le temps lui-même, d'un battement au suivant.
    ecart := case when av.jeu = p_jeu and av.vu_le > now() - interval '180 seconds' then extract(epoch from now() - av.vu_le)::int else 0 end;
    insert into public.temps_jeu as t (membre,jeu,secondes) values (u,p_jeu,0)
      on conflict (membre,jeu) do update set secondes = t.secondes + ecart, derniere = now();
    insert into public.badges(membre,badge) select u,'cle' where p_jeu = 'minuit' on conflict do nothing;
    insert into public.badges(membre,badge) select u,'galaxie' where (select count(*) from public.temps_jeu where membre = u) >= 3 on conflict do nothing;
  end if;
  update public.profils set vu_le = now(), jeu = p_jeu where id = u returning * into av;
  return jsonb_build_object(
    'profil', public.kd_fiche(av) || jsonb_build_object('statut',av.statut,'banniere',av.banniere,'phrase',av.phrase,'insigne',av.insigne,
      'profil',av.vis_profil,'jeux',av.vis_jeux,'temps',av.vis_temps,'niveau',public.kd_niveau(u),'cree_le',av.cree_le),
    'parties', coalesce((select jsonb_agg(jsonb_build_object('jeu',jeu,'secondes',secondes,'derniere',derniere)) from public.temps_jeu where membre = u), '[]'),
    'badges', coalesce((select jsonb_agg(badge) from public.badges where membre = u), '[]'),
    'amis', coalesce((select jsonb_agg(public.kd_fiche(q) || jsonb_build_object('statut',public.kd_presence(q),
        'jeu', case when public.kd_presence(q) = 'jeu' then q.jeu end, 'epingle', exists (select 1 from public.epingles e where e.qui = u and e.cible = q.id), 'visibilite', q.vis_profil))
        from public.amities m join public.profils q on q.id = case when m.a = u then m.b else m.a end where u in (m.a,m.b) and m.acceptee), '[]'),
    'recu', coalesce((select jsonb_agg(public.kd_fiche(q)) from public.amities m join public.profils q on q.id = m.demandeur where u in (m.a,m.b) and not m.acceptee and m.demandeur <> u), '[]'),
    'envoye', coalesce((select jsonb_agg(public.kd_fiche(q)) from public.amities m join public.profils q on q.id = case when m.a = u then m.b else m.a end where m.demandeur = u and not m.acceptee), '[]'),
    'bloques', coalesce((select jsonb_agg(public.kd_fiche(q)) from public.blocages x join public.profils q on q.id = x.cible where x.qui = u), '[]'));
end $$;

create or replace function public.voir_profil(p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); q public.profils; ami boolean; r jsonb; rang int; begin
  select * into q from public.profils where id = p_id;
  if not found or public.kd_bloque(u,p_id) then return null; end if;
  ami := public.kd_amis(u,p_id); rang := case when u = p_id then 0 when ami then 1 else 2 end;
  r := public.kd_fiche(q) || jsonb_build_object('ami', ami, 'visible', array_position(array['prive','amis','public'], q.vis_profil) - 1 >= rang);
  if ami then r := r || jsonb_build_object('presence', public.kd_presence(q)); end if;
  if not (r->>'visible')::boolean then return r; end if;
  r := r || jsonb_build_object('banniere',q.banniere,'phrase',q.phrase,'niveau',public.kd_niveau(p_id));
  if q.insigne <> 'cle' or array_position(array['prive','amis','public'], q.vis_jeux) - 1 >= rang then r := r || jsonb_build_object('insigne', q.insigne); end if;
  if array_position(array['prive','amis','public'], q.vis_jeux) - 1 >= rang then
    r := r || jsonb_build_object('titres', coalesce((select jsonb_agg(jsonb_build_object('jeu',t.jeu) ||
      case when array_position(array['prive','amis','public'], q.vis_temps) - 1 >= rang then jsonb_build_object('secondes',t.secondes) else '{}' end order by t.derniere desc)
      from public.temps_jeu t where t.membre = p_id and not t.masque), '[]'));
  end if;
  return r;
end $$;

-- ---------- amis ----------
create or replace function public.chercher_membres(p_texte text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); k text := public.kd_cle(trim(p_texte)); begin
  if length(k) < 3 then return '[]'; end if;
  perform public.kd_limite(u,'recherche',40,interval '1 minute');
  return coalesce((select jsonb_agg(public.kd_fiche(q)) from (select * from public.profils p
    where starts_with(p.cle, k) and p.id <> u and not exists (select 1 from public.blocages where qui = p.id and cible = u)
    order by length(p.cle), p.cle limit 8) q), '[]');
end $$;

create or replace function public.demander_ami(p_id uuid) returns text language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); m public.amities; begin
  if u = p_id or not exists (select 1 from public.profils where id = p_id) then raise exception 'membre_introuvable'; end if;
  if public.kd_bloque(u,p_id) then raise exception 'membre_introuvable'; end if;
  select * into m from public.amities where a = least(u,p_id) and b = greatest(u,p_id);
  if found then
    if m.acceptee or m.demandeur = u then return case when m.acceptee then 'ami' else 'envoye' end; end if;
    update public.amities set acceptee = true where a = m.a and b = m.b; return 'ami';
  end if;
  perform public.kd_limite(u,'demande',30,interval '1 hour');
  if (select count(*) from public.amities where demandeur = u and not acceptee) >= 100 then raise exception 'trop_de_demandes'; end if;
  insert into public.amities(a,b,demandeur) values (least(u,p_id), greatest(u,p_id), u) on conflict do nothing;
  return 'envoye';
end $$;

create or replace function public.repondre_ami(p_id uuid, p_oui boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); begin
  if p_oui then update public.amities set acceptee = true where a = least(u,p_id) and b = greatest(u,p_id) and demandeur = p_id;
  else delete from public.amities where a = least(u,p_id) and b = greatest(u,p_id) and demandeur = p_id and not acceptee; end if; end $$;

-- Annule une demande envoyée ou retire un ami.
create or replace function public.retirer_ami(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); begin
  delete from public.amities where a = least(u,p_id) and b = greatest(u,p_id) and (acceptee or demandeur = u);
  delete from public.epingles where (qui = u and cible = p_id) or (qui = p_id and cible = u); end $$;

create or replace function public.epingler(p_id uuid, p_oui boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); begin
  if p_oui and public.kd_amis(u,p_id) then insert into public.epingles values (u,p_id) on conflict do nothing;
  else delete from public.epingles where qui = u and cible = p_id; end if; end $$;

create or replace function public.bloquer(p_id uuid, p_oui boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); begin
  if not p_oui then delete from public.blocages where qui = u and cible = p_id; return; end if;
  if u = p_id or not exists (select 1 from public.profils where id = p_id) then raise exception 'membre_introuvable'; end if;
  delete from public.amities where a = least(u,p_id) and b = greatest(u,p_id);
  delete from public.epingles where (qui = u and cible = p_id) or (qui = p_id and cible = u);
  insert into public.blocages(qui,cible) values (u,p_id) on conflict do nothing; end $$;

create or replace function public.signaler(p_id uuid, p_motif text, p_detail text) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); begin
  perform public.kd_limite(u,'signalement',10,interval '1 day');
  insert into public.signalements(auteur,cible,pseudo_cible,motif,detail) select u, id, pseudo, left(p_motif,60), left(coalesce(p_detail,''),400) from public.profils where id = p_id; end $$;

-- ---------- sécurité et données ----------
create or replace function public.creer_secours() returns text[] language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); r text[] := '{}'; c text; al constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; o bytea; begin
  if coalesce(auth.jwt()->>'aal','') <> 'aal2' then raise exception 'a2f_requise'; end if;
  delete from public.codes_secours where membre = u;
  for i in 1..6 loop
    o := decode(replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-',''),'hex'); c := '';
    -- Octets 0-5, 9-15 et 16-19 : aléatoires (les autres portent la version de l'UUID).
    for k in 0..11 loop c := c || substr(al, 1 + (get_byte(o, case when k < 6 then k when k < 11 then k + 4 else 16 end) % 31), 1); end loop;
    r := r || (substr(c,1,4) || '-' || substr(c,5,4) || '-' || substr(c,9,4));
    insert into public.codes_secours values (u, sha256(convert_to(u::text || c,'UTF8')));
  end loop; return r; end $$;

create or replace function public.reste_secours() returns int language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.codes_secours where membre = auth.uid() $$;

-- Téléphone perdu : un code de secours valide retire la double authentification.
create or replace function public.utiliser_secours(p_code text) returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); begin
  if u is null then raise exception 'non_connecte'; end if;
  perform public.kd_limite(u,'secours',8,interval '1 hour');
  delete from public.codes_secours where membre = u and empreinte = sha256(convert_to(u::text || upper(regexp_replace(p_code,'[^A-Za-z0-9]','','g')),'UTF8'));
  if not found then return false; end if;
  delete from auth.mfa_factors where user_id = u; delete from public.codes_secours where membre = u; return true; end $$;

create or replace function public.mes_sessions() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); begin
  return coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'appareil',s.user_agent,'vu_le',coalesce(s.refreshed_at,s.updated_at,s.created_at),'ici', s.id::text = auth.jwt()->>'session_id') order by s.created_at desc)
    from auth.sessions s where s.user_id = u), '[]'); end $$;
create or replace function public.fermer_session(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); begin delete from auth.sessions where id = p_id and user_id = u; end $$;

create or replace function public.mes_donnees() returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); begin
  return jsonb_build_object('compte', (select jsonb_build_object('email',email,'cree_le',created_at) from auth.users where id = u),
    'profil', (select to_jsonb(p) - 'cle' from public.profils p where id = u),
    'temps_de_jeu', (select jsonb_agg(to_jsonb(t) - 'membre') from public.temps_jeu t where membre = u),
    'badges', (select jsonb_agg(to_jsonb(t) - 'membre') from public.badges t where membre = u),
    'amis', (select jsonb_agg(q.pseudo) from public.amities m join public.profils q on q.id = case when m.a = u then m.b else m.a end where u in (m.a,m.b) and m.acceptee),
    'bloques', (select jsonb_agg(q.pseudo) from public.blocages x join public.profils q on q.id = x.cible where x.qui = u),
    'signalements_envoyes', (select jsonb_agg(jsonb_build_object('motif',motif,'detail',detail,'le',cree_le)) from public.signalements where auteur = u)); end $$;

create or replace function public.supprimer_compte(p_pseudo text) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); begin
  if not exists (select 1 from public.profils where id = u and pseudo = p_pseudo) then raise exception 'pseudo_different'; end if;
  delete from auth.users where id = u; end $$;

-- ---------- droits : seules les fonctions listées sont appelables ----------
do $$ declare f record; begin
  for f in select p.oid::regprocedure as s, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('kd_cle','kd_pseudo_ok','kd_uid','kd_limite','kd_amis','kd_bloque','kd_niveau','kd_presence','kd_fiche','pseudo_libre','creer_profil','changer_pseudo','regler_profil','masquer_jeu','synchroniser','voir_profil','chercher_membres','demander_ami','repondre_ami','retirer_ami','epingler','bloquer','signaler','creer_secours','reste_secours','utiliser_secours','mes_sessions','fermer_session','mes_donnees','supprimer_compte') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.s);
    if f.proname not like 'kd\_%' then execute format('grant execute on function %s to authenticated', f.s); end if;
    if f.proname = 'pseudo_libre' then execute format('grant execute on function %s to anon', f.s); end if;
  end loop;
end $$;

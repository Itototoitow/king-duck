-- KING DUCK · espace staff : tests bêta, signalements, sanctions, actualités, rôles et journal.
-- Même principe que 001 : aucune table lisible, tout passe par des fonctions qui vérifient les droits.

alter table public.profils add column if not exists numero bigint generated always as identity (start with 1001);
create unique index if not exists profils_numero on public.profils(numero);

create table if not exists public.studio_reglages (seul boolean primary key default true check (seul), nom text not null default 'King Duck Studios');
insert into public.studio_reglages default values on conflict do nothing;
create table if not exists public.studio_roles (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'), nom text not null check (length(nom) between 1 and 32), droits text[] not null, ordre int not null default 100);
insert into public.studio_roles(id,nom,droits,ordre) values
  ('owner','Propriétaire','{all}',1),
  ('admin','Administrateur','{games,beta,tickets,posts,players,reports,warn,suspend,ban,global,audit}',2),
  ('dev','Développeur','{games,beta,tickets,posts,players}',3),
  ('mod','Modérateur','{players,reports,warn,suspend}',4),
  ('qa','Responsable QA','{beta,players,tickets}',5),
  ('read','Observateur','{ticketsRead,players,reportsRead}',6) on conflict do nothing;
create table if not exists public.studio_staff (
  membre uuid primary key references public.profils(id) on delete cascade,
  role text not null references public.studio_roles(id), portee text[], -- portee vide (null) = tous les jeux
  etat text not null default 'pending' check (etat in ('active','pending','pause')), le timestamptz not null default now());
create unique index if not exists studio_un_proprietaire on public.studio_staff((true)) where role = 'owner';
create index if not exists studio_staff_role on public.studio_staff(role);
create table if not exists public.studio_jeux (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'), nom text not null unique check (length(nom) between 1 and 48), version text not null check (length(version) <= 18), plateforme text not null check (length(plateforme) <= 24),
  genre text not null check (length(genre) <= 28), places int not null check (places between 1 and 100000), art text not null default 'minuit' check (art in ('minuit','eclipse','mousse')),
  etat text not null default 'pause' check (etat in ('active','pause','archived')), consignes text not null default '' check (length(consignes) <= 1600), cree_le timestamptz not null default now());
insert into public.studio_jeux(id,nom,version,plateforme,genre,places,art,etat,consignes) values
  ('minuit','Hôtel Minuit','1.0.3','Windows','Horreur',30,'minuit','active','Joue une partie complète, du taxi jusqu’au générique. Note ce qui bloque, ce qui est trop dur et ce qui te plaît.') on conflict do nothing;
create table if not exists public.studio_acces (
  id bigint generated always as identity primary key, jeu text not null references public.studio_jeux(id), membre uuid not null references public.profils(id) on delete cascade,
  type text not null check (type in ('active','invite','wait')), par uuid references public.profils(id) on delete set null, le timestamptz not null default now(), unique (jeu,membre));
create index if not exists studio_acces_membre on public.studio_acces(membre);
create index if not exists studio_acces_par on public.studio_acces(par);
create table if not exists public.studio_dossiers (
  id bigint generated always as identity (start with 101) primary key, sorte text not null check (sorte in ('reports','tickets')),
  cible uuid references public.profils(id) on delete cascade, par uuid references public.profils(id) on delete set null, jeu text references public.studio_jeux(id), -- jeu vide = tout King Duck
  motif text not null check (length(motif) between 1 and 140), texte text not null default '' check (length(texte) <= 1600), priorite text not null default 'mid' check (priorite in ('high','mid','low')),
  etat text not null default 'open' check (etat in ('open','doing','closed','dismissed')), attribue uuid references public.profils(id) on delete set null, note text not null default '' check (length(note) <= 1600), le timestamptz not null default now());
create index if not exists studio_dossiers_cible on public.studio_dossiers(cible);
create index if not exists studio_dossiers_par on public.studio_dossiers(par);
create index if not exists studio_dossiers_jeu on public.studio_dossiers(jeu);
create index if not exists studio_dossiers_attribue on public.studio_dossiers(attribue);
create table if not exists public.studio_sanctions (
  id bigint generated always as identity (start with 11) primary key, membre uuid not null references public.profils(id) on delete cascade,
  type text not null check (type in ('warn','suspend','ban')), jeu text references public.studio_jeux(id), -- jeu vide = tout King Duck
  motif text not null check (length(motif) between 1 and 140), note text not null default '' check (length(note) <= 1600), le timestamptz not null default now(), fin timestamptz,
  par uuid references public.profils(id) on delete set null, dossier bigint references public.studio_dossiers(id) on delete set null, vu_le timestamptz,
  levee_le timestamptz, levee_par uuid references public.profils(id) on delete set null, levee_motif text);
create index if not exists studio_sanctions_membre on public.studio_sanctions(membre);
create index if not exists studio_sanctions_par on public.studio_sanctions(par);
create index if not exists studio_sanctions_levee on public.studio_sanctions(levee_par);
create index if not exists studio_sanctions_dossier on public.studio_sanctions(dossier);
create index if not exists studio_sanctions_jeu on public.studio_sanctions(jeu);
create table if not exists public.studio_actus (
  id bigint generated always as identity primary key, jeu text not null references public.studio_jeux(id), titre text not null check (length(titre) between 1 and 70), texte text not null check (length(texte) between 1 and 1600),
  etat text not null default 'draft' check (etat in ('draft','published')), par uuid references public.profils(id) on delete set null, le timestamptz not null default now());
create index if not exists studio_actus_jeu on public.studio_actus(jeu);
create index if not exists studio_actus_par on public.studio_actus(par);
create table if not exists public.studio_journal (
  id bigint generated always as identity primary key, par uuid references public.profils(id) on delete set null, rubrique text not null, detail text not null, jeu text, le timestamptz not null default now());
create index if not exists studio_journal_par on public.studio_journal(par);

do $$ declare t text; begin
  foreach t in array array['studio_reglages','studio_roles','studio_staff','studio_jeux','studio_acces','studio_dossiers','studio_sanctions','studio_actus','studio_journal'] loop
    execute format('alter table public.%I enable row level security', t); execute format('revoke all on public.%I from anon, authenticated', t);
  end loop; end $$;

-- ---------- sanctions appliquées partout ----------
-- kd_uid_base : identité seule (sert encore à un compte suspendu pour récupérer ou effacer ses données).
create or replace function public.kd_uid_base() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid(); begin
  if u is null then raise exception 'non_connecte'; end if;
  -- Avec la double authentification active, le mot de passe seul ne donne accès à rien.
  if coalesce(auth.jwt()->>'aal','aal1') <> 'aal2'
     and exists (select 1 from auth.mfa_factors f where f.user_id = u and f.status::text = 'verified')
    then raise exception 'a2f_requise'; end if;
  return u; end $$;
create or replace function public.kd_restreint(u uuid, p_jeu text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.studio_sanctions where membre = u and type <> 'warn' and levee_le is null and (fin is null or fin > now()) and (jeu is null or jeu = p_jeu)) $$;
create or replace function public.kd_uid() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare u uuid := public.kd_uid_base(); s public.studio_sanctions; begin
  select * into s from public.studio_sanctions where membre = u and type <> 'warn' and jeu is null and levee_le is null and (fin is null or fin > now()) order by fin desc nulls first limit 1;
  if found then raise exception 'compte_suspendu' using detail = coalesce(to_char(s.fin at time zone 'Europe/Paris','DD/MM/YYYY à HH24:MI'),''), hint = s.motif; end if;
  return u; end $$;

-- ---------- droits du staff ----------
create or replace function public.kd_a_droit(u uuid, p_droit text, p_jeu text default null) returns boolean language sql stable security definer set search_path = '' as $$
  -- p_jeu : un jeu, '*' pour tout King Duck, vide pour « au moins un jeu »
  select exists (select 1 from public.studio_staff s join public.studio_roles r on r.id = s.role where s.membre = u and s.etat = 'active' and (
    s.role = 'owner' or ((p_jeu is null or s.portee is null or (p_jeu <> '*' and p_jeu = any(s.portee)))
      and (p_droit = any(r.droits) or (p_droit = 'reportsRead' and 'reports' = any(r.droits)) or (p_droit = 'ticketsRead' and 'tickets' = any(r.droits)))))) $$;
create or replace function public.kd_staff() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); begin
  if not exists (select 1 from public.studio_staff where membre = u and etat = 'active') then raise exception 'pas_staff'; end if;
  -- Un compte du staff peut bannir des gens : la double authentification est obligatoire.
  if coalesce(auth.jwt()->>'aal','aal1') <> 'aal2' then raise exception 'a2f_obligatoire'; end if;
  return u; end $$;
create or replace function public.kd_num(u uuid) returns text language sql stable security definer set search_path = '' as $$ select 'KD-' || numero from public.profils where id = u $$;
create or replace function public.kd_membre(p text) returns uuid language sql stable security definer set search_path = '' as $$ select id from public.profils where 'KD-' || numero = p $$;
create or replace function public.kd_ms(t timestamptz) returns bigint language sql immutable set search_path = '' as $$ select (extract(epoch from t) * 1000)::bigint $$;
create or replace function public.kd_note(u uuid, p_rubrique text, p_detail text, p_jeu text default null) returns void language sql security definer set search_path = '' as $$
  insert into public.studio_journal(par,rubrique,detail,jeu) values (u, p_rubrique, left(p_detail,400), p_jeu) $$;
create or replace function public.kd_refus(p text) returns void language plpgsql set search_path = '' as $$ begin raise exception 'studio:%', p; end $$;
create or replace function public.kd_texte(d jsonb, k text, m int, obligatoire boolean default true) returns text language plpgsql set search_path = '' as $$
declare v text := btrim(coalesce(d->>k,'')); begin
  if obligatoire and v = '' then perform public.kd_refus('Complète les champs obligatoires.'); end if;
  if length(v) > m then perform public.kd_refus('Un des textes est trop long.'); end if; return v; end $$;

-- ---------- lecture : chacun reçoit seulement ce que son rôle permet ----------
create or replace function public.studio_lire() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := public.kd_staff(); moi public.studio_staff; tout boolean; voit boolean := public.kd_a_droit(u,'players'); begin
  select * into moi from public.studio_staff where membre = u; tout := moi.portee is null;
  return jsonb_build_object('schema', 1, 'moi', public.kd_num(u), 'studio', (select nom from public.studio_reglages),
    'players', coalesce((select jsonb_agg(jsonb_build_object('id','KD-' || p.numero,'name',p.pseudo,'av',p.avatar)
        || case when voit then jsonb_build_object('since',public.kd_ms(p.cree_le),'online',public.kd_presence(p) <> 'absent') else jsonb_build_object('since',0,'online',false) end order by p.numero desc)
        from (select * from public.profils order by numero desc limit 3000) q join public.profils p on p.id = q.id), '[]'),
    'roles', (select jsonb_agg(jsonb_build_object('id',id,'name',nom,'rights',droits) order by ordre, nom) from public.studio_roles),
    'games', coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',nom,'build',version,'platform',plateforme,'capacity',places,'art',art,'mode',etat,'genre',genre,'note',consignes) order by cree_le)
        from public.studio_jeux where tout or id = any(moi.portee)), '[]'),
    'staff', (select jsonb_agg(jsonb_build_object('id',public.kd_num(membre),'role',role,'scope',case when portee is null then to_jsonb('*'::text) else to_jsonb(portee) end,'status',etat,'at',public.kd_ms(le)) order by (role = 'owner') desc, le desc)
        from public.studio_staff where moi.role = 'owner' or etat = 'active'),
    'access', coalesce((select jsonb_agg(jsonb_build_object('id',id::text,'g',jeu,'p',public.kd_num(membre),'type',type,'by',public.kd_num(par),'at',public.kd_ms(le)) order by le desc) from public.studio_acces where public.kd_a_droit(u,'beta',jeu)), '[]'),
    'reports', coalesce((select jsonb_agg(jsonb_build_object('id','SIG-' || id,'p',public.kd_num(cible),'by',public.kd_num(par),'g',coalesce(jeu,'*'),'reason',motif,'body',texte,'priority',priorite,'at',public.kd_ms(le),'status',etat,'assigned',coalesce(public.kd_num(attribue),''),'note',note) order by le desc)
        from (select * from public.studio_dossiers where sorte = 'reports' and public.kd_a_droit(u,'reportsRead',coalesce(jeu,'*')) order by le desc limit 1000) x), '[]'),
    'tickets', coalesce((select jsonb_agg(jsonb_build_object('id','QA-' || id,'by',public.kd_num(par),'g',jeu,'reason',motif,'body',texte,'priority',priorite,'at',public.kd_ms(le),'status',etat,'assigned',coalesce(public.kd_num(attribue),''),'note',note) order by le desc)
        from (select * from public.studio_dossiers where sorte = 'tickets' and public.kd_a_droit(u,'ticketsRead',jeu) order by le desc limit 1000) x), '[]'),
    'sanctions', coalesce((select jsonb_agg(jsonb_build_object('id','SAN-' || id,'p',public.kd_num(membre),'type',type,'scope',coalesce(jeu,'*'),'reason',motif,'note',note,'at',public.kd_ms(le),'end',public.kd_ms(fin),'by',public.kd_num(par),'report','SIG-' || dossier,'lifted',public.kd_ms(levee_le),'liftBy',public.kd_num(levee_par),'liftReason',levee_motif) order by le desc)
        from public.studio_sanctions where (tout or jeu = any(moi.portee)) and (public.kd_a_droit(u,'reports') or public.kd_a_droit(u,'warn') or public.kd_a_droit(u,'suspend') or public.kd_a_droit(u,'ban'))), '[]'),
    'posts', coalesce((select jsonb_agg(jsonb_build_object('id',id::text,'g',jeu,'title',titre,'body',texte,'at',public.kd_ms(le),'status',etat,'by',public.kd_num(par)) order by le desc) from public.studio_actus where public.kd_a_droit(u,'posts',jeu)), '[]'),
    'logs', coalesce((select jsonb_agg(jsonb_build_object('at',public.kd_ms(le),'by',public.kd_num(par),'category',rubrique,'detail',detail,'g',coalesce(jeu,'*')) order by le desc)
        from (select * from public.studio_journal where public.kd_a_droit(u,'audit') and (tout or jeu = any(moi.portee)) order by le desc limit 1000) x), '[]'));
end $$;

-- ---------- actions : une seule porte d'entrée, un contrôle par action ----------
create or replace function public.studio_agir(p_op text, p_id text, d jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_staff(); m uuid; r public.studio_roles; s public.studio_staff; g public.studio_jeux; a public.studio_acces; x public.studio_dossiers; z public.studio_sanctions; c public.studio_actus;
  l text[]; t text; v text; n int; num text; liste uuid[]; portee_jeu text; proprio boolean; noms text; begin
  d := coalesce(d,'{}'); if length(d::text) > 60000 then perform public.kd_refus('Demande trop longue.'); end if;
  select role = 'owner' into proprio from public.studio_staff where membre = u;
  perform pg_advisory_xact_lock(7310027); -- une action du staff à la fois : quotas et doublons fiables
  if p_op in ('save-staff','join-staff','pause-staff','resume-staff','remove-staff','save-role','delete-role','studio') and not proprio then perform public.kd_refus('Réservé au propriétaire du studio.'); end if;

  if p_op = 'studio' then
    update public.studio_reglages set nom = public.kd_texte(d,'name',28) where seul; perform public.kd_note(u,'settings','Nom du studio mis à jour');

  elsif p_op = 'save-staff' then
    m := public.kd_membre(coalesce(nullif(p_id,''), d->>'player')); if m is null then perform public.kd_refus('Ce joueur est introuvable.'); end if;
    select * into s from public.studio_staff where membre = m;
    if s.role = 'owner' or d->>'role' = 'owner' then perform public.kd_refus('Ce rôle est réservé.'); end if;
    if coalesce(p_id,'') = '' and s.membre is not null then perform public.kd_refus('Ce joueur est déjà dans le staff.'); end if;
    select * into r from public.studio_roles where id = d->>'role'; if not found then perform public.kd_refus('Ce rôle n’existe plus.'); end if;
    if exists (select 1 from public.studio_sanctions where membre = m and type <> 'warn' and levee_le is null and (fin is null or fin > now())) then perform public.kd_refus('Ce compte a une sanction en cours.'); end if;
    if d->>'scope' = '*' then l := null; else
      select array_agg(j.id) into l from public.studio_jeux j where j.id in (select jsonb_array_elements_text(coalesce(d->'scopes','[]')));
      if l is null then perform public.kd_refus('Sélectionne au moins un jeu.'); end if; end if;
    insert into public.studio_staff(membre,role,portee,etat) values (m, r.id, l, 'pending')
      on conflict (membre) do update set role = excluded.role, portee = excluded.portee;
    perform public.kd_note(u,'staff', case when s.membre is null then 'Invitation au staff pour ' else 'Accès mis à jour pour ' end || (select pseudo from public.profils where id = m) || ' · ' || r.nom);

  elsif p_op in ('pause-staff','resume-staff','remove-staff') then
    m := public.kd_membre(p_id); select * into s from public.studio_staff where membre = m; if not found or s.role = 'owner' then perform public.kd_refus('Modification impossible.'); end if;
    if p_op = 'remove-staff' then delete from public.studio_staff where membre = m;
    elsif s.etat = 'pending' then perform public.kd_refus('Cette personne n’a pas encore accepté l’invitation.');
    else update public.studio_staff set etat = case p_op when 'pause-staff' then 'pause' else 'active' end where membre = m; end if;
    perform public.kd_note(u,'staff', case p_op when 'pause-staff' then 'Accès du staff suspendus' when 'resume-staff' then 'Accès rétablis' else 'Accès du staff retirés' end || ' · ' || (select pseudo from public.profils where id = m));

  elsif p_op = 'save-role' then
    v := public.kd_texte(d,'name',32); if p_id = 'owner' then perform public.kd_refus('Ce rôle est réservé.'); end if;
    if exists (select 1 from public.studio_roles where public.kd_cle(nom) = public.kd_cle(v) and id <> coalesce(p_id,'')) then perform public.kd_refus('Ce nom est déjà utilisé.'); end if;
    select array_agg(distinct q) into l from jsonb_array_elements_text(coalesce(d->'rights','[]')) q where q in ('games','beta','ticketsRead','tickets','posts','players','reportsRead','reports','warn','suspend','ban','global','audit');
    if l is null or l = '{global}' then perform public.kd_refus('Sélectionne au moins une permission.'); end if;
    if l && '{warn,suspend,ban,beta}' and not 'players' = any(l) then l := l || 'players'::text; end if;
    if 'global' = any(l) and not l && '{warn,suspend,ban}' then perform public.kd_refus('Choisis aussi un type de sanction.'); end if;
    if coalesce(p_id,'') <> '' then update public.studio_roles set nom = v, droits = l where id = p_id; if not found then perform public.kd_refus('Ce rôle n’existe plus.'); end if;
    else insert into public.studio_roles(id,nom,droits) values ('role-' || left(replace(gen_random_uuid()::text,'-',''),10), v, l); end if;
    perform public.kd_note(u,'roles', case when coalesce(p_id,'') <> '' then 'Rôle modifié · ' else 'Rôle créé · ' end || v);
  elsif p_op = 'delete-role' then
    if p_id = 'owner' or exists (select 1 from public.studio_staff where role = p_id) then perform public.kd_refus('Ce rôle est encore utilisé.'); end if;
    delete from public.studio_roles where id = p_id returning nom into v; if v is null then perform public.kd_refus('Ce rôle n’existe plus.'); end if; perform public.kd_note(u,'roles','Rôle supprimé · ' || v);

  elsif p_op = 'game' then
    if not public.kd_a_droit(u,'games', case when coalesce(p_id,'') = '' then '*' else p_id end) then perform public.kd_refus('Ton rôle ne permet pas de modifier ce jeu.'); end if;
    v := public.kd_texte(d,'name',48); if (d->>'capacity') !~ '^\d{1,6}$' then perform public.kd_refus('Le nombre de places n’est pas valable.'); end if; n := (d->>'capacity')::int;
    if n < greatest(1,(select count(*) from public.studio_acces where jeu = p_id and type <> 'wait')) or n > 100000 then perform public.kd_refus('Il faut assez de places pour les testeurs déjà inscrits.'); end if;
    if exists (select 1 from public.studio_jeux where public.kd_cle(nom) = public.kd_cle(v) and id <> coalesce(p_id,'')) then perform public.kd_refus('Ce titre existe déjà.'); end if;
    if d->>'art' not in ('minuit','eclipse','mousse') or d->>'mode' not in ('active','pause','archived') then perform public.kd_refus('Réglage inconnu.'); end if;
    if coalesce(p_id,'') = '' then t := left(trim(both '-' from regexp_replace(public.kd_cle(v),'[^a-z0-9]+','-','g')),36); if length(t) < 2 or exists (select 1 from public.studio_jeux where id = t) then t := left('jeu-' || t,30) || '-' || left(gen_random_uuid()::text,4); end if;
      insert into public.studio_jeux(id,nom,version,plateforme,genre,places,art,etat,consignes) values (t, v, public.kd_texte(d,'build',18), public.kd_texte(d,'platform',24), public.kd_texte(d,'genre',28), n, d->>'art', d->>'mode', public.kd_texte(d,'note',1600,false));
    else t := p_id; update public.studio_jeux set nom = v, version = public.kd_texte(d,'build',18), plateforme = public.kd_texte(d,'platform',24), genre = public.kd_texte(d,'genre',28), places = n, art = d->>'art', etat = d->>'mode', consignes = public.kd_texte(d,'note',1600,false) where id = p_id; if not found then perform public.kd_refus('Ce jeu est introuvable.'); end if; end if;
    perform public.kd_note(u,'games','Jeu enregistré · ' || v, t);

  elsif p_op = 'testers' then
    select * into g from public.studio_jeux where id = d->>'game'; if not found or not public.kd_a_droit(u,'beta',g.id) then perform public.kd_refus('Ton rôle ne permet pas de gérer ce test.'); end if;
    if g.etat = 'archived' then perform public.kd_refus('Ce jeu est archivé.'); end if; t := d->>'method'; if t is null or t not in ('active','invite','wait') then perform public.kd_refus('Type d’accès inconnu.'); end if;
    if t <> 'wait' and g.etat <> 'active' then perform public.kd_refus('La bêta est en pause. Utilise la liste d’attente.'); end if;
    select array_agg(distinct public.kd_membre(q)) into liste from jsonb_array_elements_text(coalesce(d->'pids','[]')) q;
    if liste is null or array_position(liste,null) is not null or cardinality(liste) > 200 then perform public.kd_refus('Sélectionne des joueurs valables.'); end if;
    if t <> 'wait' and g.places - (select count(*) from public.studio_acces where jeu = g.id and type <> 'wait') < cardinality(liste) then perform public.kd_refus('Pas assez de places. Utilise la liste d’attente ou augmente les places.'); end if;
    if exists (select 1 from unnest(liste) q where public.kd_restreint(q,g.id)) then perform public.kd_refus('Un de ces comptes est bloqué pour ce jeu.'); end if;
    if exists (select 1 from public.studio_acces where jeu = g.id and membre = any(liste)) then perform public.kd_refus('Un de ces joueurs figure déjà dans la liste.'); end if;
    insert into public.studio_acces(jeu,membre,type,par) select g.id, q, t, u from unnest(liste) q; select string_agg(pseudo,', ') into noms from public.profils where id = any(liste);
    perform public.kd_note(u,'beta', case t when 'active' then 'Accès bêta · ' when 'invite' then 'Invitation · ' else 'Liste d’attente · ' end || noms, g.id);
  elsif p_op in ('remove-access','advance') then
    select * into a from public.studio_acces where id::text = p_id; if not found or not public.kd_a_droit(u,'beta',a.jeu) then perform public.kd_refus('Accès introuvable.'); end if;
    select pseudo into noms from public.profils where id = a.membre;
    if p_op = 'remove-access' then delete from public.studio_acces where id = a.id; perform public.kd_note(u,'beta','Retrait de la liste · ' || noms, a.jeu);
    else select * into g from public.studio_jeux where id = a.jeu; if a.type <> 'wait' then perform public.kd_refus('C’est au joueur d’accepter son invitation.'); end if;
      if g.etat <> 'active' then perform public.kd_refus('La bêta est en pause.'); end if; if public.kd_restreint(a.membre,a.jeu) then perform public.kd_refus('Ce compte est bloqué pour ce jeu.'); end if;
      if g.places <= (select count(*) from public.studio_acces where jeu = g.id and type <> 'wait') then perform public.kd_refus('Il n’y a plus de place.'); end if;
      update public.studio_acces set type = 'invite', le = now(), par = u where id = a.id; perform public.kd_note(u,'beta','Invitation envoyée · ' || noms, a.jeu); end if;

  elsif p_op in ('post','toggle-post','delete-post') then
    if coalesce(p_id,'') <> '' then select * into c from public.studio_actus where id::text = p_id; if not found or not public.kd_a_droit(u,'posts',c.jeu) then perform public.kd_refus('Actualité introuvable.'); end if; end if;
    if p_op = 'post' then
      if not public.kd_a_droit(u,'posts',d->>'game') or not exists (select 1 from public.studio_jeux where id = d->>'game') then perform public.kd_refus('Ton rôle ne permet pas de publier pour ce jeu.'); end if; if coalesce(d->>'status','') not in ('draft','published') then perform public.kd_refus('Réglage inconnu.'); end if;
      if c.id is null then insert into public.studio_actus(jeu,titre,texte,etat,par) values (d->>'game', public.kd_texte(d,'title',70), public.kd_texte(d,'body',1600), d->>'status', u);
      else update public.studio_actus set jeu = d->>'game', titre = public.kd_texte(d,'title',70), texte = public.kd_texte(d,'body',1600), etat = d->>'status', par = u, le = now() where id = c.id; end if;
      perform public.kd_note(u,'posts','Actualité enregistrée · ' || (d->>'title'), d->>'game');
    elsif c.id is null then perform public.kd_refus('Actualité introuvable.');
    elsif p_op = 'delete-post' then delete from public.studio_actus where id = c.id; perform public.kd_note(u,'posts','Suppression · ' || c.titre, c.jeu);
    else update public.studio_actus set etat = case c.etat when 'draft' then 'published' else 'draft' end, le = now(), par = u where id = c.id; perform public.kd_note(u,'posts', case c.etat when 'draft' then 'Publication · ' else 'Dépublication · ' end || c.titre, c.jeu); end if;

  elsif p_op = 'create-issue' then
    if p_id not in ('reports','tickets') then perform public.kd_refus('Action inconnue.'); end if; if not public.kd_a_droit(u,p_id,d->>'game') or not exists (select 1 from public.studio_jeux where id = d->>'game') then perform public.kd_refus('Ton rôle ne permet pas cette action.'); end if;
    m := public.kd_membre(d->>'player'); if m is null then perform public.kd_refus('Sélectionne un joueur.'); end if; if coalesce(d->>'priority','') not in ('high','mid','low') then perform public.kd_refus('Réglage inconnu.'); end if;
    insert into public.studio_dossiers(sorte,cible,par,jeu,motif,texte,priorite) values (p_id, case p_id when 'reports' then m end, case p_id when 'reports' then u else m end, d->>'game', public.kd_texte(d,'reason',70), public.kd_texte(d,'body',1600), d->>'priority') returning id::text into num;
    perform public.kd_note(u,p_id, case p_id when 'reports' then 'SIG-' else 'QA-' end || num || ' créé · ' || (d->>'reason'), d->>'game');
  elsif p_op in ('reports','tickets') then
    select * into x from public.studio_dossiers where sorte = p_op and case p_op when 'reports' then 'SIG-' else 'QA-' end || id = p_id; if not found or not public.kd_a_droit(u,p_op,coalesce(x.jeu,'*')) then perform public.kd_refus('Ton rôle ne permet pas de modifier ce dossier.'); end if;
    if coalesce(d->>'priority','') not in ('high','mid','low') or coalesce(d->>'status','') not in ('open','doing','closed','dismissed') or (p_op = 'tickets' and d->>'status' = 'dismissed') then perform public.kd_refus('Réglage inconnu.'); end if;
    m := null; if coalesce(d->>'assigned','') <> '' then m := public.kd_membre(d->>'assigned'); if m is null or not public.kd_a_droit(m,p_op,coalesce(x.jeu,'*')) then perform public.kd_refus('Cette personne n’a pas les droits pour ce dossier.'); end if; end if;
    update public.studio_dossiers set priorite = d->>'priority', etat = d->>'status', attribue = m, note = public.kd_texte(d,'note',1600,false) where id = x.id;
    perform public.kd_note(u,p_op, p_id || ' · ' || case d->>'status' when 'open' then 'Nouveau' when 'doing' then 'En cours' when 'closed' then 'Résolu' else 'Classé' end, x.jeu);

  elsif p_op = 'apply' then
    t := d->>'type'; if t is null or t not in ('warn','suspend','ban') then perform public.kd_refus('Mesure inconnue.'); end if; portee_jeu := nullif(d->>'scope','*');
    if d->>'scope' is null or not public.kd_a_droit(u,t,d->>'scope') or (portee_jeu is null and not public.kd_a_droit(u,'global','*')) then perform public.kd_refus('Ton rôle ne permet pas cette mesure.'); end if;
    if portee_jeu is not null and not exists (select 1 from public.studio_jeux where id = portee_jeu) then perform public.kd_refus('Ce jeu est introuvable.'); end if;
    m := public.kd_membre(p_id); if m is null then perform public.kd_refus('Ce joueur est introuvable.'); end if; if exists (select 1 from public.studio_staff where membre = m) then perform public.kd_refus('Un membre du staff ne peut pas être sanctionné. Retire-le d’abord du staff.'); end if;
    select pseudo into noms from public.profils where id = m; if t = 'ban' and btrim(coalesce(d->>'check','')) <> noms then perform public.kd_refus('Saisis le pseudo exact pour confirmer le bannissement.'); end if;
    n := null; if t = 'suspend' then if coalesce(d->>'duration','') !~ '^\d{1,3}$' then perform public.kd_refus('Choisis une durée entre 1 et 365 jours.'); end if; n := (d->>'duration')::int; if n not between 1 and 365 then perform public.kd_refus('Choisis une durée entre 1 et 365 jours.'); end if; end if;
    if t <> 'warn' and public.kd_restreint(m,portee_jeu) then perform public.kd_refus('Une restriction est déjà en cours. Lève-la avant de la remplacer.'); end if;
    if coalesce(d->>'report','') <> '' then select * into x from public.studio_dossiers where sorte = 'reports' and 'SIG-' || id = d->>'report';
      if not found or x.cible is distinct from m or not public.kd_a_droit(u,'reports',coalesce(x.jeu,'*')) then perform public.kd_refus('Ce signalement ne correspond pas.'); end if; end if;
    insert into public.studio_sanctions(membre,type,jeu,motif,note,fin,par,dossier) values (m, t, portee_jeu, public.kd_texte(d,'reason',140), public.kd_texte(d,'note',1600,false), case when n is not null then now() + make_interval(days => n) end, u, x.id);
    if x.id is not null then update public.studio_dossiers set etat = 'closed', attribue = u where id = x.id; end if;
    perform public.kd_note(u,'sanctions', case t when 'warn' then 'Avertissement' when 'suspend' then 'Suspension de ' || n || ' j' else 'Bannissement' end || ' · ' || noms, portee_jeu);
  elsif p_op = 'lift' then
    select * into z from public.studio_sanctions where 'SAN-' || id = p_id; if not found or not public.kd_a_droit(u,z.type,coalesce(z.jeu,'*')) or (z.jeu is null and not public.kd_a_droit(u,'global','*')) then perform public.kd_refus('Ton rôle ne permet pas de lever cette mesure.'); end if;
    if z.levee_le is not null or z.fin <= now() then perform public.kd_refus('Cette mesure est déjà terminée.'); end if;
    update public.studio_sanctions set levee_le = now(), levee_par = u, levee_motif = public.kd_texte(d,'reason',140) where id = z.id;
    perform public.kd_note(u,'sanctions','Levée de mesure · ' || (select pseudo from public.profils where id = z.membre), z.jeu);
  else perform public.kd_refus('Action inconnue.'); end if;

  -- Un dossier ne reste jamais attribué à quelqu'un qui n'a plus les droits.
  if p_op in ('save-staff','pause-staff','remove-staff','save-role') then update public.studio_dossiers set attribue = null where attribue is not null and etat in ('open','doing') and not public.kd_a_droit(attribue,sorte,coalesce(jeu,'*')); end if;
  return public.studio_lire();
end $$;

-- ---------- côté joueur ----------
create or replace function public.kd_studio_joueur(u uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'tests', coalesce((select jsonb_agg(a.jeu) from public.studio_acces a join public.studio_jeux j on j.id = a.jeu where a.membre = u and a.type = 'active' and j.etat = 'active' and not public.kd_restreint(u,a.jeu)), '[]'),
    'invitations', coalesce((select jsonb_agg(jsonb_build_object('jeu',a.jeu,'nom',j.nom)) from public.studio_acces a join public.studio_jeux j on j.id = a.jeu where a.membre = u and a.type = 'invite' and j.etat = 'active'), '[]'),
    'interdits', coalesce((select jsonb_agg(distinct s.jeu) from public.studio_sanctions s where s.membre = u and s.type <> 'warn' and s.jeu is not null and s.levee_le is null and (s.fin is null or s.fin > now())), '[]'),
    'avis', coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'motif',s.motif,'jeu',j.nom) order by s.le) from public.studio_sanctions s left join public.studio_jeux j on j.id = s.jeu where s.membre = u and s.type = 'warn' and s.levee_le is null and s.vu_le is null), '[]'),
    'equipe', (select jsonb_build_object('etat',s.etat,'role',r.nom) from public.studio_staff s join public.studio_roles r on r.id = s.role where s.membre = u and s.etat <> 'pause'),
    'actus', coalesce((select jsonb_agg(jsonb_build_object('id',id,'jeu',jeu,'titre',titre,'texte',texte,'le',le) order by le desc) from (select * from public.studio_actus where etat = 'published' order by le desc limit 10) q), '[]')) $$;

create or replace function public.repondre_invitation(p_quoi text, p_oui boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); n int; begin
  if p_quoi = 'staff' then
    if p_oui then update public.studio_staff set etat = 'active', le = now() where membre = u and etat = 'pending'; else delete from public.studio_staff where membre = u and etat = 'pending'; end if;
    get diagnostics n = row_count; if n = 1 then perform public.kd_note(u,'staff', case when p_oui then 'Invitation au staff acceptée' else 'Invitation au staff refusée' end); end if;
  else
    if p_oui then update public.studio_acces set type = 'active', le = now() where membre = u and jeu = p_quoi and type = 'invite' and not public.kd_restreint(u,p_quoi); else delete from public.studio_acces where membre = u and jeu = p_quoi and type = 'invite'; end if;
    get diagnostics n = row_count; if n = 1 then perform public.kd_note(u,'beta', case when p_oui then 'Invitation acceptée' else 'Invitation refusée' end, p_quoi); end if;
  end if; if n = 0 then raise exception 'invitation_finie'; end if; end $$;
create or replace function public.avis_lu(p_id bigint) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); begin update public.studio_sanctions set vu_le = now() where id = p_id and membre = u and vu_le is null; end $$;
create or replace function public.envoyer_retour(p_jeu text, p_titre text, p_texte text) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); begin
  if not exists (select 1 from public.studio_jeux where id = p_jeu) then raise exception 'jeu_invalide'; end if;
  if btrim(coalesce(p_titre,'')) = '' or btrim(coalesce(p_texte,'')) = '' then raise exception 'retour_vide'; end if;
  perform public.kd_limite(u,'retour',20,interval '1 day');
  insert into public.studio_dossiers(sorte,par,jeu,motif,texte) values ('tickets',u,p_jeu,left(btrim(p_titre),70),left(btrim(p_texte),1600)); end $$;

-- Les signalements du launcher arrivent dans la console.
create or replace function public.signaler(p_id uuid, p_motif text, p_detail text) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); begin
  if btrim(coalesce(p_motif,'')) = '' or u = p_id or not exists (select 1 from public.profils where id = p_id) then raise exception 'membre_introuvable'; end if;
  perform public.kd_limite(u,'signalement',10,interval '1 day');
  insert into public.studio_dossiers(sorte,cible,par,motif,texte) values ('reports',p_id,u,left(btrim(p_motif),60),left(coalesce(p_detail,''),400)); end $$;
insert into public.studio_dossiers(sorte,cible,par,motif,texte,le) select 'reports',cible,auteur,motif,detail,cree_le from public.signalements where cible is not null and length(motif) > 0;
-- L'ancienne table signalements n'est plus utilisée.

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
    'badges', coalesce((select jsonb_agg(badge) from public.badges where membre = u), '[]'),
    'amis', coalesce((select jsonb_agg(public.kd_fiche(q) || jsonb_build_object('statut',public.kd_presence(q),
        'jeu', case when public.kd_presence(q) = 'jeu' then q.jeu end, 'epingle', exists (select 1 from public.epingles e where e.qui = u and e.cible = q.id), 'visibilite', q.vis_profil))
        from public.amities m join public.profils q on q.id = case when m.a = u then m.b else m.a end where u in (m.a,m.b) and m.acceptee), '[]'),
    'recu', coalesce((select jsonb_agg(public.kd_fiche(q)) from public.amities m join public.profils q on q.id = m.demandeur where u in (m.a,m.b) and not m.acceptee and m.demandeur <> u), '[]'),
    'envoye', coalesce((select jsonb_agg(public.kd_fiche(q)) from public.amities m join public.profils q on q.id = case when m.a = u then m.b else m.a end where m.demandeur = u and not m.acceptee), '[]'),
    'bloques', coalesce((select jsonb_agg(public.kd_fiche(q)) from public.blocages x join public.profils q on q.id = x.cible where x.qui = u), '[]')) || public.kd_studio_joueur(u);
end $$;
create or replace function public.mes_donnees() returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid_base(); begin
  return jsonb_build_object('compte', (select jsonb_build_object('email',email,'cree_le',created_at) from auth.users where id = u),
    'profil', (select to_jsonb(p) - 'cle' from public.profils p where id = u),
    'temps_de_jeu', (select jsonb_agg(to_jsonb(t) - 'membre') from public.temps_jeu t where membre = u),
    'badges', (select jsonb_agg(to_jsonb(t) - 'membre') from public.badges t where membre = u),
    'amis', (select jsonb_agg(q.pseudo) from public.amities m join public.profils q on q.id = case when m.a = u then m.b else m.a end where u in (m.a,m.b) and m.acceptee),
    'bloques', (select jsonb_agg(q.pseudo) from public.blocages x join public.profils q on q.id = x.cible where x.qui = u),
    'signalements_et_retours_envoyes', (select jsonb_agg(jsonb_build_object('type',case sorte when 'reports' then 'signalement' else 'retour de test' end,'jeu',jeu,'motif',motif,'texte',texte,'le',le)) from public.studio_dossiers where par = u),
    'tests', (select jsonb_agg(jsonb_build_object('jeu',jeu,'acces',type,'le',le)) from public.studio_acces where membre = u),
    'sanctions', (select jsonb_agg(jsonb_build_object('type',type,'jeu',jeu,'motif',motif,'le',le,'fin',fin,'levee_le',levee_le)) from public.studio_sanctions where membre = u),
    'staff', (select jsonb_build_object('role',role,'le',le) from public.studio_staff where membre = u)); end $$;

create or replace function public.supprimer_compte(p_pseudo text) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid_base(); begin
  if not exists (select 1 from public.profils where id = u and pseudo = p_pseudo) then raise exception 'pseudo_different'; end if;
  if exists (select 1 from public.studio_staff where membre = u and role = 'owner') then raise exception 'proprietaire'; end if;
  update public.studio_journal set detail = replace(detail, p_pseudo, 'Ancien membre') where position(p_pseudo in detail) > 0;
  delete from auth.users where id = u; end $$;

-- ---------- droits : seules les fonctions listées sont appelables ----------
do $$ declare f record; begin
  for f in select p.oid::regprocedure as s, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('kd_uid','kd_uid_base','kd_restreint','kd_a_droit','kd_staff','kd_num','kd_membre','kd_ms','kd_note','kd_refus','kd_texte','kd_studio_joueur','studio_lire','studio_agir','repondre_invitation','avis_lu','envoyer_retour','signaler','synchroniser','mes_donnees','supprimer_compte') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.s);
    if f.proname not like 'kd\_%' then execute format('grant execute on function %s to authenticated', f.s); end if;
  end loop;
end $$;

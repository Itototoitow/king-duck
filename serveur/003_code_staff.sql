-- KING DUCK · espace staff : vérification par e-mail, pour les comptes sans application d'authentification.
-- Supabase envoie le code (reauthenticate). Ici on le vérifie, et on ouvre l'espace staff 12 h pour cette session seulement.
create table if not exists public.studio_passages (
  session uuid primary key, membre uuid not null references public.profils(id) on delete cascade, jeton text not null unique, jusqu_a timestamptz not null);
create index if not exists studio_passages_membre on public.studio_passages(membre);
alter table public.studio_passages enable row level security; revoke all on public.studio_passages from anon, authenticated;

create or replace function public.kd_staff_ouvert(u uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt()->>'aal','aal1') = 'aal2'
    or exists (select 1 from public.studio_passages where membre = u and session::text = auth.jwt()->>'session_id' and jusqu_a > now()) $$;

create or replace function public.kd_staff() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); begin
  if not exists (select 1 from public.studio_staff where membre = u and etat = 'active') then raise exception 'pas_staff'; end if;
  -- Un compte du staff peut bannir des gens : le mot de passe seul ne suffit jamais.
  if not public.kd_staff_ouvert(u) then raise exception 'a2f_obligatoire'; end if;
  return u; end $$;

create or replace function public.verifier_code_staff(p_code text) returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid := public.kd_uid(); c auth.users; h text; begin
  if not exists (select 1 from public.studio_staff where membre = u and etat = 'active') then raise exception 'pas_staff'; end if;
  perform public.kd_limite(u,'code_staff',8,interval '1 hour');
  select * into c from auth.users where id = u;
  h := encode(sha224(convert_to(c.email || regexp_replace(coalesce(p_code,''),'[^0-9]','','g'),'UTF8')),'hex');
  if coalesce(c.reauthentication_token,'') = '' or c.reauthentication_sent_at is null or c.reauthentication_sent_at < now() - interval '15 minutes' or c.reauthentication_token <> h then return false; end if;
  -- Un code ne sert qu'une fois.
  if exists (select 1 from public.studio_passages where jeton = h) then return false; end if;
  insert into public.studio_passages(session,membre,jeton,jusqu_a) values ((auth.jwt()->>'session_id')::uuid, u, h, now() + interval '12 hours')
    on conflict (session) do update set jeton = excluded.jeton, jusqu_a = excluded.jusqu_a;
  perform public.kd_note(u,'staff','Espace staff ouvert avec un code par e-mail');
  return true; end $$;

create or replace function public.kd_studio_joueur(u uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'tests', coalesce((select jsonb_agg(a.jeu) from public.studio_acces a join public.studio_jeux j on j.id = a.jeu where a.membre = u and a.type = 'active' and j.etat = 'active' and not public.kd_restreint(u,a.jeu)), '[]'),
    'invitations', coalesce((select jsonb_agg(jsonb_build_object('jeu',a.jeu,'nom',j.nom)) from public.studio_acces a join public.studio_jeux j on j.id = a.jeu where a.membre = u and a.type = 'invite' and j.etat = 'active'), '[]'),
    'interdits', coalesce((select jsonb_agg(distinct s.jeu) from public.studio_sanctions s where s.membre = u and s.type <> 'warn' and s.jeu is not null and s.levee_le is null and (s.fin is null or s.fin > now())), '[]'),
    'avis', coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'motif',s.motif,'jeu',j.nom) order by s.le) from public.studio_sanctions s left join public.studio_jeux j on j.id = s.jeu where s.membre = u and s.type = 'warn' and s.levee_le is null and s.vu_le is null), '[]'),
    'equipe', (select jsonb_build_object('etat',s.etat,'role',r.nom,'ouvert',public.kd_staff_ouvert(u)) from public.studio_staff s join public.studio_roles r on r.id = s.role where s.membre = u and s.etat <> 'pause'),
    'actus', coalesce((select jsonb_agg(jsonb_build_object('id',id,'jeu',jeu,'titre',titre,'texte',texte,'le',le) order by le desc) from (select * from public.studio_actus where etat = 'published' order by le desc limit 10) q), '[]')) $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure as s, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('kd_staff_ouvert','kd_staff','kd_studio_joueur','verifier_code_staff') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.s);
    if f.proname not like 'kd\_%' then execute format('grant execute on function %s to authenticated', f.s); end if;
  end loop; end $$;

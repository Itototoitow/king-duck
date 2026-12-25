'use strict';
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const root = $('#centre'),
  box = $('#dialog');
let db = null,
  preview = '',
  gameId = '',
  page = '',
  filter = '',
  search = '',
  tab = '',
  sortBy = 'recent',
  slice = 1,
  busy = false;
const txt = (v) =>
  String(v ?? '').replace(
    /[<>&"']/g,
    (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[k]
  );
const plain = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
const matches = (...args) => plain(args.join(' ')).includes(plain(search));
const get = (type, id) => db[type].find((v) => v.id === id);
const player = (id) => get('players', id),
  game = (id) => get('games', id),
  role = (id) => get('roles', id),
  staff = (id) => get('staff', id);
const nameOf = (id) => player(id)?.name || 'Ancien membre',
  gameOf = (id) => (id === '*' ? 'Tout King Duck' : game(id)?.name || 'Jeu retiré');
const format = (ms, detail = false) =>
  new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(detail ? { hour: '2-digit', minute: '2-digit' } : {}),
    timeZone: 'Europe/Paris',
  }).format(ms);
function ago(ms) {
  const n = Math.floor((Date.now() - ms) / 60000);
  return n < 1
    ? 'À l’instant'
    : n < 60
      ? 'Il y a ' + n + ' min'
      : n < 1440
        ? 'Il y a ' + Math.floor(n / 60) + ' h'
        : n < 2880
          ? 'Hier'
          : format(ms);
}
const stamp = (ms, relative = true) =>
  `<time datetime="${new Date(ms).toISOString()}" title="${format(ms, true)}">${relative ? ago(ms) : format(ms)}</time>`;
const rights = {
  games: 'Gérer les jeux et les versions',
  beta: 'Gérer les tests bêta',
  ticketsRead: 'Consulter les retours',
  tickets: 'Traiter les retours',
  posts: 'Gérer les actualités',
  players: 'Consulter les joueurs',
  reportsRead: 'Lire les signalements',
  reports: 'Traiter les signalements',
  warn: 'Avertir',
  suspend: 'Suspendre',
  ban: 'Bannir',
  global: 'Sanctionner sur tout King Duck',
  audit: 'Consulter le journal',
};
const groups = [
  [
    'Studio',
    [
      ['accueil', 'Vue d’ensemble', 'layout-dashboard'],
      ['jeux', 'Jeux', 'gamepad-2'],
      ['beta', 'Tests bêta', 'flask-conical'],
      ['tickets', 'Retours de test', 'messages-square'],
      ['posts', 'Actualités', 'newspaper'],
    ],
  ],
  [
    'Communauté',
    [
      ['players', 'Joueurs', 'users-round'],
      ['reports', 'Signalements', 'flag'],
      ['sanctions', 'Sanctions', 'gavel'],
    ],
  ],
  [
    'Administration',
    [
      ['staff', 'Staff', 'contact-round'],
      ['roles', 'Rôles et accès', 'shield-check'],
      ['audit', 'Journal d’activité', 'history'],
    ],
  ],
];
const routes = Object.fromEntries(groups.flatMap(([, a]) => a).map(([k, t, i]) => [k, [t, i]]));
const owner = () => db.staff.find((s) => s.role === 'owner');
const actor = () => staff(preview) || staff(db.moi);
const isOwner = () => !preview && staff(db.moi)?.role === 'owner';
function has(person, right, g) {
  if (!person || person.status !== 'active') return false;
  if (person.role === 'owner') return true;
  const allowed = role(person.role)?.rights || [];
  if ((g === '*' && person.scope !== '*') || (g && person.scope !== '*' && !person.scope.includes(g)))
    return false;
  return (
    allowed.includes(right) ||
    (right === 'reportsRead' && allowed.includes('reports')) ||
    (right === 'ticketsRead' && allowed.includes('tickets'))
  );
}
const can = (right, g) => has(actor(), right, g);
// Droit d'agir (le serveur revérifie tout de son côté).
const peut = (right, g) => !preview && can(right, g);
const mesures = (g) => ['warn', 'suspend', 'ban'].filter((r) => peut(r, g));
const scopedGames = () => db.games.filter((g) => actor().scope === '*' || actor().scope.includes(g.id));
const selected = () => scopedGames().find((g) => g.id === gameId) || scopedGames()[0];
const visible = (g) => (g === '*' ? actor().scope === '*' : scopedGames().some((x) => x.id === g));
const pageOK = (k) =>
  ({
    accueil: true,
    jeux: can('games') || can('beta'),
    beta: can('beta'),
    tickets: can('ticketsRead'),
    posts: can('posts'),
    players: can('players'),
    reports: can('reportsRead'),
    sanctions: ['reports', 'warn', 'ban', 'suspend'].some((r) => can(r)),
    staff: isOwner(),
    roles: isOwner(),
    audit: can('audit'),
    settings: isOwner(),
  })[k];
const live = (s) => !s.lifted && (!s.end || s.end > Date.now());
const blocked = (id, g) =>
  db.sanctions.find(
    (s) => s.p === id && s.type !== 'warn' && live(s) && (s.scope === '*' || s.scope === g)
  );
const eligibleStaff = (id) => !db.sanctions.some((s) => s.p === id && s.type !== 'warn' && live(s));
const countAccess = (id, type) => db.access.filter((a) => a.g === id && a.type === type).length;
const occupied = (id) => countAccess(id, 'active') + countAccess(id, 'invite');
const free = (id) => game(id).capacity - occupied(id);
const validAccess = (a) => a.type === 'active' && game(a.g).mode === 'active' && !blocked(a.p, a.g);
const scoped = (type) => db[type].filter((x) => visible(x.g || x.scope));
const queue = () => (can('reportsRead') ? scoped('reports').filter((x) => x.status === 'open') : []);
const scopeText = (s) => (s.scope === '*' ? 'Tous les jeux' : s.scope.map(gameOf).join(', '));
const categories = {
  staff: 'Staff',
  roles: 'Rôles et accès',
  games: 'Jeux',
  beta: 'Tests bêta',
  sanctions: 'Sanctions',
  reports: 'Signalements',
  tickets: 'Retours de test',
  posts: 'Actualités',
  settings: 'Paramètres',
};
function notify(text, bad = false) {
  const el = $('#toast');
  el.innerHTML = ic(bad ? 'circle-alert' : 'circle-check', 19) + txt(text);
  el.className = bad ? 'show bad' : 'show';
  clearTimeout(notify.timeout);
  notify.timeout = setTimeout(() => (el.className = ''), 3600);
}
const ic = (k, size = 19) =>
  `<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[k] || icons.circle}</svg>`;
const attr = (a, id = '') => `data-act="${a}" data-id="${txt(id)}"`;
const btn = (a, t, i = '', cls = 'secondary', id = '', more = '') =>
  `<button type="button" class="${cls}" ${attr(a, id)} ${more}>${i ? ic(i, 18) : ''}${txt(t)}</button>`;
const ib = (a, i, title, id = '', cls = 'icon-btn') =>
  `<button type="button" class="${cls}" ${attr(a, id)} title="${txt(title)}" aria-label="${txt(title)}">${ic(i, 20)}</button>`;
const link = (k, s = 'Tout voir') => `<a href="#${k}" class="link">${s}${ic('arrow-up-right', 16)}</a>`;
const av = (id, n = 38) => {
  const a = player(id)?.av ?? 4;
  return `<span class="avatar" aria-hidden="true" style="--s:${n}px;background-position:${(a % 3) * 49.8 + 0.2}% ${Math.floor(a / 3) * 49.8 + 0.2}%"></span>`;
};
const person = (id, small = '', n = 38) =>
  `<span class="person">${av(id, n)}<span><b>${txt(nameOf(id))}</b>${small ? `<small>${txt(small)}</small>` : ''}</span></span>`;
const userLink = (id, sub = id) =>
  can('players')
    ? `<button class="text-btn" type="button" ${attr('player', id)}>${person(id, sub)}</button>`
    : person(id, sub);
const tag = (v, type = '', dot = true) =>
  `<span class="tag ${type}">${dot ? '<i></i>' : ''}${txt(v)}</span>`;
const badge = (v) => `<span class="number">${v}</span>`;
const opts = (entries, val) =>
  entries
    .map(
      ([v, t]) =>
        `<option value="${txt(v)}" ${String(v) === String(val) ? 'selected' : ''}>${txt(t)}</option>`
    )
    .join('');
const select = (key, label, list, val, more = '') =>
  `<label class="field"><span>${label}</span><select name="${key}" ${more}>${opts(list, val)}</select></label>`;
const field = (key, label, val = '', placeholder = '', more = 'required maxlength="70"') =>
  `<label class="field"><span>${label}</span><input name="${key}" value="${txt(val)}" placeholder="${txt(placeholder)}" ${more}></label>`;
const area = (key, label, val = '', req = false) =>
  `<label class="field"><span>${label}</span><textarea rows="3" name="${key}" maxlength="1600" ${req ? 'required' : ''}>${txt(val)}</textarea></label>`;
const hint = (t, icon = 'info') => `<p class="hint">${ic(icon, 17)}<span>${txt(t)}</span></p>`;
const rowAct = (a, t, icon, id = '', more = '', red = false) =>
  `<button type="button" class="item ${red ? 'danger-text' : ''}" ${attr(a, id)} ${more}>${ic(icon)}<span>${txt(t)}</span>${ic('chevron-right', 17)}</button>`;
const empty = (
  title = 'Aucun résultat',
  sub = 'Essaie un autre filtre ou une autre recherche.',
  extra = ''
) =>
  `<div class="empty">${ic('inbox', 30)}<strong>${txt(title)}</strong><span>${txt(sub)}</span>${extra}</div>`;
const previewNote = () =>
  preview ? hint('Aperçu en lecture seule. Quitte l’aperçu pour modifier les données.', 'eye') : '';
const gameOptions = () => scopedGames().map((g) => [g.id, g.name]);
const inGame = (k, id) => `data-game="${txt(k)}" data-value="${txt(id)}"`;
function modal(title, content, cls = '') {
  box.className = cls;
  box.innerHTML = `<div class="modal-head"><h2 id="modal-title">${txt(title)}</h2>${ib('close', 'x', 'Fermer')}</div><div class="modal-body">${content}</div>`;
  if (!box.open) box.showModal();
  box.scrollTop = 0;
  (
    box.querySelector('[autofocus],form input:not([type=hidden]):not([type=checkbox]),form select,.item') ||
    box.querySelector('button')
  )?.focus({ preventScroll: true });
}
function form(title, op, id, contents, label, red = false, cls = '') {
  modal(
    title,
    `<form data-op="${op}" data-id="${txt(id)}" autocomplete="off">${contents}<p class="error" role="alert"></p><footer>${btn('close', 'Annuler')}<button class="${red ? 'destructive' : 'primary'}" type="submit">${txt(label)}</button></footer></form>`,
    cls
  );
}
function confirmOp(title, action, id, desc, label, extra = '', red = false) {
  form(title, action, id, `<p class="desc">${txt(desc)}</p>${extra}`, label, red);
}
const fail = (m) => {
  throw new Error(m);
};
const required = (v, m = 'Complète les champs obligatoires.') => {
  if (!v?.trim()) fail(m);
  return v.trim();
};
const picker = (list, first = 'Choisir un joueur') =>
  `<option value="">${first}</option>` +
  opts(
    list.map((p) => [p.id, p.name + ' · ' + p.id]),
    ''
  );
const pickUser = (list, label = 'Joueur', preset = '') =>
  `<div class="choose-user">${field('cherche', 'Rechercher un joueur', '', 'Pseudo ou identifiant', 'type="search" autocapitalize="off"')}<label class="field"><span>${label}</span><select name="player" required>${picker(list)}</select></label></div>`;
function adminOnly() {
  if (preview) {
    notify('Quitte l’aperçu pour effectuer cette action.', true);
    return false;
  }
  return true;
}

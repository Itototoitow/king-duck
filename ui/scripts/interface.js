'use strict';
const E = window.EXEMPLES,
  page = document.body.dataset.page,
  root = ['accueil', 'connexion'].includes(page) ? '' : '../';
const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s));
const main = $('main'),
  dialog = $('dialog'),
  rail = $('#rail');
const routes = {
  connexion: 'index.html',
  parametres: 'pages/parametres.html',
  accueil: 'accueil.html',
  amis: 'pages/amis.html',
  profil: 'pages/profil.html',
  bibliotheque: 'pages/bibliotheque.html',
  boutique: 'pages/boutique.html',
  jeu: 'pages/jeu.html',
};
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]
  );
// Seuls des pseudos de joueur entrent dans la présentation du profil.
const aliasKD = (v) =>
  /^[\p{L}\d_.-]{3,20}$/u.test(v) &&
  /\p{L}/u.test(v) &&
  v.replace(/\D/g, '').length < 8 &&
  !/\.(?:com|org|fr|net|be|ch|io|gg|me|eu|co|ca|info|dev)$/i.test(v);
const label = (s) => `aria-label="${esc(s)}" title="${esc(s)}"`;
const href = (p = 'accueil', g) =>
  root + routes[p] + (g ? '?id=' + g.id + '&de=' + (isGame ? 'bibliotheque' : page) : '');
const btn = (action, body, cls = '', attrs = '') =>
  `<button type="button" class="${cls}" data-action="${action}" ${attrs}>${body}</button>`;
const ib = (act, name, title, attrs = '', cls = '') =>
  btn(act, icon(name), 'square ' + cls, label(title) + ' ' + attrs);
const gid = (g) => 'data-id="' + g.id + '"';
const isStore = page === 'boutique',
  isLibrary = page === 'bibliotheque',
  isGame = page === 'jeu';
const params = new URLSearchParams(location.search);
const key = 'kd:vue';
const GARDER = ['favoris', 'masques', 'collections', 'ordre', 'tri', 'vue', 'alertes', 'recents', 'dernier'];
function load() {
  let s = {};
  try { s = JSON.parse(sessionStorage.getItem(key) || '{}'); } catch {}
  const b = E.K.bibliotheque || {}, r = { ...structuredClone(E.defaut), invite: !!s.invite, onglet: s.onglet || 'tous' };
  for (const k of GARDER) if (typeof b[k] === typeof r[k] && Array.isArray(b[k]) === Array.isArray(r[k])) r[k] = b[k];
  r.etats = { ...E.K.etats }; r.horsligne = E.K.horsligne;
  return composerReseau(r, E.K.reseau);
}
let state = load();
if (page !== 'connexion' && !state.membre) location.replace(href('connexion'));
function save() {
  try { sessionStorage.setItem(key, JSON.stringify({ invite: !!state.invite, onglet: state.onglet })); } catch {}
  const b = Object.fromEntries(GARDER.map((k) => [k, state[k]])); E.K.bibliotheque = b; appelKD('bibliotheque', JSON.parse(JSON.stringify(b)));
}
function games() { return E.jeux; }
const byId = (id) => games().find((g) => g.id === id) || games()[0];
const current = () => byId(isGame ? params.get('id') : page === 'accueil' ? state.dernier : E.jeux[0].id);
const offline = () => !!state.horsligne;
const status = (g) => state.etats[g.id] || 'indisponible';
const installed = (g) => ['jouer', 'lancement', 'cours', 'maj', 'erreur'].includes(status(g));
const hasPlayed = (g) => Boolean(g.suivi);
const favorite = (g) => state.favoris.includes(g.id);
const toggle = (arr, id) => (arr.includes(id) ? arr.filter((n) => n !== id) : [...arr, id]);
let query = '',
  genre = '',
  sort = isLibrary ? state.tri || 'recent' : 'recent',
  onlyInstalled = false,
  tab = 'apercu',
  storeTab = 'tous',
  slide = 0,
  slideGame = null;
function options(obj, val) {
  return Object.entries(obj)
    .map(([v, t]) => `<option value="${esc(v)}" ${String(val) === v ? 'selected' : ''}>${esc(t)}</option>`)
    .join('');
}
function art(image, cls = '', desc = '') {
  let idx = Object.keys(E.photos).indexOf(image) - 1;
  let file =
    image === 'hotel'
      ? E.maquettes.hotel
      : typeof image === 'number'
        ? E.maquettes.autres
        : E.maquettes.scenes;
  let n = typeof image === 'number' ? 3 : 2;
  if (typeof image === 'number') idx = image;
  let prop =
    idx < 0
      ? ''
      : `background-size:${n * 100.8}% ${n * 100.8}%;background-position:${(((idx % n) * 100) / (n - 1)) * 0.994 + 0.3}% ${((Math.floor(idx / n) * 100) / (n - 1)) * 0.994 + 0.3}%`;
  return `<span class="art ${cls}" ${desc ? 'role="img" aria-label="' + esc(desc) + '"' : 'aria-hidden="true"'} style="background-image:url('${root}images/${file}');${prop}"></span>`;
}
const duck = (cls = '', head = false) =>
  `<img class="duck ${cls}" src="${root}identite/svg/${head ? 'tete-256' : 'canard'}.svg" alt="">`;
const isHotel = (g) => g.id === E.jeux[0].id;
const statusLine = (g) =>
  `<span class="state ${['jouer', 'cours'].includes(status(g)) ? 'positive' : ''}">${icon({ jouer: 'ok', cours: 'play', maj: 'refresh', erreur: 'warning', indisponible: 'lock', bientot: 'clock' }[status(g)] || 'download', 17)}${status(g) === 'jouer' ? 'Installé' : status(g) === 'installer' ? 'Non installé' : status(g) === 'erreur' ? 'À réparer' : status(g) === 'maj' ? 'Mise à jour disponible' : status(g) === 'bientot' ? 'Sortie le ' + g.sortie : status(g) === 'installation' ? '<span data-prog-texte="' + g.id + '">' + travailTexte(g.travail) + '</span>' : E.etats[status(g)]}</span>`;
function play(g, cls = '') {
  let st = offline() && status(g) === 'maj' ? 'jouer' : status(g),
    blocked = offline() && ['installer', 'maj'].includes(st);
  const icons = {
    installer: 'download',
    maj: 'refresh',
    jouer: 'play',
    cours: 'stop',
    erreur: 'warning',
    indisponible: 'lock',
    bientot: 'clock',
  };
  const wait = ['installation', 'lancement'].includes(st);
  const text = blocked ? 'Hors ligne' : st === 'bientot' ? 'Le ' + g.sortie.replace(/ \d{4}$/, '') : st === 'installation' ? travailTexte(g.travail) : E.etats[st];
  return btn(
    'etat-jeu',
    (wait ? '<span class="spinner"></span>' : icon(icons[st] || 'download', 22)) + (st === 'installation' ? '<span data-prog-texte="' + g.id + '">' + text + '</span>' : text),
    'primary ' + cls + (text.length > 13 ? ' wide' : ''),
    gid(g) +
      ' ' +
      (blocked || st === 'lancement' || st === 'bientot' || st === 'indisponible' ? 'disabled ' : '') +
      label(text + ' · ' + g.titre) +
      (wait ? ' aria-busy="true"' : '')
  );
}
const seeGame = (g, txt = 'Voir la fiche', cls = 'secondary') =>
  `<a class="${cls}" href="${href('jeu', g)}">${txt} ${icon('next', 17)}</a>`;
const heart = (g) =>
  btn(
    'favori',
    icon('heart', 21, favorite(g)),
    'square',
    label(favorite(g) ? 'Retirer des favoris' : 'Ajouter aux favoris') +
      ' aria-pressed="' +
      favorite(g) +
      '" ' +
      gid(g)
  );
const more = (g) => ib('options-jeu', 'more', 'Options de ' + g.titre, gid(g) + ' aria-haspopup="dialog"');
const price = (g) =>
  g.prix === 0 ? E.prixGratuit : `${g.ancienPrix ? '<s>' + g.ancienPrix + ' €</s> ' : ''}${g.prix} €`;
/* Barre commune */
function gameTitle(g) {
  if (!isHotel(g)) return `<span class="other-title">${g.titre}</span>`;
  return `<span class="hotel-type"><span>${esc(g.titre.split(' ')[0])}</span><strong>${esc(g.titre.split(' ').slice(1).join(' '))}</strong></span>`;
}
function openDialog(title, inner, cls = '') {
  dialog.removeAttribute('style');
  dialog.className = cls;
  dialog.innerHTML = `<div class="dialog-top"><h2 id="titre-dialogue">${esc(title)}</h2>${ib('fermer', 'close', 'Fermer')}</div>${inner}`;
  if (!dialog.open) dialog.showModal();
  const first = dialog.querySelector('[autofocus], form input:not([type=hidden]), form select, .menu-item');
  (first || dialog.querySelector('button')).focus({ preventScroll: true });
}
let toastTimer;
function notify(s) {
  const node = $('#annonce');
  node.textContent = s;
  node.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('visible'), 3600);
}
function showInfo(title, details) {
  openDialog(title, `<p>${esc(details)}</p>` + btn('fermer', 'Fermer', 'secondary'));
}
function rememberFocus() {
  const el = document.activeElement;
  return el?.dataset?.action
    ? `[data-action="${el.dataset.action}"]${el.dataset.id ? '[data-id="' + el.dataset.id + '"]' : ''}${el.dataset.val ? '[data-val="' + el.dataset.val + '"]' : ''}`
    : el?.id
      ? '#' + el.id
      : null;
}
function restore(selector) {
  if (selector) ($(selector) || main).focus({ preventScroll: true });
}

function shell() {
  const links = [
    ['accueil', 'Accueil', 'home'],
    ['bibliotheque', 'Bibliothèque', 'books'],
    ['boutique', 'Boutique', 'bag'],
  ].filter(([r]) => r !== 'boutique' || !E.K.magasin);
  const selected = isGame
    ? ['amis', 'boutique'].includes(params.get('de'))
      ? params.get('de')
      : 'bibliotheque'
    : page;
  rail.innerHTML = `<a class="brand" href="${href()}" aria-label="KING DUCK · Accueil"><img src="${root}identite/svg/logo-empile.svg" alt="KING DUCK"></a>
    <nav aria-label="Navigation principale">
     ${links.map(([route, name, i]) => `<a href="${href(route)}" ${selected === route ? 'aria-current="page"' : ''} aria-label="${name}">${icon(i, 22)}<span>${name}</span></a>`).join('')}
     ${btn('articles', 'Actualités', 'nav-extra')}
     <a class="friends-nav" href="${href('amis')}" ${page === 'amis' ? 'aria-current="page"' : ''} aria-label="Amis">${icon('people', 22)}<span>Amis</span>${prefs.demandes && state.social.recu.length && !offline() && !state.membre.invite ? '<span class="invite-dot" title="Demandes en attente"></span>' : ''}</a>
    </nav>
    <div class="tools">
     ${btn('chercher', icon('search') + '<span>Rechercher</span><kbd>Ctrl K</kbd>', 'global-search', label('Rechercher partout · Ctrl + K') + ' aria-haspopup="dialog"')}
     ${E.K.web ? btn('app-pc', icon('download', 19) + '<span>Installer sur PC</span>', 'app-pc', label('Installer le launcher KING DUCK')) : E.K.magasin ? '' : ib('telechargements', 'download', 'Téléchargements')}${ib('notifications', 'bell', 'Notifications')}
     <div class="user-area">
       ${btn('mon-compte', portrait(state.membre.avatar, offline() ? 'absent' : state.membre.statut), 'account-pic', label('Mon compte · ' + state.membre.pseudo) + ' aria-haspopup="dialog"')}
       <div>${btn('mon-compte', '<strong>' + esc(state.membre.pseudo) + '</strong>', 'profile-name', 'aria-haspopup="dialog"')}${btn('presence', state.membre.invite ? 'Sans compte' : offline() ? 'Hors ligne' : E.statuts[state.membre.statut], 'demo', 'aria-haspopup="dialog"')}</div>
     </div>
     <a class="square settings" href="${settingsURL()}" aria-label="Paramètres" title="Paramètres · Ctrl + ," ${page === 'parametres' ? 'aria-current="page"' : ''}>${icon('gear', 22)}</a>
    </div>`;
  document.body.classList.toggle('offline', offline());
  applyPreferences();
  document.body.classList.toggle('immersif', focusMode);
}
function headerLine() {
  return offline()
    ? `<div class="offline-banner">${icon('wifi')} Le roi n’a plus de réseau. Tes jeux installés marchent quand même. ${btn('en-ligne', 'Réessayer', 'link')}</div>`
    : '';
}
function expandControl() {
  const text = focusMode ? 'Quitter le mode immersif' : 'Mode immersif';
  return btn(
    'immersion',
    icon(focusMode ? 'collapse' : 'expand', 20),
    'immersive-toggle',
    label(text + ' · F') + ' aria-pressed="' + focusMode + '"'
  );
}
function artFrame(v) {
  return `<div class="panorama ${typeof v === 'number' ? 'other-art' : v === 'hotel' ? 'facade' : 'interior'}">${art(v, 'hero-art')}</div>`;
}

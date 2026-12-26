'use strict';
/* Vues partagées, puis composition des quatre écrans. */
function actualites(g, large = false) {
  return g.actus
    .map((a, i) =>
      btn(
        'article',
        (large ? `<span class="news-thumb">${art(a.image)}</span>` : art(a.image)) +
          `<span class="item-info"><span class="muted">${a.type} <b>·</b> ${a.date}</span><strong>${a.titre}</strong></span>` +
          icon('next', 19),
        'news-item',
        gid(g) + ' data-val="' + i + '"'
      )
    )
    .join('');
}
/* Tests bêta : invitation, retour de testeur ou code. */
function testActions(g) {
  const r = E.K.reseau;
  if (hasMember() && r?.invitations?.some((x) => x.jeu === g.id)) return btn('test-invitation', 'Tu es invité à le tester', 'text-action', gid(g));
  if (hasMember() && r?.tests?.includes(g.id)) return btn('test-retour', 'Envoyer un retour', 'text-action', gid(g));
  return status(g) === 'bientot' ? btn('code-beta', 'J’ai un code bêta', 'text-action', gid(g)) : '';
}
const badgeVu = (b) => (b.acquis || !b.secret ? b : { ...b, nom: 'Badge secret', detail: 'À découvrir en jouant.' });
const medaille = (b) => `<div class="medal ${b.acquis ? 'earned' : ''}"><span>${icon(b.acquis ? b.icone : 'lock', 22)}</span><div><strong>${esc(badgeVu(b).nom)}</strong><small>${esc(badgeVu(b).detail)}</small></div></div>`;
function badges(g) {
  const l = [...g.badges].sort((a, b) => b.acquis - a.acquis || (a.acquis ? b.rang - a.rang : 0));
  const caches = l.filter((b) => b.secret && !b.acquis).length, vus = l.filter((b) => !b.secret || b.acquis);
  return `<div class="achievements ${l.length > 4 ? 'nombreux' : ''}">${vus.map(medaille).join('')}${caches ? `<div class="medal"><span>${icon('lock', 22)}</span><div><strong>${caches > 1 ? caches + ' badges secrets' : 'Un badge secret'}</strong><small>À découvrir en jouant.</small></div></div>` : ''}</div>`;
}
function filterTools() {
  return `<div class="filter-tools">
 <label class="search">${icon('search')}<input id="recherche" type="search" aria-label="Rechercher un jeu" placeholder="Rechercher un jeu" value="${esc(query)}" autocomplete="off"></label>
 ${btn('filtres', icon('tune', 18) + 'Filtres' + (genre || onlyInstalled ? ' •' : ''), 'secondary compact', 'aria-haspopup="dialog"')}
 <label class="sort">${icon('sort', 18)}<select id="tri" aria-label="Trier les jeux">${options({ recent: isLibrary ? 'Récents' : 'Sélection', az: 'Nom A–Z', za: 'Nom Z–A', ...(isLibrary ? { manuel: 'Mon ordre' } : {}) }, sort)}</select>${icon('down', 15)}</label>
 ${isLibrary ? `<div class="view">${['grille', 'liste'].map((m, i) => ib('vue', i ? 'list' : 'grid', 'Vue ' + m, `data-val="${m}" aria-pressed="${state.vue === m}"`)).join('')}</div>` : ''}</div>`;
}
function gallery(g) {
  return `<div class="gallery">${g.photos.map((v, i) => btn('zoom', art(v), 'shot', gid(g) + ' data-val="' + i + '" ' + label('Agrandir · ' + (E.photos[v] || g.titre)))).join('')}</div>`;
}
function tabs(items, val, act) {
  return `<div class="tabs">${items.map(([id, text]) => btn(act, text, 'tab', `data-val="${esc(id)}" aria-pressed="${id === val}"`)).join('')}</div>`;
}
function filtered() {
  const norm = (s) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  const list = games().filter((g) => {
    if (
      !norm(g.titre).includes(norm(query.trim())) ||
      (genre && g.genre !== genre) ||
      (onlyInstalled && !installed(g))
    )
      return false;
    if (isStore) return true;
    if (state.onglet === 'masques') return state.masques.includes(g.id);
    if (state.masques.includes(g.id)) return false;
    if (state.onglet === 'favoris') return favorite(g);
    if (state.onglet === 'tous') return true;
    return state.collections.find((c) => c.id === state.onglet)?.jeux.includes(g.id);
  });
  if (sort === 'manuel' && isLibrary) {
    const manual = sortedGames().map((g) => g.id);
    list.sort((a, b) => manual.indexOf(a.id) - manual.indexOf(b.id));
  } else if (sort !== 'recent')
    list.sort((a, b) => a.titre.localeCompare(b.titre, 'fr', { numeric: true }) * (sort === 'az' ? 1 : -1));
  else if (isLibrary) {
    const history = [state.dernier, ...state.recents];
    const rank = (g) => (history.includes(g.id) ? history.indexOf(g.id) : history.length);
    list.sort((a, b) => rank(a) - rank(b));
  }
  return list;
}
function empty(text, sub = '', reset = true) {
  return `<div class="empty">${duck('', true)}<h2>${text}</h2><p>${sub}</p>${reset ? btn('effacer', 'Tout afficher', 'secondary') : `<a class="primary" href="${href(E.K.magasin ? 'accueil' : 'boutique')}">Voir les jeux</a>`}</div>`;
}
function results() {
  const filtering =
    isStore &&
    games().length > 1 &&
    storeTab === 'tous' &&
    !!(query.trim() || genre || onlyInstalled || sort !== 'recent');
  document.body.classList.toggle('shop-filtered', filtering);
  if (isStore && storeTab === 'attente')
    return `<article class="soon">${icon('bell', 28)}<div><h3>${E.bientot.titre}</h3><p>${E.bientot.description}</p></div>${btn('alerte', state.alertes.includes(E.bientot.id) ? 'Annuler le rappel' : 'Me prévenir de la sortie', 'secondary')}</article>`;
  if (isStore && games().length === 1) return storeDetails();
  const list = filtered();
  if (isStore && !filtering) list.shift();
  if (!list.length) {
    if (query || genre || onlyInstalled)
      return empty('Aucun jeu trouvé', 'Essaie un autre nom ou retire les filtres.');
    if (state.onglet === 'favoris') return empty('Aucun favori', 'Utilise le cœur pour garder un jeu ici.');
    if (state.onglet === 'masques') return empty('Aucun jeu masqué');
    if (state.onglet !== 'tous')
      return empty('Collection vide', 'Ajoute un jeu depuis son menu d’options.');
    return empty(
      'Un royaume sans jeux. C’est triste.',
      'Tes jeux masqués restent accessibles dans l’onglet Masqués.',
      false
    );
  }
  const chips =
    genre || onlyInstalled
      ? `<div class="chips">${[genre, onlyInstalled ? 'Installés' : ''].filter(Boolean).join(' · ')}${btn('effacer-filtres', 'Retirer les filtres ' + icon('close', 15), 'link')}</div>`
      : '';
  return (
    chips +
    `<span class="sr" role="status">${list.length} résultat(s)</span>` +
    (list.length === 1 && isLibrary && state.vue === 'grille'
      ? solo(list[0])
      : `<div class="cards ${isLibrary && list.length === 5 && state.vue === 'grille' ? 'five' : ''} ${(isStore && list.length === 1) || (isLibrary && state.vue === 'liste') ? 'rows' : ''}">${list.map(card).join('')}</div>`)
  );
}
function about(g) {
  const info = [
    ['Création', g.auteur],
    ['Genre', g.genre],
    ['Mode', g.mode],
    ['Prix', price(g)],
    ['Sortie', g.sortie],
    ['Taille', g.taille],
    ['Version', g.version],
    ['Langues', g.langues],
    ['Commandes', g.commandes],
    ['Configuration conseillée', g.materiel],
  ];
  return `<section class="about"><h2>À propos du jeu</h2><p>${g.description}</p>
 ${g.avertissement ? `<p class="warning">${icon('warning')} ${g.avertissement}</p>` : ''}
 <dl>${info
   .filter((a) => a[1])
   .map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`)
   .join('')}</dl></section>`;
}

function home() {
  const g = current(),
    h = E.jeux[0],
    gagnes = h.badges.filter((b) => b.acquis).sort((a, b) => b.rang - a.rang),
    badge = gagnes[0] || badgeVu(h.badges.find((b) => !b.secret) || h.badges[0]);
  return `<section class="feature home-hero" data-game="${g.id}">
    ${artFrame(g.visuel)}
    <div class="feature-inner">
      <div class="kicker">${icon(hasPlayed(g) ? 'clock' : 'crown', 17)} ${hasPlayed(g) ? 'Reprendre ma partie' : 'À découvrir'}</div>
      <h1>${gameTitle(g)}</h1>
      <div class="meta">${g.genre}<b>·</b>${g.mode}<i></i>${statusLine(g)}</div>
      <div class="actions">${play(g)}${seeGame(g, 'Fiche du jeu', 'text-action')}${testActions(g)}</div>
    </div>${expandControl()}
  </section>
  <div class="home-bottom">
    <section class="feed"><div class="section-title"><h2>Actualités</h2>${btn('articles', 'Tout voir ' + icon('next', 16), 'link')}</div><div class="stories">${actualites(h, true)}</div></section>
    <section class="activity-wrap"><div class="section-title"><h2>Mon activité</h2></div>
      <div class="activity">
       <div class="activity-lines">
        <div class="activity-item"><span class="medallion">${icon(gagnes.length ? badge.icone : 'award', 24)}</span>
        <div><small>${gagnes.length ? 'Dernier badge' : 'Badge à découvrir'}</small><strong>${esc(badge.nom)}</strong></div></div>
        <a class="activity-item social-link" href="${href('amis')}"><span class="muted-icon">${icon('people', 23)}</span><div><small>Amis</small><strong>${onlineLabel()}</strong></div>${icon('next', 16)}</a>
       </div>
       <div class="royal" aria-hidden="true">${mascotte()}</div>
      </div>
    </section>
  </div>`;
}
function library() {
  const groups = [
    ['tous', 'Tous les jeux'],
    ['favoris', 'Favoris'],
    ['masques', 'Masqués'],
  ];
  const coll = state.collections.find((v) => v.id === state.onglet);
  return `<div class="library-page page-inner">
   <div class="library-head"><h1>Bibliothèque</h1>
    ${games().length > 1 ? filterTools() : `<div class="single-tools">${btn('filtres', icon('tune', 18) + 'Filtres' + (genre || onlyInstalled ? ' •' : ''), 'secondary compact')}${ib('vue', state.vue === 'grille' ? 'list' : 'grid', state.vue === 'grille' ? 'Vue liste' : 'Vue grille', 'data-val="' + (state.vue === 'grille' ? 'liste' : 'grille') + '"')}</div>`}
   </div>
   <div class="lib-tabs">${tabs(groups, state.onglet, 'section')}
   ${btn('collections', (coll ? esc(coll.nom) : 'Collections') + icon('down', 16), 'tab', `aria-pressed="${!!coll}" aria-haspopup="dialog"`)}
   ${games().length > 1 ? btn('ordonner', icon('move', 16) + '<span>Organiser</span>', 'link organize', label('Personnaliser l’ordre des jeux')) : ''}</div>
   <section id="resultats" aria-label="Jeux">${results()}</section></div>`;
}
function solo(g) {
  const has = hasPlayed(g) && g.suivi;
  return `<article class="solo" data-game="${g.id}" tabindex="0" aria-label="${g.titre}, menu par Maj + F10">
  <a class="poster" href="${href('jeu', g)}" aria-label="Voir ${g.titre}">${art(g.visuel)}</a>
  <div class="solo-info">
   <div class="space">${statusLine(g)}<div class="row">${heart(g) + more(g)}</div></div>
   <div><h2><a href="${href('jeu', g)}">${g.titre}</a></h2>
   <div class="meta">${g.auteur} <b>·</b> ${g.genre} <b>·</b> ${g.mode}</div></div>
   <div class="playtime">${icon('clock', 17)} ${has ? g.suivi + ' de jeu' : 'Aucune durée enregistrée'}${has ? `<span>·</span>${g.derniere}` : ''}</div>
   <div class="actions">${play(g)}${seeGame(g, 'Fiche du jeu', 'text-action')}</div>
  </div></article>
  ${g.photos.length > 1 ? `<div class="section-title"><h2>Captures du jeu</h2>${btn('zoom', 'Agrandir ' + icon('expand', 16), 'link', gid(g) + ' data-val="0"')}</div>${gallery(g)}` : ''}`;
}
function card(g, i, list) {
  const first = i === 0 && isLibrary;
  const compact = isLibrary && state.vue === 'grille' && !(first && list.length === 5);
  const cta = isLibrary ? play(g, 'quick' + (first ? '' : ' discrete')) : '';
  return `<article class="game-card${compact ? ' tile' : ''}" data-game="${g.id}" aria-label="${g.titre}" ${isLibrary ? 'draggable="true"' : ''}>
   <a class="cover" href="${href('jeu', g)}" draggable="false" aria-label="Voir la fiche de ${g.titre}">${art(g.visuel)}</a>
   <div class="card-title"><a href="${href('jeu', g)}" draggable="false">${g.titre}</a><span>${isLibrary ? statusLine(g) : g.genre + ' · ' + g.mode}</span></div>
   ${isLibrary ? `<div class="row">${cta}${heart(g) + more(g)}</div>` : `<strong>${price(g)}</strong>`}</article>`;
}
function store() {
  const g = E.jeux[0],
    single = games().length === 1;
  return `<section class="feature store-hero">
   ${artFrame('hall')}
   <div class="feature-inner">
    <div class="kicker">${icon('crown', 18)} À l’affiche</div>
    <h1>${g.titre}</h1>
    <p>${g.phrase}</p>
    <div class="meta"><strong>${price(g)}</strong><i></i>${g.genre}<b>·</b>${g.mode}</div>
    <div class="actions">${seeGame(g, 'Découvrir', 'primary')}${btn('projection', icon('play', 15) + ' Bande-annonce', 'text-action film', gid(g))}</div>
   </div>${expandControl()}</section>
   <div class="shop-section page-inner"><div class="shop-row">${tabs(
     [
       ['tous', single ? 'Aperçu du jeu' : 'Catalogue'],
       ['attente', 'Prochainement'],
     ],
     storeTab,
     'boutique-section'
   )}
   ${storeTab === 'tous' && !single ? filterTools() : ''}</div><section id="resultats" aria-label="Catalogue">${results()}</section></div>`;
}
function storeDetails() {
  const g = E.jeux[0];
  return `<div class="shop-excerpt">
  <div><p>${g.description}</p><small>${icon('warning', 16)}${g.avertissement}</small></div>
  ${gallery(g)}</div>`;
}
function game() {
  const g = current(),
    hotel = isHotel(g),
    fromStore = params.get('de') === 'boutique';
  const origin = ['accueil', 'bibliotheque', 'boutique', 'amis', 'profil'].includes(params.get('de'))
    ? params.get('de')
    : 'bibliotheque';
  document.title = g.titre + ' · KING DUCK';
  let items = [
    ['apercu', 'Aperçu'],
    ['infos', 'Détails'],
    ...(g.actus.length ? [['news', 'Actualités']] : []),
    ['aide', 'Assistance'],
  ];
  if (!items.some(([k]) => k === tab)) tab = 'apercu';
  let content =
    tab === 'infos'
      ? about(g)
      : tab === 'news'
        ? `<section class="stories">${actualites(g)}</section>`
        : tab === 'aide'
          ? `<section><h2>Besoin d’aide ?</h2><div class="actions">${[['bloque', 'Le jeu ne démarre pas'], ['lent', 'Le jeu rame'], ['son', 'Je n’entends rien']].map(([k, t]) => btn('aide', t, 'secondary', 'data-val="' + k + '"')).join('')}</div></section>`
          : `<div class="details-grid"><section>
   <div class="section-title"><h2>${fromStore ? 'À propos' : 'Captures du jeu'}</h2>${hotel ? btn('projection', icon('play', 14) + ' Bande-annonce', 'link trailer', gid(g)) : ''}</div>
   ${fromStore ? '<p>' + g.description + '</p>' : ''}${gallery(g)}</section>
   <section>${
     fromStore && g.avertissement
       ? `<h2>Avertissements</h2><p class="warning">${icon('warning')}${g.avertissement}</p>${btn('onglet', 'Configuration et détails ' + icon('next', 17), 'link', 'data-val="infos"')}`
       : g.badges.length
         ? '<div class="section-title"><h2>Badges du jeu</h2>' + (g.badges.length > 1 ? `<span class="compte-badges">${g.badges.filter((b) => b.acquis).length} sur ${g.badges.length}</span>` : '') + '</div>' + badges(g)
         : '<h2>À propos</h2><p>' + g.description + '</p>'
   }</section></div>`;
  return `<section class="feature game-hero" data-game="${g.id}">
 ${artFrame(hotel ? 'couloir' : g.visuel)}
 <a class="back" href="${origin === 'profil' && params.has('membre') ? href('profil') + '?id=' + encodeURIComponent(params.get('membre')) : href(origin)}">${icon('back', 19)} Retour</a>
 ${expandControl()}
 <div class="feature-inner">
 <h1>${gameTitle(g)}</h1>
 <div class="meta">${g.auteur}<b>·</b>${g.genre}<b>·</b>${g.mode}<i></i>${fromStore ? price(g) : statusLine(g)}</div>
 <div class="actions">${play(g)}${heart(g)}${more(g)}${testActions(g)}</div></div>
 <div class="stats">${hasPlayed(g) && g.suivi ? `<span>Temps de jeu<strong>${g.suivi}</strong></span><span>Dernière partie<strong>${g.derniere}</strong></span>` : ''}</div>
 </section>
 <div class="page-inner game-more">${tabs(items, tab, 'onglet')}<div class="tabcontent">${content}</div></div>`;
}
function render() {
  if (!state.membre) return;
  const focus = rememberFocus();
  shell();
  if (page === 'parametres') return showSettings(focus);
  if (page === 'profil') {
    main.innerHTML = headerLine() + profilePage();
    if (!dialog.open) restore(focus);
    return;
  }
  main.innerHTML =
    headerLine() +
    { accueil: home, bibliotheque: library, boutique: store, jeu: game, amis: friendsPage }[page]();
  if (!dialog.open) restore(focus);
}
function refreshResults() {
  $('#resultats').innerHTML = results();
}

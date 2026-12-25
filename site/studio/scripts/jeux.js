'use strict';
const modes = { active: 'Bêta en cours', pause: 'Bêta en pause', archived: 'Archivé' };
const artNames = { minuit: 'Hôtel de nuit', eclipse: 'Planète rouge', mousse: 'Île tropicale' };
function catalog() {
  return (
    header('Jeux', peut('games', '*') ? btn('new-game', 'Ajouter un jeu', 'plus', 'primary') : '') +
    `<div class="catalog">${scopedGames()
      .map(
        (g) => `<article class="game-card">
 <div class="poster art ${g.art}">${tag(modes[g.mode], g.mode === 'active' ? 'good' : '')}</div><div class="game-info"><h2>${txt(g.name)}</h2>
 <p>${txt(g.genre)} · ${txt(g.platform)} · v${txt(g.build)}</p><p>${occupied(g.id)} / ${g.capacity} places réservées</p>
 <div class="buttons">${can('beta', g.id) ? btn('open-beta', 'Tests bêta', 'flask-conical', 'secondary', g.id) : ''}${peut('games', g.id) ? btn('edit-game', 'Modifier', 'pencil', 'secondary', g.id) : ''}</div></div></article>`
      )
      .join('')}</div>`
  );
}
function chooseGame() {
  modal(
    'Changer de jeu',
    `<div class="menu-list">${scopedGames()
      .map(
        (g) =>
          `<button class="item" ${attr('select-game', g.id)}><span class="game-mini art ${g.art}"></span><span class="grow"><b>${txt(g.name)}</b><small>${modes[g.mode]} · v${txt(g.build)}</small></span>${selected().id === g.id ? ic('check') : ''}</button>`
      )
      .join('')}</div>`
  );
}
function editGame(id) {
  const g = game(id);
  form(
    g ? 'Paramètres du jeu' : 'Ajouter un jeu',
    'game',
    id,
    field('name', 'Titre du jeu', g?.name, 'Nom du jeu', 'maxlength="48" required') +
      `<div class="duo">${field('build', 'Version', g?.build, '0.1.0', 'maxlength="18" required')}${field('platform', 'Plateforme', g?.platform, 'Windows', 'maxlength="24" required')}
 ${field('genre', 'Genre', g?.genre, 'Aventure', 'maxlength="28" required')}${select('art', 'Illustration', Object.entries(artNames), g?.art)}
 ${select('mode', 'État du test', Object.entries(modes), g?.mode || 'pause')}${field('capacity', 'Places disponibles au total', g?.capacity ?? '', '', 'type="number" min="1" max="100000" required')}</div>` +
      area('note', 'Consignes de test', g?.note) +
      hint(
        'Cette fiche sert aux tests. Pour qu’un nouveau jeu apparaisse dans le launcher, il faut aussi mettre ses fichiers en ligne.'
      ),
    g ? 'Enregistrer' : 'Créer le jeu',
    false,
    'large'
  );
}
const betaStatus = (a) =>
  blocked(a.p, a.g)
    ? tag('Bloqué', 'red')
    : game(a.g).mode !== 'active'
      ? tag('En pause')
      : statusTag(a.type);
function betaData() {
  const g = selected(),
    t = tab || 'active';
  const list = db.access.filter(
    (a) =>
      a.g === g.id &&
      a.type === t &&
      matches(nameOf(a.p), a.p) &&
      (!filter || (filter === 'blocked' ? blocked(a.p, g.id) : !blocked(a.p, g.id)))
  );
  list.sort((a, b) => (sortBy === 'alpha' ? nameOf(a.p).localeCompare(nameOf(b.p), 'fr') : b.at - a.at));
  return list;
}
function betaList() {
  const list = betaData(),
    t = tab || 'active';
  return table(
    ['Joueur', 'Statut', 'Ajouté par', 'Date d’ajout', 'Actions'],
    list,
    (a) => [
      userLink(a.p),
      betaStatus(a),
      person(a.by, '', 28),
      stamp(a.at, false),
      `<div class="buttons">${!preview ? (t === 'wait' ? btn('advance', 'Inviter', 'send', 'thin', a.id) : '') + ib('remove-access', 'user-minus', t === 'active' ? 'Retirer le testeur' : t === 'invite' ? 'Annuler l’invitation' : 'Retirer de la liste', a.id) : '—'}</div>`,
    ],
    'Aucun joueur dans cette sélection'
  );
}
function beta() {
  const g = selected();
  if (!g) return header('Tests bêta') + empty('Aucun jeu accessible', 'Aucun jeu ne correspond à ces droits.');
  return (
    header(
      'Tests bêta',
      !g || preview
        ? ''
        : (peut('games', g.id) ? btn('edit-game', 'Configurer', 'sliders-horizontal', 'secondary', g.id) : '') +
            btn('testers', 'Ajouter des testeurs', 'plus', 'primary', g.id)
    ) +
    gameHero(g) +
    tabs([
      ['', 'Testeurs', countAccess(g.id, 'active')],
      ['invite', 'Invitations', countAccess(g.id, 'invite')],
      ['wait', 'Liste d’attente', countAccess(g.id, 'wait')],
    ]) +
    tools(
      'Rechercher un joueur',
      [
        ['', 'Tous les statuts'],
        ['available', 'Non bloqués'],
        ['blocked', 'Bloqués'],
      ],
      btn('sort', sortBy === 'alpha' ? 'Nom' : 'Récents', 'arrow-down-up', 'thin') +
        ib('brief', 'notebook-text', 'Consignes de test', g.id) +
        (!preview ? ib('export-beta', 'download', 'Exporter cette liste en CSV', g.id) : '')
    ) +
    '<div id="results">' +
    betaList() +
    '</div>'
  );
}
let testers = new Set();
function testerRows() {
  const f = box.querySelector('form'),
    id = f.elements.game.value,
    g = game(id),
    q = plain(f.elements.lookup.value);
  const options = db.players.filter((p) => plain(p.name + ' ' + p.id).includes(q));
  const disabled = (idp) => db.access.find((a) => a.g === id && a.p === idp);
  $('#tester-options').innerHTML =
    options
      .map((p) => {
        const a = disabled(p.id),
          why = a
            ? { active: 'Déjà testeur', invite: 'Déjà invité', wait: 'En attente' }[a.type]
            : blocked(p.id, id)
              ? 'Accès bloqué'
              : '';
        return `<label class="choice candidate ${why ? 'dim' : ''}"><input type="checkbox" name="testee" value="${p.id}" ${why ? 'disabled' : ''} ${testers.has(p.id) ? 'checked' : ''}>${person(p.id, p.id, 32)}<small>${why}</small></label>`;
      })
      .join('') || empty('Aucun joueur trouvé', 'Vérifie le pseudo ou l’identifiant.');
  $('#capacity').textContent =
    modes[g.mode] +
    ' · ' +
    free(id) +
    (free(id) === 1 ? ' place libre sur ' : ' places libres sur ') +
    g.capacity;
  $('#selection').innerHTML = [...testers].map((i) => btn('unpick', nameOf(i), 'x', 'chip', i)).join('');
  $('#picked').textContent = testers.size + (testers.size === 1 ? ' sélectionné' : ' sélectionnés');
}
function addTesters(id, preset) {
  testers = new Set(preset ? [preset] : []);
  form(
    'Ajouter des testeurs',
    'testers',
    '',
    select('game', 'Jeu concerné', gameOptions(), id) +
      `<small id="capacity"></small>${select(
        'method',
        'Accès',
        [
          ['active', 'Accès direct à la bêta'],
          ['invite', 'Envoyer une invitation'],
          ['wait', 'Ajouter à la liste d’attente'],
        ],
        game(id).mode === 'active' && free(id) > 0 ? 'active' : 'wait'
      )}
 <div class="space"><b>Joueurs</b><span id="picked"></span></div>
 <label class="search">${ic('search', 17)}<input name="lookup" type="search" placeholder="Pseudo ou identifiant King Duck" aria-label="Rechercher des testeurs"></label>
 <div id="selection"></div><div id="tester-options"></div>`,
    'Valider la sélection',
    false,
    'large'
  );
  testerRows();
  box.querySelector('[name=lookup]').focus();
}
function postList() {
  return (
    header('Actualités', !preview ? btn('new-post', 'Nouvelle actualité', 'plus', 'primary') : '') +
    tabs([
      ['', 'Toutes'],
      ['draft', 'Brouillons'],
      ['published', 'Publiées'],
    ]) +
    tools('Rechercher une actualité', allGames()) +
    '<div id="results">' +
    postRows() +
    '</div>'
  );
}
function postRows() {
  return table(
    ['Titre', 'Jeu', 'État', 'Auteur', 'Modification', ''],
    scoped('posts').filter(
      (p) =>
        (!filter || p.g === filter) && (!tab || tab === p.status) && matches(p.title, p.body, gameOf(p.g))
    ),
    (p) => [
      btn('post', p.title, '', 'text-btn strong', p.id),
      txt(gameOf(p.g)),
      statusTag(p.status),
      txt(nameOf(p.by)),
      stamp(p.at),
      ib('post', 'ellipsis', 'Consulter l’actualité', p.id),
    ]
  );
}
function gameAction(a, id) {
  switch (a) {
    case 'choose-game':
      chooseGame();
      break;
    case 'select-game':
    case 'open-beta':
      gameId = id;
      box.close();
      go(a === 'open-beta' ? 'beta' : page);
      break;
    case 'new-game':
    case 'edit-game':
      editGame(id);
      break;
    case 'testers':
      addTesters(id);
      break;
    case 'test-person': {
      const g = [selected(), ...scopedGames()].find(
        (v) =>
          v.mode !== 'archived' && !blocked(id, v.id) && !db.access.some((a) => a.p === id && a.g === v.id)
      );
      if (!g)
        modal(
          'Ajouter à une bêta',
          hint(
            'Aucun autre test disponible pour ce joueur. Vérifie ses accès et les restrictions en vigueur.'
          )
        );
      else addTesters(g.id, id);
      break;
    }
    case 'unpick':
      testers.delete(id);
      testerRows();
      break;
    case 'brief':
      modal(
        'Consignes de test',
        `<h3>${txt(game(id).name)}</h3><p class="prose">${txt(game(id).note || 'Aucune consigne.')}</p>`
      );
      break;
    case 'remove-access':
    case 'advance': {
      const ac = get('access', id);
      const t =
        a === 'remove-access'
          ? { active: 'Retirer l’accès bêta', invite: 'Annuler l’invitation', wait: 'Retirer de la liste' }[
              ac.type
            ]
          : 'Inviter à la bêta';
      confirmOp(
        t + ' ?',
        a,
        id,
        nameOf(ac.p) + ' · ' + gameOf(ac.g) + '. Les autres jeux et le compte restent inchangés.',
        t,
        '',
        a === 'remove-access'
      );
      break;
    }
    case 'new-post':
    case 'edit-post': {
      const p = get('posts', id);
      form(
        p ? 'Modifier l’actualité' : 'Nouvelle actualité',
        'post',
        id,
        select('game', 'Jeu', gameOptions(), p?.g || selected().id) +
          field('title', 'Titre', p?.title) +
          area('body', 'Contenu', p?.body, true) +
          select(
            'status',
            'Visibilité',
            [
              ['draft', 'Brouillon'],
              ['published', 'Publiée'],
            ],
            p?.status
          ) +
          hint('Une actualité publiée apparaît dans le launcher de tous les membres connectés.'),
        'Enregistrer',
        false,
        'large'
      );
      break;
    }
    case 'post': {
      const p = get('posts', id);
      if (!p || !visible(p.g)) return true;
      modal(
        p.title,
        `<div class="space">${txt(gameOf(p.g))}${statusTag(p.status)}</div><p class="prose">${txt(p.body)}</p>${!preview ? `<div class="buttons">${btn('edit-post', 'Modifier', 'pencil', 'secondary', id)}${btn('toggle-post', p.status === 'draft' ? 'Publier' : 'Dépublier', 'send', 'secondary', id)}${ib('delete-post', 'trash-2', 'Supprimer', id)}</div>` : ''}`
      );
      break;
    }
    case 'toggle-post':
    case 'delete-post': {
      const p = get('posts', id);
      const t = a === 'delete-post' ? 'Supprimer' : p.status === 'draft' ? 'Publier' : 'Dépublier';
      confirmOp(
        t + ' cette actualité ?',
        a,
        id,
        p.title + ' · ' + gameOf(p.g),
        t,
        '',
        a === 'delete-post'
      );
      break;
    }
    default:
      return false;
  }
  return true;
}

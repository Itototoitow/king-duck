'use strict';
const pages = {
  accueil: overview,
  jeux: catalog,
  beta,
  tickets: () => issuesView('tickets'),
  posts: postList,
  players: playerView,
  reports: () => issuesView('reports'),
  sanctions: sanctionView,
  staff: staffView,
  roles: roleList,
  audit: auditView,
  settings: settingsPage,
};
const rows = {
  beta: betaList,
  staff: staffRows,
  players: playerRows,
  sanctions: sanctionRows,
  posts: postRows,
  tickets: () => issueRows('tickets'),
  reports: () => issueRows('reports'),
  audit: logRows,
};
function resetView() {
  tab = filter = search = '';
  slice = 1;
  sortBy = 'recent';
}
function render() {
  document.body.classList.toggle('compact', compact());
  chrome();
  root.innerHTML = pages[page]();
  document.title = (routes[page]?.[0] || 'Paramètres') + ' · King Duck';
}
function route() {
  box.close();
  document.body.classList.remove('nav-open');
  const current = location.hash.slice(1);
  page = Object.hasOwn(pages, current) && pageOK(current) ? current : 'accueil';
  if (current && current !== page) history.replaceState(null, '', '#accueil');
  resetView();
  render();
  window.scrollTo(0, 0);
  root.focus({ preventScroll: true });
}
function go(k) {
  if (location.hash === '#' + k || (!location.hash && k === 'accueil')) route();
  else location.hash = k;
}
function refreshResults() {
  if ($('#results')) $('#results').innerHTML = rows[page]();
}
function notificationRows() {
  return ['reports', 'tickets']
    .flatMap((k) =>
      !pageOK(k)
        ? []
        : scoped(k)
            .filter((r) => r.status === 'open')
            .map((r) => ({ ...r, kind: k }))
    )
    .sort((a, b) => b.at - a.at);
}
function alerts() {
  const list = notificationRows();
  modal(
    'Notifications',
    list.length
      ? `<div class="menu-list">${list.map((r) => `<button class="item" ${attr('issue', r.id)} data-type="${r.kind}">${ic(routes[r.kind][1])}<span class="grow"><b>${txt(r.reason)}</b><small>${txt(gameOf(r.g))} · ${txt(r.id)}</small></span>${stamp(r.at)}${r.at > vuLe() ? '<i class="unseen" aria-label="Nouveau"></i>' : ''}</button>`).join('')}</div>${!preview ? btn('read-alerts', 'Tout marquer comme lu', 'check-check') : ''}`
      : empty('Tout est à jour', 'Aucun nouveau dossier.')
  );
}
function findResults(value) {
  const q = plain(value),
    ok = (t) => plain(t).includes(q);
  const links = Object.entries({ ...routes, settings: ['Paramètres', 'settings'] })
    .filter(([k, [t]]) => pageOK(k) && ok(t))
    .map(
      ([k, [t, i]]) =>
        `<a href="#${k}" class="item">${ic(i)}<span>${t}</span>${ic('arrow-up-right', 16)}</a>`
    );
  const people =
    q && can('players')
      ? visiblePlayers()
          .filter((p) => ok(p.name + ' ' + p.id))
          .slice(0, 8)
          .map(
            (p) =>
              `<button class="item" ${attr('player', p.id)}>${person(p.id, p.id, 32)}${ic('chevron-right')}</button>`
          )
      : [];
  const games =
    q && (can('beta') || can('games'))
      ? scopedGames()
          .filter((g) => ok(g.name))
          .map((g) => rowAct(can('beta') ? 'open-beta' : 'go-game', g.name, 'gamepad-2', g.id))
      : [];
  const issues = q
    ? ['reports', 'tickets'].flatMap((k) =>
        !pageOK(k)
          ? []
          : scoped(k)
              .filter((r) => ok(r.id + ' ' + r.reason))
              .slice(0, 5)
              .map((r) =>
                rowAct('issue', r.id + ' · ' + r.reason, routes[k][1], r.id, 'data-type="' + k + '"')
              )
      )
    : [];
  $('#find-results').innerHTML = [...links, ...games, ...people, ...issues].join('') || empty();
}
function find() {
  modal(
    'Rechercher',
    `<label class="search">${ic('search')}<input type="search" autofocus id="find" placeholder="Rubrique, jeu, joueur ou dossier" aria-label="Recherche globale" autocomplete="off"></label><div class="menu-list" id="find-results"></div>`
  );
  findResults('');
}
function exportCSV(kind) {
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[\s]*[=@+\-]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const audit = kind === 'export-log';
  const list = audit
    ? [
        ['Date (Paris)', 'Membre', 'Rubrique', 'Action', 'Portée'],
        ...scoped('logs').map((l) => [
          format(l.at, true),
          nameOf(l.by),
          categories[l.category],
          l.detail,
          gameOf(l.g),
        ]),
      ]
    : [
        ['Jeu', 'Identifiant', 'Pseudo', 'Liste', 'Statut', 'Ajouté par', 'Date (Paris)'],
        ...betaData().map((a) => [
          gameOf(a.g),
          a.p,
          nameOf(a.p),
          statusLabels[a.type],
          blocked(a.p, a.g) ? 'Bloqué' : game(a.g).mode !== 'active' ? 'En pause' : statusLabels[a.type],
          nameOf(a.by),
          format(a.at, true),
        ]),
      ];
  const blob = new Blob(['\uFEFF' + list.map((row) => row.map(cell).join(';')).join('\r\n')], {
    type: 'text/csv;charset=utf-8',
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'KingDuck-' + (audit ? 'journal' : selected().id + '-' + (tab || 'testeurs')) + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3500);
  notify('Export CSV préparé.');
}
function menuToggle() {
  if (matchMedia('(max-width: 800px)').matches) {
    const open = document.body.classList.toggle('nav-open');
    $('#workspace').inert = open;
    $(open ? '#rail .mobile-only' : '#top [data-act="menu"]').focus();
  } else {
    document.body.classList.toggle('slim');
  }
}
function closeRail() {
  if (document.body.classList.contains('nav-open')) {
    document.body.classList.remove('nav-open');
    $('#workspace').inert = false;
  }
}
function commonAction(a, id) {
  switch (a) {
    case 'menu':
      menuToggle();
      break;
    case 'close':
      box.close();
      break;
    case 'account': {
      const s = actor();
      modal(
        'Mon compte',
        `${person(s.id, role(s.role).name, 48)}<div class="menu-list">${preview ? rowAct('end-preview', 'Quitter l’aperçu', 'eye-off') : rowAct('staff-card', 'Ma fiche du staff', 'contact-round', s.id) + (isOwner() ? '<a href="#settings" class="item">' + ic('settings') + '<span>Paramètres du studio</span>' + ic('chevron-right', 17) + '</a>' : '') + '<a href="/" class="item">' + ic('arrow-left') + '<span>Retour au site</span>' + ic('chevron-right', 17) + '</a>' + '<a href="/launcher/" class="item">' + ic('arrow-up-right') + '<span>Retour à mon compte</span>' + ic('chevron-right', 17) + '</a>'}</div>`
      );
      break;
    }
    case 'end-preview':
      preview = '';
      go('staff');
      break;
    case 'find':
      find();
      break;
    case 'alerts':
      alerts();
      break;
    case 'read-alerts':
      garder('kd-vu', Date.now());
      box.close();
      chrome();
      notify('Notifications lues.');
      break;
    case 'tab':
      resetView();
      tab = id;
      render();
      root.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
      break;
    case 'page':
      slice = Math.max(1, Number(id));
      refreshResults();
      $('#results').scrollIntoView({ block: 'nearest' });
      $('#results button:not(:disabled)')?.focus({ preventScroll: true });
      break;
    case 'sort':
      sortBy = sortBy === 'alpha' ? 'recent' : 'alpha';
      slice = 1;
      render();
      root.querySelector('[data-act=sort]').focus({ preventScroll: true });
      break;
    case 'go-game':
      gameId = id;
      go('accueil');
      break;
    case 'export-beta':
    case 'export-log':
      exportCSV(a);
      break;
    case 'studio':
      form(
        'Modifier le studio',
        'studio',
        '',
        field('name', 'Nom du studio', db.studio, '', 'required maxlength="28"'),
        'Enregistrer'
      );
      break;
    case 'compact':
      garder('kd-compact', compact() ? '' : '1');
      render();
      break;
    default:
      return false;
  }
  return true;
}
const allowedPreview = new Set([
  'menu',
  'close',
  'find',
  'account',
  'end-preview',
  'alerts',
  'tab',
  'page',
  'sort',
  'choose-game',
  'select-game',
  'open-beta',
  'go-game',
  'brief',
  'player',
  'issue',
  'sanction-card',
  'post',
]);
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="#"]');
  if (link) {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    box.close();
    closeRail();
    const k = link.hash.slice(1);
    if (k === 'centre') {
      root.focus();
      return;
    }
    go(k);
    return;
  }
  const el = e.target.closest('[data-act]');
  if (!el || busy) return;
  const { act: a, id = '' } = el.dataset;
  const from = el.closest('form');
  if (
    from &&
    ['reports', 'tickets'].includes(from.dataset.op) &&
    ['player', 'sanction', 'sanction-card'].includes(a)
  ) {
    const r = get(from.dataset.op, from.dataset.id);
    if (['priority', 'status', 'assigned', 'note'].some((k) => from.elements[k] && from.elements[k].value !== r[k])) {
      const err = from.querySelector('.error');
      err.textContent = 'Enregistre tes changements avant de quitter ce dossier.';
      err.scrollIntoView({ block: 'nearest' });
      return;
    }
  }
  if (preview && !allowedPreview.has(a)) return;
  if (a !== 'menu') closeRail();
  commonAction(a, id) || staffAction(a, id) || gameAction(a, id) || moderationAction(a, id, el);
});
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.id === 'query') {
    search = el.value;
    slice = 1;
    refreshResults();
  }
  if (el.id === 'find') findResults(el.value);
  if (el.name === 'lookup') testerRows();
  if (el.name === 'cherche') {
    const sel = el.form.elements.player,
      q = plain(el.value);
    let matchesCount = 0,
      first = '';
    for (const opt of sel.options) {
      opt.hidden = !!opt.value && !plain(opt.textContent).includes(q);
      opt.disabled = opt.hidden;
      if (!opt.hidden && opt.value) {
        matchesCount++;
        first = opt.value;
      }
    }
    sel.options[0].textContent = first ? 'Choisir un joueur' : 'Aucun joueur trouvé';
    sel.value = q && matchesCount === 1 ? first : '';
  }
});
document.addEventListener('change', (e) => {
  const el = e.target,
    f = el.form,
    v = el.value;
  if (el.id === 'filter') {
    filter = v;
    slice = 1;
    refreshResults();
  }
  if (!f) return;
  switch (f.dataset.op) {
    case 'save-staff':
      if (['scope', 'role'].includes(el.name))
        $('#role-summary').innerHTML = rightsSummary(role(f.elements.role.value), f.elements.scope.value);
      if (el.name === 'scope') $('#game-picks').hidden = v === '*';
      break;
    case 'apply':
      if (['type', 'scope'].includes(el.name)) updateMeasure();
      break;
    case 'testers':
      if (el.name === 'game') {
        testers.clear();
        f.elements.method.value = game(v).mode === 'active' && free(v) > 0 ? 'active' : 'wait';
        testerRows();
      }
      if (el.name === 'testee') {
        if (el.checked) testers.add(v);
        else testers.delete(v);
        testerRows();
        box.querySelector('[name=testee][value="' + v + '"]')?.focus({ preventScroll: true });
      }
      break;
  }
});
box.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (busy || preview) return;
  const f = e.target,
    data = new FormData(f),
    d = Object.fromEntries(data),
    { op, id } = f.dataset;
  const error = f.querySelector('.error'),
    button = f.querySelector('[type=submit]'),
    title = button.textContent;
  busy = true;
  error.textContent = '';
  button.disabled = true;
  button.textContent = 'Enregistrement…';
  f.setAttribute('aria-busy', 'true');
  try {
    if (op === 'choose-target') {
      required(d.player, 'Choisis un joueur.');
      return measureForm(d.player);
    }
    if (op === 'testers') d.pids = [...testers];
    if (op === 'save-staff') d.scopes = data.getAll('scopes');
    if (op === 'save-role') d.rights = data.getAll('rights');
    db = await Serveur.agir(op, id, d);
    apres(op, d);
    box.close();
    render();
    notify(messages[op] || 'Enregistré.');
  } catch (err) {
    error.textContent = err.message;
    error.scrollIntoView({ block: 'nearest' });
    if (!box.open) notify(err.message, true);
  } finally {
    busy = false;
    button.disabled = false;
    button.textContent = title;
    f.removeAttribute('aria-busy');
  }
});
box.addEventListener('cancel', (e) => {
  if (busy) e.preventDefault();
});
box.addEventListener('click', (e) => {
  const b = box.getBoundingClientRect();
  if (
    e.target === box &&
    !busy &&
    (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
  )
    box.close();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !box.open && document.body.classList.contains('nav-open')) menuToggle();
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (!box.open) {
      closeRail();
      find();
    }
  }
  if (e.target.id === 'find' && ['Enter', 'ArrowDown'].includes(e.key)) {
    const first = $('#find-results .item');
    e.preventDefault();
    if (e.key === 'Enter') first?.click();
    else first?.focus();
  }
  if (e.target.name === 'lookup' && e.key === 'Enter') {
    e.preventDefault();
    const hits = $$('#tester-options input:enabled');
    if (hits.length === 1) hits[0].click();
    else hits[0]?.focus();
  }
  if (e.target.name === 'cherche' && e.key === 'Enter') {
    e.preventDefault();
    e.target.form.elements.player.focus();
  }
});
const messages = {
  studio: 'Nom du studio mis à jour.',
  'save-staff': 'Accès enregistrés.',
  'pause-staff': 'Accès en pause.',
  'resume-staff': 'Accès rétablis.',
  'remove-staff': 'Retiré du staff.',
  'save-role': 'Rôle enregistré.',
  'delete-role': 'Rôle supprimé.',
  game: 'Jeu enregistré.',
  testers: 'Liste des testeurs mise à jour.',
  'remove-access': 'Retiré de la liste.',
  advance: 'Invitation envoyée.',
  post: 'Actualité enregistrée.',
  'toggle-post': 'Visibilité modifiée.',
  'delete-post': 'Actualité supprimée.',
  apply: 'Mesure appliquée.',
  lift: 'Mesure levée.',
  'create-issue': 'Dossier créé.',
};
function apres(op, d) {
  if (['save-staff', 'post', 'create-issue'].includes(op) || (op === 'apply' && page === 'sanctions')) resetView();
  if (op === 'testers') {
    gameId = d.game;
    resetView();
    if (page === 'beta') tab = d.method === 'active' ? '' : d.method;
  }
  if (op === 'advance') tab = 'invite';
}
// Les données se rafraîchissent seules, sans déranger une saisie.
setInterval(async () => {
  if (!db || busy || box.open || document.hidden || document.activeElement?.id === 'query') return;
  try {
    const neuf = await Serveur.lire();
    if (busy || box.open) return;
    db = neuf;
    if (!pageOK(page)) return route();
    const y = window.scrollY;
    render();
    window.scrollTo(0, y);
  } catch (e) {
    if (e.sortie) location.reload();
  }
}, 60000);
window.addEventListener('hashchange', () => {
  closeRail();
  route();
});
matchMedia('(max-width: 800px)').addEventListener('change', closeRail);
Serveur.demarrer().then(
  (d) => {
    if (!d) return;
    db = d;
    route();
  },
  () => {}
);

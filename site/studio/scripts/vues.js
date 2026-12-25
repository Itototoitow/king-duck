'use strict';
const statusLabels = {
  active: 'Actif',
  pause: 'En pause',
  pending: 'Invitation',
  archived: 'Archivé',
  invite: 'Invitation',
  wait: 'En attente',
  open: 'Nouveau',
  doing: 'En cours',
  closed: 'Résolu',
  dismissed: 'Classé',
  draft: 'Brouillon',
  published: 'Publié',
};
const statusTag = (s) =>
  tag(
    statusLabels[s],
    ['active', 'published', 'closed'].includes(s)
      ? 'good'
      : ['pending', 'invite', 'open', 'doing'].includes(s)
        ? 'amber'
        : ''
  );
const levels = { high: 'Haute', mid: 'Moyenne', low: 'Basse' };
const priority = (s) => `<span class="severity ${s}"><i></i>${levels[s]}</span>`;
const reportCount = () => queue().length;
const header = (title, body = '') =>
  `<div class="page-head"><h1>${txt(title)}</h1><div class="buttons">${body}</div></div>`;
const readOnly = () => Boolean(preview);
function chrome() {
  const count = reportCount(),
    who = actor();
  $('#rail').innerHTML =
    `<div class="brand"><a href="#accueil" aria-label="King Duck, accueil"><img src="/studio/images/king-duck.svg" alt="King Duck"></a>${ib('menu', 'x', 'Fermer le menu', '', 'icon-btn mobile-only')}</div>
  <nav>${groups
    .map(([label, links]) => {
      const p = links.filter(([k]) => pageOK(k));
      return p.length
        ? `<section><h2>${label}</h2>${p.map(([k, t, i]) => `<a href="#${k}" title="${t}" aria-label="${t}" ${k === page ? 'aria-current="page"' : ''}>${ic(i, 20)}<span>${t}</span>${k === 'reports' && count ? badge(count) : ''}</a>`).join('')}</section>`
        : '';
    })
    .join('')}</nav>
  <div class="bottom">${isOwner() ? `<a href="#settings" title="Paramètres" ${page === 'settings' ? 'aria-current="page"' : ''}>${ic('settings', 20)}<span>Paramètres</span></a>` : ''}
  <a href="/" title="Retour au site">${ic('arrow-left', 20)}<span>Retour au site</span></a>
  <a href="/launcher/" title="Retour à mon compte">${ic('arrow-up-right', 20)}<span>Mon compte</span></a></div>`;
  $('#top').innerHTML =
    `<div class="crumb">${ib('menu', 'panel-left', 'Afficher ou réduire le menu')}<span class="divider"></span><b>${txt(db.studio)}</b>${ic('chevron-right', 16)}<span>Administration</span></div>
 <div class="header-tools"><button class="quick" data-act="find" aria-label="Rechercher dans la console">${ic('search', 18)}<span>Rechercher…</span><kbd>Ctrl K</kbd></button>
 ${ib('alerts', 'bell', 'Notifications', '', 'icon-btn bell ' + (notificationRows().some((e) => e.at > vuLe()) ? 'unread' : ''))}<span class="divider"></span>
 <button class="actor" data-act="account" aria-label="Menu du compte">${person(who.id, role(who.role).name, 36)}${ic('chevron-down', 16)}</button></div>`;
  $('#preview').innerHTML = preview
    ? `<div class="preview-strip">${ic('eye')}<span>Aperçu de ${txt(nameOf(preview))} · Lecture seule</span>${btn('end-preview', 'Quitter l’aperçu', 'x', 'link-btn')}</div>`
    : '';
}
function gameHero(g, home = false) {
  if (!g) return empty('Aucun jeu accessible', 'Aucun jeu ne correspond à ces droits.');
  const online = g.mode === 'active',
    label = online ? 'Bêta en cours' : g.mode === 'pause' ? 'Bêta en pause' : 'Jeu archivé';
  const n = db.access.filter((a) => a.g === g.id && validAccess(a)).length;
  const wait = countAccess(g.id, 'invite');
  return `<article class="hero art ${g.art}"><div class="hero-tint"></div>
 <div class="hero-copy"><div class="beta-meta">${tag(label, online ? 'good' : '')}<span class="version">v${txt(g.build)}</span></div>
 <h2 class="${g.art === 'minuit' ? 'serif' : ''}">${txt(g.name)}</h2>
 ${can('beta', g.id) ? `<p>${ic('users', 17)} ${n} testeur${n !== 1 ? 's' : ''} actif${n !== 1 ? 's' : ''} <i></i> ${wait} invitation${wait !== 1 ? 's' : ''} en attente</p>` : `<p>${txt(g.genre)} · ${txt(g.platform)}</p>`}
 <div class="hero-actions">${can('beta', g.id) ? (home ? `<a class="light" href="#beta">Gérer la bêta ${ic('arrow-right', 17)}</a>` : `<strong>${occupied(g.id)} / ${g.capacity} places réservées</strong><meter aria-label="Places réservées" max="${g.capacity}" value="${occupied(g.id)}"></meter>`) : ''}
 ${home && peut('beta', g.id) ? btn('testers', 'Ajouter des testeurs', 'plus', 'glass', g.id) : ''}</div></div>
 ${btn('choose-game', 'Changer de jeu', 'chevrons-up-down', 'glass picker-game')}</article>`;
}
function panel(title, icon, body, target = '', action = '') {
  return `<section class="panel"><div class="panel-title"><h2>${ic(icon, 20)}${title}</h2>${target ? link(target, action || 'Tout voir') : ''}</div>${body}</section>`;
}
function overview() {
  const g = selected(),
    pending = queue(),
    members = db.staff.filter((s) => s.status === 'active');
  const team = members
    .slice(0, 5)
    .map(
      (s) =>
        `<button class="line" data-act="staff-card" data-id="${s.id}">${person(s.id, '', 34)}<span class="role-min">${txt(role(s.role).name)}</span>${ic('chevron-right', 16)}</button>`
    )
    .join('');
  const rows = (type, list) =>
    list
      .slice(0, 4)
      .map(
        (r) =>
          `<button class="line report-line" ${attr('issue', r.id)} data-type="${type}">${av(r.p || r.by, 36)}<span class="grow"><b>${txt(r.reason)}</b><small>${txt(nameOf(r.p || r.by))} · ${txt(gameOf(r.g))}</small></span>${priority(r.priority)}${stamp(r.at)}${ic('chevron-right', 16)}</button>`
      )
      .join('') || empty('Tout est à jour', 'Aucun dossier à traiter.');
  const cards = [];
  if (can('reportsRead'))
    cards.push(
      panel('Signalements à traiter ' + badge(pending.length), 'flag', rows('reports', pending), 'reports')
    );
  if (isOwner()) cards.push(panel('Staff ' + badge(members.length), 'users-round', team, 'staff', 'Gérer'));
  if (!isOwner() && can('ticketsRead'))
    cards.push(
      panel(
        'Retours de test',
        'messages-square',
        rows(
          'tickets',
          scoped('tickets').filter((r) => r.status === 'open')
        ),
        'tickets'
      )
    );
  if (can('audit'))
    cards.push(
      panel('Activité récente', 'history', eventList(scoped('logs').slice(0, 5)), 'audit', 'Journal')
    );
  return (
    header('Vue d’ensemble', !isOwner() ? '' : btn('add-staff', 'Ajouter au staff', 'user-plus', 'primary')) +
    (can('beta') || can('games') ? gameHero(g, true) : '') +
    `<div class="overview-grid">${cards.join('') || empty('Aperçu du rôle', 'Utilise le menu pour consulter les rubriques disponibles.')}</div>`
  );
}
function eventList(logs) {
  return logs
    .map(
      (x) =>
        `<div class="line event">${av(x.by, 30)}<span class="grow"><b>${txt(nameOf(x.by))}</b> <span>${txt(x.detail)}</span></span><span class="subtle">${txt(categories[x.category])}</span>${stamp(x.at)}</div>`
    )
    .join('');
}
function tabs(list) {
  return `<div class="tabs">${list.map(([k, t, n]) => `<button type="button" class="tab" data-act="tab" data-id="${k}" aria-pressed="${tab === k}">${txt(t)}${n == null ? '' : badge(n)}</button>`).join('')}</div>`;
}
function tools(placeholder, filters = [], buttons = '') {
  return `<div class="tools"><label class="search">${ic('search', 17)}<input type="search" id="query" aria-label="${placeholder}" placeholder="${placeholder}" value="${txt(search)}" autocomplete="off"></label>${filters.length ? `<label class="mini-select">${ic('list-filter', 17)}<select id="filter" aria-label="Filtrer la liste">${opts(filters, filter)}</select></label>` : ''}${buttons}</div>`;
}
const allGames = () => [['', 'Tous les jeux'], ...gameOptions()];
const perPage = 10;
function resultBlock(data) {
  const pages = Math.max(1, Math.ceil(data.length / perPage));
  slice = Math.min(slice, pages);
  const part = data.slice((slice - 1) * perPage, slice * perPage);
  return [
    part,
    `<div class="pagination"><span>${data.length} résultat${data.length === 1 ? '' : 's'}</span>${pages === 1 ? '' : `<div>${btn('page', 'Précédent', 'chevron-left', 'thin', slice - 1, slice === 1 ? 'disabled' : '')}<span>${slice} / ${pages}</span>${btn('page', 'Suivant', 'chevron-right', 'thin next', slice + 1, slice === pages ? 'disabled' : '')}</div>`}</div>`,
  ];
}
function table(headers, data, row, blank = 'Aucun résultat', extra = '') {
  const [part, pager] = resultBlock(data);
  return data.length
    ? `${extra}<div class="table-wrap"><table><thead><tr>${headers.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${part
        .map(
          (x) =>
            `<tr>${row(x)
              .map((v, i) => `<td data-label="${txt(headers[i])}">${v}</td>`)
              .join('')}</tr>`
        )
        .join('')}</tbody></table></div>${pager}`
    : empty(blank, 'Essaie un autre filtre ou change la sélection.');
}
const statuses = (titles) => titles.map((s) => [s, statusLabels[s]]);
const issueData = (k) =>
  scoped(k).filter(
    (r) =>
      (!filter || r.g === filter) &&
      (!tab || r.status === tab) &&
      matches(r.reason, r.id, r.body, nameOf(r.p || r.by), gameOf(r.g))
  );
function issueRows(type) {
  const rep = type === 'reports';
  return table(
    [
      rep ? 'Signalement' : 'Retour',
      rep ? 'Joueur concerné' : 'Auteur',
      'Priorité',
      'Suivi',
      'Attribution',
      'Date',
      '',
    ],
    issueData(type),
    (r) => [
      `<button type="button" class="cell-title" ${attr('issue', r.id)} data-type="${type}"><b>${txt(r.reason)}</b><small>${r.id} · ${txt(gameOf(r.g))}</small></button>`,
      userLink(r.p || r.by, ''),
      priority(r.priority),
      statusTag(r.status),
      r.assigned ? txt(nameOf(r.assigned)) : 'Non attribué',
      stamp(r.at),
      `<button class="icon-btn" title="Ouvrir le dossier" aria-label="Ouvrir ${r.id}" ${attr('issue', r.id)} data-type="${type}">${ic('chevron-right')}</button>`,
    ]
  );
}
function issuesView(k) {
  const list = scoped(k),
    types = ['open', 'doing', 'closed', ...(k === 'reports' ? ['dismissed'] : [])];
  return (
    header(
      routes[k][0],
      peut(k)
        ? btn(
            'create-issue',
            k === 'tickets' ? 'Nouveau retour' : 'Nouveau signalement',
            'plus',
            'primary',
            k
          )
        : ''
    ) +
    tabs([
      ['', 'Tous', list.length],
      ...statuses(types).map(([v, t]) => [
        v,
        { open: 'Nouveaux', closed: 'Résolus', doing: t, dismissed: 'Classés' }[v],
        list.filter((a) => a.status === v).length,
      ]),
    ]) +
    tools('Rechercher un dossier', allGames()) +
    '<div id="results">' +
    issueRows(k) +
    '</div>'
  );
}
function logRows() {
  const list = scoped('logs').filter(
    (x) =>
      (!filter || x.category === filter) &&
      matches(x.detail, nameOf(x.by), gameOf(x.g), categories[x.category])
  );
  return table(['Date et heure', 'Membre', 'Rubrique', 'Action', 'Portée'], list, (x) => [
    txt(format(x.at, true)),
    person(x.by, '', 28),
    txt(categories[x.category]),
    txt(x.detail),
    txt(gameOf(x.g)),
  ]);
}
function auditView() {
  return (
    header('Journal d’activité', !preview ? btn('export-log', 'Exporter le journal', 'download') : '') +
    tools('Rechercher une action', [['', 'Toutes les rubriques'], ...Object.entries(categories)]) +
    '<div id="results">' +
    logRows() +
    '</div>'
  );
}
function settingsPage() {
  return (
    header('Paramètres') +
    `<div class="stack">${panel(
      'Studio',
      'building-2',
      `<div class="line"><span class="grow"><b>${txt(db.studio)}</b><small>Nom affiché dans cette console</small></span>${btn('studio', 'Modifier', 'pencil')}</div>
 <div class="line"><span class="grow"><b>Affichage compact</b><small>Réduit la hauteur des lignes dans les tableaux, sur ce navigateur.</small></span>${btn('compact', compact() ? 'Désactiver' : 'Activer')}</div>
 <div class="line"><span class="grow"><b>Journal d’activité</b><small>Exporter les 1 000 dernières actions en CSV.</small></span>${btn('export-log', 'Exporter', 'download')}</div>`
    )}</div>`
  );
}

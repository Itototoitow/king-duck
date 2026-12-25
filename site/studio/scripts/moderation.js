'use strict';
const penalties = { warn: 'Avertissement', suspend: 'Suspension', ban: 'Bannissement' };
const stateLabel = { ok: 'Actif', suspend: 'Suspendu', ban: 'Banni', partial: 'Jeu restreint' };
const stateFor = (p) => {
  const active = scoped('sanctions').filter((s) => s.p === p && live(s) && s.type !== 'warn');
  if (actor().scope !== '*' && blocked(p, '*')) return 'partial';
  return active.find((s) => s.scope === '*')?.type || (active.length ? 'partial' : 'ok');
};
const accountTag = (id) => {
  const state = stateFor(id);
  return tag(stateLabel[state], state === 'ok' ? 'good' : state === 'partial' ? 'amber' : 'red');
};
const visiblePlayers = () =>
  db.players.filter(
    (p) =>
      actor().scope === '*' ||
      ['access', 'tickets', 'reports', 'sanctions'].some((t) =>
        scoped(t).some((x) => (x.p || x.by) === p.id)
      )
  );
function playerRows() {
  const list = visiblePlayers().filter(
    (p) => (!filter || stateFor(p.id) === filter) && matches(p.name, p.id)
  );
  return table(['Joueur', 'Compte', 'Présence', 'Inscription', ''], list, (p) => [
    userLink(p.id),
    accountTag(p.id),
    p.online && !blocked(p.id, '*') ? tag('En ligne', 'good') : tag('Hors ligne'),
    stamp(p.since, false),
    ib('player', 'chevron-right', 'Voir ' + p.name, p.id),
  ]);
}
function playerView() {
  return (
    header('Joueurs', mesures().length ? btn('new-sanction', 'Nouvelle sanction', 'gavel', 'secondary') : '') +
    tools('Pseudo ou identifiant', [['', 'Tous les comptes'], ...Object.entries(stateLabel)]) +
    '<div id="results">' +
    playerRows() +
    '</div>'
  );
}
function playerCard(id) {
  const p = visiblePlayers().find((p) => p.id === id);
  if (!p || !can('players')) return;
  const access = can('beta') ? scoped('access').filter((a) => a.p === id) : [];
  const history = pageOK('sanctions') ? scoped('sanctions').filter((a) => a.p === id) : [];
  modal(
    'Fiche joueur',
    `<div class="identity">${person(id, id, 52)}${accountTag(id)}</div><p class="subtle">Membre depuis le ${format(p.since)}</p>
 ${access.length ? '<h3>Accès bêta</h3>' + access.map((a) => `<div class="space">${txt(gameOf(a.g))}${betaStatus(a)}</div>`).join('') : ''}
 ${history.length ? '<h3>Historique de modération</h3>' + history.map((s) => rowAct('sanction-card', penalties[s.type] + ' · ' + gameOf(s.scope) + ' · ' + penaltyState(s), 'gavel', s.id)).join('') : ''}
 ${
   !preview
     ? `<div class="menu-list">${peut('beta') && !blocked(id, '*') ? rowAct('test-person', 'Ajouter à une bêta', 'flask-conical', id) : ''}
 ${staff(id) ? rowAct('staff-card', 'Voir les accès du staff', 'shield', id) : (isOwner() && eligibleStaff(id) ? rowAct('add-staff', 'Ajouter au staff', 'user-plus', id) : '') + (mesures().length ? rowAct('sanction', 'Prendre une mesure', 'gavel', id, '', true) : '')}</div>`
     : previewNote()
 }`
  );
}
const penaltyState = (s) =>
  s.lifted ? 'Levée' : s.type === 'warn' ? 'Consigné' : live(s) ? 'En vigueur' : 'Expirée';
const penaltyTag = (s) => tag(penaltyState(s), !live(s) ? '' : s.type === 'warn' ? 'amber' : 'red');
const validTab = (s, k) =>
  !k ||
  (k === 'active'
    ? live(s) && s.type !== 'warn'
    : k === 'warn'
      ? s.type === 'warn' && !s.lifted
      : !live(s));
function sanctionRows() {
  const data = scoped('sanctions').filter(
    (s) =>
      validTab(s, tab) &&
      (!filter || s.scope === filter) &&
      matches(nameOf(s.p), s.p, s.reason, penalties[s.type], s.id)
  );
  return table(['Joueur', 'Mesure', 'Portée', 'État', 'Fin', ''], data, (s) => [
    userLink(s.p, ''),
    `<button class="cell-title" ${attr('sanction-card', s.id)}><b>${txt(penalties[s.type])}</b><small>${txt(s.reason)}</small></button>`,
    txt(gameOf(s.scope)),
    penaltyTag(s),
    s.lifted ? stamp(s.lifted, false) : s.end ? stamp(s.end, false) : s.type === 'ban' ? 'Permanente' : '—',
    ib('sanction-card', 'chevron-right', 'Voir la mesure', s.id),
  ]);
}
function sanctionView() {
  return (
    header('Sanctions', mesures().length ? btn('new-sanction', 'Nouvelle sanction', 'plus', 'primary') : '') +
    tabs(
      [
        ['', 'Toutes'],
        ['active', 'En vigueur'],
        ['warn', 'Avertissements'],
        ['done', 'Terminées'],
      ].map(([k, t]) => [k, t, scoped('sanctions').filter((s) => validTab(s, k)).length])
    ) +
    tools('Joueur, mesure ou motif', [
      ['', 'Toutes les portées'],
      ...(visible('*') ? [['*', 'Tout King Duck']] : []),
      ...gameOptions(),
    ]) +
    '<div id="results">' +
    sanctionRows() +
    '</div>'
  );
}
function sanctionCard(id) {
  const s = get('sanctions', id);
  if (!s || !visible(s.scope)) return;
  modal(
    penalties[s.type],
    `<div class="identity">${person(s.p, s.p, 46)}${penaltyTag(s)}</div>
 <div class="space"><b>${txt(gameOf(s.scope))}</b>${stamp(s.at, false)}</div>
 <p class="subtle">Décision de ${txt(nameOf(s.by))}${s.report ? ' · ' + txt(s.report) : ''}${s.end ? ' · Fin prévue le ' + format(s.end, true) : ''}</p>
 <h3>Motif</h3><div class="prose">${txt(s.reason)}</div>${s.note ? '<h3>Note interne</h3><p class="prose">' + txt(s.note) + '</p>' : ''}
 ${s.lifted ? hint('Mesure levée le ' + format(s.lifted, true) + ' par ' + nameOf(s.liftBy) + ' · ' + s.liftReason) : live(s) && peut(s.type, s.scope) && (s.scope !== '*' || peut('global', '*')) ? btn('lift', s.type === 'warn' ? 'Retirer l’avertissement' : 'Lever la sanction', 'undo-2', 'secondary', id) : ''}`
  );
}
function measureForm(id, report = '') {
  const r = get('reports', report);
  const types = Object.entries(penalties).filter(([k]) => mesures().includes(k)),
    portees = [...(r && r.g !== '*' ? [[r.g, gameOf(r.g)]] : gameOptions()), ...(peut('global', '*') ? [['*', 'Tout King Duck']] : [])];
  if (!types.length || !portees.length)
    return modal('Prendre une mesure', hint('Ton rôle ne permet pas de prendre une mesure.', 'lock'));
  if (!player(id) || staff(id))
    return modal(
      'Compte protégé',
      hint(
        'Aucune sanction ne peut être prise contre un membre du staff. Le rôle du propriétaire est protégé.',
        'lock'
      )
    );
  form(
    'Prendre une mesure',
    'apply',
    id,
    `${person(id, id, 46)}
 <input type="hidden" name="report" value="${txt(report)}">
 ${r ? hint('Le signalement ' + r.id + ' sera marqué comme résolu.') : ''}
 <div class="duo">${select('type', 'Mesure', types, types[0][0])}
 ${select('scope', 'Portée', portees, r?.g || selected()?.id)}</div>
 <div id="penalty-detail"></div>${field('reason', 'Motif', r?.reason, 'Motif de la décision', 'required maxlength="140"')}
 ${area('note', 'Note interne (facultative)')}<div id="penalty-confirm"></div>`,
    'Confirmer',
    false,
    'large'
  );
  updateMeasure();
}
function updateMeasure() {
  const f = box.querySelector('form'),
    k = f.elements.type.value,
    g = f.elements.scope.value,
    id = f.dataset.id;
  const scope =
    g === '*' ? 'sur tout King Duck, y compris les autres jeux' : 'sur ' + gameOf(g) + ' uniquement';
  const message =
    k === 'warn'
      ? 'Avertissement sans blocage ' + scope + '.'
      : k === 'suspend'
        ? 'Accès suspendu ' + scope + '.'
        : 'Blocage permanent ' + scope + ', jusqu’à une levée manuelle.';
  const days = f.elements.duration?.value || '7';
  $('#penalty-detail').innerHTML =
    (k === 'suspend'
      ? field('duration', 'Durée en jours', days, '', 'type="number" min="1" max="365" required')
      : '') + hint(message, k === 'warn' ? 'info' : 'triangle-alert');
  $('#penalty-confirm').innerHTML =
    k === 'ban'
      ? field('check', 'Saisis « ' + txt(nameOf(id)) + ' » pour confirmer', '', 'Pseudo exact')
      : '';
  const ok = f.querySelector('[type=submit]');
  ok.className = k === 'warn' ? 'primary' : 'destructive';
  ok.textContent = { warn: 'Avertir', suspend: 'Suspendre', ban: 'Bannir' }[k] + ' · ' + nameOf(id);
}
function issueCard(k, id) {
  const r = get(k, id);
  if (!r || !visible(r.g) || !pageOK(k)) return;
  const rep = k === 'reports',
    u = r.p || r.by;
  const base = `<div class="space"><b>${txt(gameOf(r.g))} · ${txt(r.id)}</b>${stamp(r.at)}</div>
 <div class="identity">${userLink(u, rep ? 'Joueur signalé' : 'Auteur du retour')}${priority(r.priority)}</div>
 <p class="prose">${txt(r.body)}</p>${rep ? '<small>Signalé par ' + txt(nameOf(r.by)) + '</small>' : ''}`;
  if (!peut(k, r.g))
    return modal(
      r.reason,
      base +
        `<div class="space">${statusTag(r.status)}${txt(r.assigned ? nameOf(r.assigned) : 'Non attribué')}</div>${r.note ? '<p class="prose">' + txt(r.note) + '</p>' : ''}` +
        previewNote()
    );
  const list = db.staff.filter((s) => has(s, k, r.g));
  form(
    r.reason,
    k,
    id,
    base +
      `<div class="duo">${select('status', 'Suivi', statuses(['open', 'doing', 'closed', ...(rep ? ['dismissed'] : [])]), r.status)}
 ${select('priority', 'Priorité', Object.entries(levels), r.priority)}</div>
 ${select('assigned', 'Attribuer à', [['', 'Non attribué'], ...list.map((s) => [s.id, nameOf(s.id) + ' · ' + role(s.role).name])], r.assigned)}
 ${area('note', 'Note interne', r.note)}
 ${rep ? (db.sanctions.some((s) => s.report === id) ? rowAct('sanction-card', 'Voir la mesure liée', 'gavel', db.sanctions.find((s) => s.report === id).id) : staff(u) ? hint('Compte du staff protégé.') : !mesures().length ? '' : btn('sanction', 'Prendre une mesure', 'gavel', 'secondary', u, 'data-report="' + id + '"')) : ''}`,
    'Enregistrer',
    false,
    'large'
  );
}
function moderationAction(a, id, el) {
  switch (a) {
    case 'player':
      playerCard(id);
      break;
    case 'sanction-card':
      sanctionCard(id);
      break;
    case 'new-sanction':
      form(
        'Nouvelle sanction',
        'choose-target',
        '',
        pickUser(
          db.players.filter((p) => !staff(p.id)),
          'Joueur concerné'
        ) + hint('Les comptes du staff sont protégés.'),
        'Continuer'
      );
      break;
    case 'sanction':
      measureForm(id, el.dataset.report);
      break;
    case 'lift': {
      const s = get('sanctions', id);
      confirmOp(
        'Lever la mesure ?',
        'lift',
        id,
        nameOf(s.p) + ' · ' + penalties[s.type] + ' · ' + gameOf(s.scope) + '. L’historique sera conservé.',
        'Confirmer la levée',
        field('reason', 'Motif de la levée')
      );
      break;
    }
    case 'issue':
      issueCard(el.dataset.type, id);
      break;
    case 'create-issue': {
      const rep = id === 'reports';
      form(
        rep ? 'Nouveau signalement' : 'Nouveau retour',
        'create-issue',
        id,
        pickUser(db.players, rep ? 'Joueur signalé' : 'Auteur') +
          `<div class="duo">${select('game', 'Jeu', gameOptions(), selected().id)}${select('priority', 'Priorité', Object.entries(levels), 'mid')}</div>` +
          field('reason', rep ? 'Motif' : 'Titre') +
          area('body', 'Description', '', true),
        rep ? 'Signaler' : 'Créer le retour',
        false,
        'large'
      );
      break;
    }
    default:
      return false;
  }
  return true;
}

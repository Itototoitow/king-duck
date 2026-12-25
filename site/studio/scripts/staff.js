'use strict';
function staffRows() {
  const people = db.staff.filter(
    (s) =>
      (!tab || s.status === tab) &&
      (!filter || s.role === filter) &&
      matches(nameOf(s.id), s.id, role(s.role).name, scopeText(s))
  );
  return table(['Membre', 'Rôle', 'Jeux autorisés', 'Statut', 'Depuis', ''], people, (s) => [
    `<button type="button" class="text-btn" ${attr('staff-card', s.id)}>${person(s.id, s.id, 42)}</button>`,
    `<span class="role-title">${ic(s.role === 'owner' ? 'crown' : 'shield', 17)}${txt(role(s.role).name)}</span>`,
    txt(scopeText(s)),
    statusTag(s.status),
    stamp(s.at, false),
    ib('staff-card', 'ellipsis', 'Gérer ' + nameOf(s.id), s.id),
  ]);
}
function staffView() {
  return (
    header('Staff', btn('add-staff', 'Ajouter au staff', 'user-plus', 'primary')) +
    tabs([
      ['', 'Tous', db.staff.length],
      ...['active', 'pending', 'pause'].map((k, i) => [
        k,
        ['Actifs', 'Invitations', 'En pause'][i],
        db.staff.filter((s) => s.status === k).length,
      ]),
    ]) +
    tools(
      'Rechercher un membre',
      [['', 'Tous les rôles'], ...db.roles.map((r) => [r.id, r.name])],
      link('roles', 'Gérer les rôles')
    ) +
    '<div id="results">' +
    staffRows() +
    '</div>'
  );
}
function roleList() {
  return (
    header('Rôles et accès', btn('create-role', 'Créer un rôle', 'plus', 'primary')) +
    `<div class="role-list">${db.roles
      .map((r) => {
        const n = db.staff.filter((s) => s.role === r.id).length;
        return `<button class="role-line" ${attr('role-card', r.id)}><span class="role-ic">${ic(r.id === 'owner' ? 'crown' : 'shield-check', 24)}</span><span class="grow"><b>${txt(r.name)}</b><small>${r.id === 'owner' ? 'Tous les droits, y compris le staff et les rôles' : r.rights.map((k) => rights[k]).join(' · ')}</small></span><span>${n} membre${n !== 1 ? 's' : ''}</span>${ic('chevron-right')}</button>`;
      })
      .join(
        ''
      )}</div>${hint('La gestion du staff, des rôles et des paramètres est réservée au propriétaire. Les autres rôles sont limités aux jeux sélectionnés.')}`
  );
}
function rightsSummary(r, scope = '*') {
  return `<div class="rights-summary">${(r.id === 'owner' ? ['Accès complet au studio'] : r.rights.filter((k) => scope === '*' || k !== 'global').map((k) => rights[k])).map((t) => `<span>${ic('check', 15)}${txt(t)}</span>`).join('')}</div>`;
}
function staffForm(id = '', preset = '') {
  const s = staff(id);
  if (s?.role === 'owner') return;
  const eligible = db.players.filter((p) => !staff(p.id) && eligibleStaff(p.id));
  if (!s && !eligible.length)
    return modal(
      'Ajouter au staff',
      empty('Aucun joueur disponible', 'Les joueurs éligibles font déjà partie de l’équipe.')
    );
  const list = db.roles.filter((r) => r.id !== 'owner');
  const activeRole = s?.role || (role('mod') ? 'mod' : list[0]?.id);
  if (!activeRole)
    return modal('Ajouter au staff', hint('Commence par créer un rôle dans Rôles et accès.'));
  const scope = s?.scope || [selected().id],
    roleChoices = list.map((r) => [r.id, r.name]);
  form(
    s ? 'Modifier les accès' : 'Ajouter au staff',
    'save-staff',
    id,
    `${s ? person(id, id, 46) : pickUser(eligible, 'Compte King Duck')}
 ${select('role', 'Rôle', roleChoices, activeRole)}
 <div id="role-summary">${rightsSummary(role(activeRole), scope)}</div>
 ${select(
   'scope',
   'Périmètre',
   [
     ['chosen', 'Certains jeux'],
     ['*', 'Tous les jeux, actuels et futurs'],
   ],
   scope === '*' ? '*' : 'chosen'
 )}
 <div id="game-picks" class="choices" ${scope === '*' ? 'hidden' : ''}>${db.games.map((g) => `<label class="choice"><input type="checkbox" name="scopes" value="${g.id}" ${scope !== '*' && scope.includes(g.id) ? 'checked' : ''}>${txt(g.name)}</label>`).join('')}</div>
 ${hint((s ? '' : 'Le joueur verra l’invitation dans son compte et devra l’accepter. ') + 'La double authentification est obligatoire pour ouvrir l’espace staff.')}`,
    s ? 'Enregistrer' : 'Envoyer l’invitation',
    false,
    'large'
  );
  if (preset) box.querySelector('[name=player]').value = preset;
}
function staffCard(id) {
  const s = staff(id);
  if (!s) return;
  const ownerUser = s.role === 'owner';
  const actions = !isOwner()
    ? ''
    : ownerUser
    ? hint('Compte propriétaire. Ce rôle ne peut pas être retiré.', 'lock')
    : `<div class="menu-list">
 ${s.status === 'active' ? rowAct('preview', 'Voir la console avec ces droits', 'eye', id) : ''}
 ${rowAct('edit-staff', 'Modifier le rôle ou les jeux', 'sliders-horizontal', id)}
 ${s.status === 'pending' ? '' : s.status === 'active' ? rowAct('pause-staff', 'Mettre les accès en pause', 'circle-pause', id) : rowAct('resume-staff', 'Rétablir les accès', 'circle-play', id)}
 ${rowAct('remove-staff', s.status === 'pending' ? 'Annuler l’invitation' : 'Retirer du staff', 'user-minus', id, '', true)}</div>`;
  modal(
    'Fiche du staff',
    `<div class="identity">${person(id, role(s.role).name, 50)}${statusTag(s.status)}</div>
 <div class="detail">${ic('gamepad-2')}${txt(scopeText(s))}</div>${rightsSummary(role(s.role), s.scope)}${actions}`
  );
}
function roleForm(id) {
  const r = role(id);
  if (r?.id === 'owner')
    return modal(
      r.name,
      hint(
        'Le propriétaire contrôle l’ensemble de la console. Ce rôle unique ne peut pas être attribué à un autre compte.',
        'crown'
      )
    );
  form(
    r ? 'Modifier le rôle' : 'Créer un rôle',
    'save-role',
    id,
    field('name', 'Nom du rôle', r?.name, 'Ex. Support', 'required maxlength="32"') +
      `<fieldset><legend>Autorisations</legend><div class="choices two">${Object.entries(rights)
        .map(
          ([v, t]) =>
            `<label class="choice"><input type="checkbox" name="rights" value="${v}" ${r?.rights.includes(v) ? 'checked' : ''}>${txt(t)}</label>`
        )
        .join('')}</div></fieldset>` +
      hint(
        'Les tests bêta et les mesures de modération incluent automatiquement le droit de consulter les joueurs.'
      ) +
      (r
        ? hint('Les changements concernent tous les membres de ce rôle.') +
          btn('delete-role', 'Supprimer ce rôle', 'trash-2', 'link-btn danger-text', id)
        : ''),
    r ? 'Enregistrer' : 'Créer le rôle',
    false,
    'large'
  );
}
function staffAction(action, id) {
  const s = staff(id);
  switch (action) {
    case 'staff-card':
      staffCard(id);
      break;
    case 'add-staff':
      staffForm('', id);
      break;
    case 'edit-staff':
      staffForm(id);
      break;
    case 'preview':
      if (s?.status !== 'active' || s.role === 'owner') return;
      preview = id;
      gameId = selected()?.id || '';
      box.close();
      go('accueil');
      break;
    case 'pause-staff':
    case 'resume-staff':
    case 'remove-staff': {
      const t = {
        'pause-staff': 'Suspendre les accès',
        'resume-staff': 'Rétablir les accès',
        'remove-staff': s.status === 'pending' ? 'Annuler l’invitation' : 'Retirer du staff',
      }[action];
      confirmOp(
        t + ' ?',
        action,
        id,
        nameOf(id) +
          ' · ' +
          scopeText(s) +
          '. Seuls les droits du staff sont concernés. Le compte joueur reste inchangé.',
        t,
        '',
        action === 'remove-staff'
      );
      break;
    }
    case 'role-card':
    case 'create-role':
      roleForm(id);
      break;
    case 'delete-role':
      if (db.staff.some((m) => m.role === id))
        modal(
          'Rôle utilisé',
          hint('Réattribue les membres et les invitations de ce rôle avant de le supprimer.')
        );
      else confirmOp('Supprimer ce rôle ?', 'delete-role', id, role(id).name, 'Supprimer', '', true);
      break;
    default:
      return false;
  }
  return true;
}

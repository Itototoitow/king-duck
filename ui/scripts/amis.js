'use strict';
/* Les identifiants de membres ne sont jamais des adresses e-mail. */
const member = (id) => E.personnes.find((v) => v.id === id);
const matchName = (s) =>
  s
    .trim()
    .replace(/^@/, '')
    .toLocaleLowerCase('fr')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
const inGroup = (group, id) => state.social[group].includes(id);
const isPresent = (p) => p && p.statut !== 'absent';
const unavailable = () => offline() || state.social.panne;
const hasMember = () => state.membre && !state.membre.invite;
const onlineCount = () => state.social.amis.filter((id) => isPresent(member(id))).length;
const who = (p) => 'data-id="' + p.id + '"';
let friendTab = params.get('onglet') === 'demandes' ? 'demandes' : 'tous',
  friendFilter = '';
function resetFriendsView() {
  friendFilter = '';
  friendTab = 'tous';
}
function onlineLabel() {
  if (!hasMember()) return 'Se connecter';
  if (offline()) return 'Hors ligne';
  if (state.social.panne) return 'Service indisponible';
  if (!state.social.amis.length) return 'Ajouter un ami';
  const n = onlineCount();
  return n === 0 ? E.statutAmis : n + ' ami' + (n > 1 ? 's' : '') + ' en ligne';
}
function incomingNotice() {
  const n = state.social.recu.length;
  if (!hasMember() || !n || unavailable() || !prefs.demandes) return '';
  return `<a class="invite-notice" href="${href('amis')}?onglet=demandes">${icon('addperson')} ${n} demande${n === 1 ? '' : 's'} d’ami en attente ${icon('next')}</a>`;
}
function friendsSearch(needle) {
  if (!hasMember() || unavailable() || needle.length < 2) return '';
  const people = state.social.amis.map(member).filter((p) => matchName(p.pseudo).includes(needle));
  return people.length
    ? '<h3>Amis</h3>' +
        people
          .map((p) =>
            btn(
              'carte-ami',
              portrait(p.avatar, p.statut) +
                esc(p.pseudo) +
                '<small>' +
                E.statuts[p.statut] +
                '</small>' +
                icon('next', 16),
              'lookup-row menu-item',
              who(p)
            )
          )
          .join('')
    : '';
}
function friendIdentity(p, caption = '', withStatus = false) {
  return `${portrait(p.avatar, withStatus ? p.statut : '')}<span class="person-name"><strong>${esc(p.pseudo)}${inGroup('epingles', p.id) ? icon('star', 15, true) : ''}</strong>${caption ? `<small>${caption}</small>` : ''}</span>`;
}
function statusText(p) {
  return p.statut === 'jeu' ? `En jeu <b>·</b> ${esc(byId(p.jeu)?.titre || 'KING DUCK')}` : E.statuts[p.statut];
}
function personButton(p, caption, withStatus = false) {
  return btn(
    'carte-ami',
    friendIdentity(p, caption, withStatus),
    'friend-person',
    who(p) + ' aria-haspopup="dialog"'
  );
}
const moreFor = (p) =>
  ib('options-ami', 'more', 'Options de ' + p.pseudo, who(p) + ' aria-haspopup="dialog"');
const memberURL = (p) => href('profil') + '?id=' + encodeURIComponent(p.id);
function friendLine(p) {
  const picture =
    p.statut === 'jeu'
      ? `<a class="playing" href="${href('jeu', byId(p.jeu))}" ${label('Voir ' + byId(p.jeu).titre)}>${art(byId(p.jeu).visuel)}</a>`
      : '';
  return `<li class="friend-row" data-person="${p.id}"><a class="friend-person" href="${memberURL(p)}" aria-label="Voir le profil de ${esc(p.pseudo)}">${friendIdentity(p, statusText(p), true)}</a>${picture}${moreFor(p)}</li>`;
}
function incomingButtons(p, compact = false) {
  const button = (act, ic, txt) =>
    compact
      ? ib(act, ic, txt + ' · ' + p.pseudo, who(p))
      : btn(act, txt, (act === 'accepter' ? 'accept' : 'decline') + ' short-btn', who(p));
  return `<div class="friend-ops">${button('accepter', 'check', 'Accepter')}${button('refuser', 'close', 'Refuser')}</div>`;
}
function invitationRow(p, type, compact = false) {
  const caption = compact ? '' : { recu: 'Demande reçue', envoye: 'En attente', bloques: 'Bloqué' }[type];
  const button =
    type === 'recu'
      ? incomingButtons(p, compact)
      : type === 'envoye'
        ? btn('annuler-demande', 'Annuler la demande', 'short-btn', who(p))
        : btn('debloquer', 'Débloquer', 'short-btn', who(p));
  return `<li class="friend-row ${compact ? 'mini-row' : ''}" data-person="${p.id}">${personButton(p, caption)}${button}${compact || type === 'bloques' ? '' : moreFor(p)}</li>`;
}
function selfCard() {
  const me = state.membre;
  return `<div class="self-card">
 <div class="profile-sky" data-scenery="${esc(state.vitrine.banniere)}"></div>
 <div class="me-preview"><a href="${href('profil')}" aria-label="Mon profil">${portrait(me.avatar, me.statut)}</a>
 <div class="member-title"><h2><a href="${href('profil')}">${esc(me.pseudo)}</a></h2>${ib('copier-pseudo', 'copy', 'Copier mon pseudo')}</div>
 ${btn('presence', `<i class="presence ${me.statut}"></i> ${E.statuts[me.statut]} ${icon('down', 16)}`, 'change-presence', 'aria-haspopup="dialog" ' + label('Mon statut · ' + E.statuts[me.statut]))}</div>
 </div>`;
}
function sidebar() {
  const waiting = state.social.recu.map(member);
  return `<aside class="friends-aside" aria-label="Ma présence et mes demandes">${selfCard()}
 ${
   friendTab !== 'demandes' && waiting.length
     ? `<div class="requests-mini"><div class="space"><h2>Demandes reçues</h2>${btn('onglet-amis', 'Voir tout ' + icon('next', 15), 'link', 'data-val="demandes"')}</div>
 <ul>${waiting
   .slice(0, 3)
   .map((p) => invitationRow(p, 'recu', true))
   .join('')}</ul></div>`
     : `<p class="visibility">${icon(state.membre.statut === 'invisible' ? 'hide' : 'lock', 18)}${state.membre.statut === 'invisible' ? 'Tu apparais hors ligne pour tes amis.' : profileAdvice()}</p>`
 }
 </aside>`;
}
function socialEmpty(title, body, button = '') {
  return `<div class="social-empty">${duck('', true)}<h2>${title}</h2><p>${body}</p>${button}</div>`;
}
function friendsResults() {
  const s = state.social,
    needle = matchName(friendFilter);
  const matches = (ids) => ids.map(member).filter((p) => matchName(p.pseudo).includes(needle));
  let result = '';
  if (friendTab === 'demandes') {
    for (const [which, title] of [
      ['recu', 'Reçues'],
      ['envoye', 'Envoyées'],
    ]) {
      const list = matches(s[which]);
      if (list.length)
        result += `<h2 class="request-group">${title} <small>${list.length}</small></h2><ul>${list.map((p) => invitationRow(p, which)).join('')}</ul>`;
    }
  } else if (friendTab === 'bloques') {
    const list = matches(s.bloques);
    if (list.length) result = '<ul>' + list.map((p) => invitationRow(p, 'bloques')).join('') + '</ul>';
  } else {
    const list = matches(s.amis).filter((p) => friendTab === 'tous' || isPresent(p));
    const order = (p) =>
      inGroup('epingles', p.id) ? -1 : ['jeu', 'dispo', 'occupe', 'absent'].indexOf(p.statut);
    list.sort((a, b) => order(a) - order(b) || a.pseudo.localeCompare(b.pseudo, 'fr'));
    if (list.length) result = `<ul>${list.map(friendLine).join('')}</ul>`;
  }
  if (result) return result;
  if (needle)
    return socialEmpty(
      'Aucun résultat',
      'Vérifie le pseudo ou efface ta recherche.',
      btn('effacer-amis', 'Effacer la recherche', 'secondary compact')
    );
  const messages = {
    tous: ['Ta liste d’amis est vide', 'Ajoute un ami avec son pseudo KING DUCK.'],
    ligne: ['Personne en ligne', 'Tes amis apparaîtront ici dès leur retour.'],
    demandes: ['Aucune demande en attente', 'Tes demandes reçues et envoyées apparaîtront ici.'],
    bloques: ['Aucun membre bloqué', 'Les membres bloqués ne peuvent plus te demander en ami.'],
  };
  return socialEmpty(...messages[friendTab]);
}
function friendsPage() {
  const me = state.membre,
    s = state.social;
  let problem = '';
  if (me.invite)
    problem = socialEmpty(
      'Retrouve tes amis',
      'Connecte-toi à KING DUCK pour ajouter des amis.',
      btn('sortir', 'Se connecter', 'primary')
    );
  else if (offline()) problem = socialEmpty('Tu es hors ligne', 'Reconnecte-toi pour gérer tes amis.');
  else if (s.panne)
    problem = socialEmpty(
      'Les amis sont indisponibles',
      'La liste est conservée. Réessaie dans un instant.',
      btn('retenter-amis', 'Réessayer', 'primary')
    );
  const groups = [
    ['tous', 'Tous les amis <span>' + s.amis.length + '</span>'],
    ['ligne', 'En ligne <span>' + onlineCount() + '</span>'],
    [
      'demandes',
      'Demandes' + (s.recu.length ? ' <span class="attention">' + s.recu.length + '</span>' : ''),
    ],
    ['bloques', 'Bloqués'],
  ];
  return `<div class="friends-page page-inner"><div class="friends-head"><h1>Amis</h1>
 ${problem ? '' : btn('ajouter-ami', icon('addperson', 21) + ' Ajouter un ami', 'primary add-friend', 'aria-haspopup="dialog"')}</div>
 ${
   problem ||
   `<div class="social-grid">
 <section class="network" aria-label="Mes amis">
 <div class="friends-controls">${tabs(groups, friendTab, 'onglet-amis')}<label class="find-friends">${icon('search', 18)}<input type="search" aria-label="Rechercher dans cette liste" placeholder="Rechercher" id="filtre-amis" autocomplete="off" value="${esc(friendFilter)}"></label></div>
 <div id="liste-amis" aria-live="polite">${friendsResults()}</div></section>${sidebar()}</div>`
 }</div>`;
}
function actionFor(p) {
  if (inGroup('amis', p.id)) return '<span class="relation">' + icon('ok', 18) + ' Déjà ami</span>';
  if (inGroup('recu', p.id)) return incomingButtons(p, true);
  if (inGroup('envoye', p.id))
    return btn(
      'annuler-demande',
      icon('clock', 16) + ' Annuler',
      'short-btn',
      who(p) + ' ' + label('Annuler la demande à ' + p.pseudo)
    );
  if (inGroup('bloques', p.id)) return btn('debloquer', 'Débloquer', 'short-btn', who(p));
  return btn(
    'envoyer-demande',
    icon('addperson', 18) + ' Ajouter',
    'short-btn',
    who(p) + ' ' + label('Ajouter ' + p.pseudo)
  );
}
let finderTimer;
async function drawFinder() {
  const input = $('#pseudo-ami'), box = $('#recherche-amis'); if (!input) return; const q = matchName(input.value);
  if (q === matchName(state.membre.pseudo)) return void (box.innerHTML = '<p>C’est ton propre pseudo. Essaie celui d’un ami.</p>');
  if (q.length < 3) return void (box.innerHTML = '<p>' + (q ? 'Continue, il faut au moins trois lettres.' : 'Tape le début de son pseudo.') + '</p>');
  const r = await appelKD('amis.chercher', input.value.trim().replace(/^@/, '')); if (!$('#pseudo-ami') || matchName($('#pseudo-ami').value) !== q) return;
  if (!r.ok) return void (box.innerHTML = '<p>' + esc(r.texte) + '</p>');
  for (const p of r.valeur) if (!member(p.id)) E.personnes.push({ statut: 'absent', ...p });
  box.innerHTML = r.valeur.length ? '<h3>Résultats</h3><ul>' + r.valeur.map((x) => member(x.id)).map((p) => `<li class="friend-row">${personButton(p, '')}${actionFor(p)}</li>`).join('') + '</ul>' : '<p>Aucun membre trouvé. Vérifie le pseudo.</p>';
}
function addFriend() {
  openDialog(
    'Ajouter un ami',
    `<p>Recherche son pseudo KING DUCK.</p><label class="omni">${icon('search')}<input type="search" spellcheck="false" id="pseudo-ami" placeholder="Pseudo du joueur" aria-label="Rechercher un pseudo" autocomplete="off" autofocus></label>
 <div id="recherche-amis" aria-live="polite"></div><div class="share-name"><span>Ton pseudo</span>${btn('copier-pseudo', esc(state.membre.pseudo) + ' ' + icon('copy', 17), 'link', label('Copier mon pseudo'))}</div>`,
    'finder'
  );
  drawFinder();
}
function friendMenu(p, ev, trigger) {
  const actions = [['carte-ami', 'user', 'Voir la fiche']];
  if (inGroup('amis', p.id)) {
    actions.push(
      ['epingler', 'star', inGroup('epingles', p.id) ? 'Désépingler' : 'Épingler en haut'],
      ['retirer', 'trash', 'Retirer des amis']
    );
  }
  actions.push(['signaler', 'flag', 'Signaler'], ['bloquer', 'block', 'Bloquer']);
  openDialog(
    p.pseudo,
    `<div class="menu">${actions.map(([key, i, t]) => btn(key, icon(i) + t, 'menu-item', who(p))).join('')}</div>`,
    'context-menu'
  );
  placeMenu(ev, trigger);
}
function memberCard(p) {
  const friend = inGroup('amis', p.id);
  openDialog(
    'Fiche du membre',
    `<div class="friend-bio">${portrait(p.avatar, friend ? p.statut : '')}<h2>${esc(p.pseudo)}</h2><p>${friend ? statusText(p) : inGroup('bloques', p.id) ? 'Membre bloqué' : 'Membre KING DUCK'}</p>
 ${friend ? btn('epingler', icon('star', 17) + (inGroup('epingles', p.id) ? ' Désépingler' : ' Épingler en haut'), 'short-btn', who(p)) : actionFor(p)}</div>
 <div class="detail-controls">
 ${inGroup('bloques', p.id) ? '' : `<a class="menu-item" href="${memberURL(p)}">${icon('user', 18)} Voir le profil</a>`}
 ${friend ? btn('retirer', icon('trash', 18) + ' Retirer des amis', 'menu-item', who(p)) : ''}
 ${btn('signaler', icon('flag', 18) + ' Signaler', 'menu-item', who(p))}
 ${!inGroup('bloques', p.id) ? btn('bloquer', icon('block', 18) + ' Bloquer', 'menu-item', who(p)) : ''}
 </div>`,
    'member-modal'
  );
}

function presencePanel(account = false) {
  const me = state.membre;
  const list =
    hasMember() && !offline()
      ? ['dispo', 'occupe', 'invisible']
          .map((k) =>
            btn(
              'statut',
              `<i class="presence ${k}"></i> ${E.statuts[k]} ${me.statut === k ? icon('check', 18) : ''}`,
              'menu-item',
              'data-val="' + k + '" aria-pressed="' + (me.statut === k) + '"'
            )
          )
          .join('')
      : '';
  openDialog(
    account ? 'Mon compte' : 'Ma présence',
    `<div class="my-id">${friendIdentity(me, offline() ? 'Hors ligne' : me.invite ? 'Sans compte' : profileLabel())}</div>
 ${list ? `<div class="menu">${list}</div><small>En mode invisible, tes amis te voient hors ligne.</small>` : ''}
 ${account ? `<div class="detail-controls">${hasMember() ? `<a class="menu-item" href="${href('profil')}">${icon('user')} Mon profil</a>` : ''}<a class="menu-item" href="${settingsURL('compte')}">${icon('gear')} Paramètres</a>${hasMember() ? btn('mon-avatar', icon('user') + ' Changer d’avatar', 'menu-item') : ''}<a class="menu-item" href="${href('amis')}">${icon('people')} Amis</a>${btn('sortir', icon('exit') + (hasMember() ? ' Se déconnecter' : ' Se connecter'), 'menu-item')}</div>` : ''}`,
    'member-modal'
  );
}
function pickAvatar() {
  openDialog(
    'Changer d’avatar',
    `<div class="portrait-grid">${E.compte.avatars.map((txt, i) => btn('avatar-compte', portrait(i) + '<span>' + txt + '</span>', 'pick-face', 'aria-pressed="' + (state.membre.avatar === i) + '" data-val="' + i + '"')).join('')}</div>`,
    'member-modal'
  );
}
function confirmSocial(act, p) {
  const [verb, description] = {
    retirer: [
      'Retirer',
      'Ce membre quittera ta liste d’amis. Tu pourras lui envoyer une nouvelle demande.',
    ],
    bloquer: [
      'Bloquer',
      'Ce membre sera retiré de ta liste et ne pourra plus te demander en ami. Ses demandes en cours seront annulées.',
    ],
    debloquer: [
      'Débloquer',
      'Ce membre pourra de nouveau t’envoyer une demande. Il ne sera pas ajouté automatiquement à tes amis.',
    ],
  }[act];
  openDialog(
    verb + ' ' + p.pseudo + ' ?',
    `<p>${description}</p><div class="form-actions">${btn('fermer', 'Annuler', 'secondary')}${btn('confirmer-' + act, verb, 'primary', who(p))}</div>`,
    'member-modal'
  );
}
function reportPanel(p) {
  openDialog(
    'Signaler ' + p.pseudo,
    `<p>Ton signalement sera lu par l’équipe KING DUCK. Le membre ne saura pas que ça vient de toi.</p>
 <form id="signalement" ${who(p)}><label>Motif<select name="motif" required><option value="">Choisir un motif</option>${E.motifs.map((m) => `<option>${esc(m)}</option>`).join('')}</select></label>
 <label>Précisions facultatives<textarea rows="3" maxlength="400" name="detail" placeholder="Sans information personnelle"></textarea></label>
 <label class="check"><input type="checkbox" name="bloquer">Bloquer aussi ce membre</label>
 <div class="form-actions">${btn('fermer', 'Annuler', 'secondary')}<button class="primary" type="submit">Signaler</button></div></form>`,
    'member-modal'
  );
}
function storeSocial(message) { if (dialog.open) dialog.close(); save(); render(); notify(message); }
// Le serveur décide, l'écran suit. Les données à jour arrivent avant la réponse.
async function agirKD(methode, args, message) { const r = await appelKD(methode, ...args); if (!r.ok) { notify(r.texte); return false; } if (dialog.open) dialog.close(); render(); if (message) notify(message); return true; }
async function sendInvite(p, el) {
  el.disabled = true; el.setAttribute('aria-busy', 'true'); el.innerHTML = '<span class="spinner"></span> Envoi…'; const r = await appelKD('amis.demander', p.id);
  if (!r.ok) { notify(r.texte); if ($('#pseudo-ami')) drawFinder(); return; } render(); if (r.valeur === 'ami') { if (dialog.open) dialog.close(); return notify(p.pseudo + ' fait maintenant partie de tes amis.'); }
  openDialog('Demande envoyée', `<div class="friend-bio">${portrait(p.avatar)}<h2>${esc(p.pseudo)}</h2><p>En attente d’acceptation. Retrouve cette invitation dans Amis → Demandes → Envoyées.</p></div>
  <div class="form-actions">${btn('fermer', 'Fermer', 'secondary')}${page === 'amis' ? btn('onglet-amis', 'Voir mes demandes', 'primary', 'data-val="demandes"') : `<a class="primary" href="${href('amis')}?onglet=demandes">Voir mes demandes</a>`}</div>`, 'member-modal');
}
async function copyName(el) {
  const pseudo = state.membre.pseudo;
  try {
    await navigator.clipboard.writeText(pseudo);
    const old = el.innerHTML;
    el.innerHTML = icon('check', 18) + '<span class="sr">Copié</span>';
    notify('Pseudo copié.');
    setTimeout(() => {
      if (el.isConnected) el.innerHTML = old;
    }, 1600);
  } catch {
    openDialog(
      'Copier mon pseudo',
      `<p>Sélectionne ton pseudo et utilise Ctrl + C.</p><input class="manual-copy" readonly value="${esc(pseudo)}" aria-label="Ton pseudo">`,
      'member-modal'
    );
    $('.manual-copy').select();
  }
}
async function logout(partout = false) { await appelKD('compte.deconnexion', partout); try { sessionStorage.removeItem(key); } catch {} location.replace(href('connexion')); }
function friendAction(action, id, val, ev, el) {
  const p = member(id);
  switch (action) {
    case 'mon-compte':
      presencePanel(true);
      break;
    case 'mon-avatar':
      pickAvatar();
      break;
    case 'avatar-compte':
      agirKD('compte.profil', [{ avatar: Number(val) }], 'Avatar modifié.');
      break;
    case 'sortir':
      logout();
      break;
    case 'copier-pseudo':
      copyName(el);
      break;
    case 'presence':
      presencePanel();
      break;
    case 'statut':
      agirKD('compte.profil', [{ statut: val }], 'Statut modifié. ' + E.statuts[val] + '.');
      break;
    case 'onglet-amis':
      dialog.close();
      friendTab = val;
      friendFilter = '';
      render();
      $('.friends-controls [aria-pressed=true]')?.focus({ preventScroll: true });
      break;
    case 'effacer-amis':
      friendFilter = '';
      render();
      $('#filtre-amis')?.focus();
      break;
    case 'retenter-amis':
      agirKD('amis.sync', [], '');
      break;
    case 'ajouter-ami':
      addFriend();
      break;
    case 'carte-ami':
      memberCard(p);
      break;
    case 'options-ami':
      friendMenu(p, ev, el);
      break;
    case 'envoyer-demande':
      sendInvite(p, el);
      break;
    case 'annuler-demande':
      agirKD('amis.retirer', [id], 'Demande annulée.');
      break;
    case 'accepter':
      agirKD('amis.repondre', [id, true], p.pseudo + ' fait maintenant partie de tes amis.');
      break;
    case 'refuser':
      agirKD('amis.repondre', [id, false], 'Demande refusée.');
      break;
    case 'epingler': {
      const oui = !inGroup('epingles', id);
      agirKD('amis.epingler', [id, oui], oui ? 'Ami épinglé en haut de ta liste.' : 'Ami désépinglé.');
      break;
    }
    case 'retirer':
    case 'bloquer':
    case 'debloquer':
      confirmSocial(action, p);
      break;
    case 'confirmer-retirer':
      agirKD('amis.retirer', [id], 'Membre retiré de ta liste.');
      break;
    case 'confirmer-bloquer':
      agirKD('amis.bloquer', [id, true], 'Membre bloqué.');
      break;
    case 'confirmer-debloquer':
      agirKD('amis.bloquer', [id, false], 'Membre débloqué.');
      break;
    case 'signaler':
      reportPanel(p);
      break;
    default:
      return false;
  }
  return true;
}
dialog.addEventListener('submit', (ev) => {
  const f = ev.target;
  if (f.id !== 'signalement') return;
  ev.preventDefault();
  const id = f.dataset.id;
  const bloque = f.elements.bloquer.checked; if (!f.elements.motif.value) return f.elements.motif.focus();
  appelKD('amis.signaler', id, f.elements.motif.value, f.elements.detail.value).then((r) => { if (!r.ok) return notify(r.texte); if (bloque) agirKD('amis.bloquer', [id, true], 'Signalement envoyé. Membre bloqué.'); else storeSocial('Signalement envoyé. Merci.'); });
});
document.addEventListener('input', (ev) => {
  if (ev.target.id === 'filtre-amis') {
    friendFilter = ev.target.value;
    $('#liste-amis').innerHTML = friendsResults();
  }
  if (ev.target.id === 'pseudo-ami') {
    clearTimeout(finderTimer);
    $('#recherche-amis').innerHTML = '<p class="looking"><span class="spinner"></span> Recherche…</p>';
    finderTimer = setTimeout(drawFinder, 350);
  }
});
function socialContext(ev) {
  if (dialog.open) return;
  const tile = ev.target.closest('[data-person]');
  const options = tile?.querySelector('[data-action=options-ami]');
  if (!options) return;
  ev.preventDefault();
  options.focus({ preventScroll: true });
  friendMenu(member(tile.dataset.person), ev, options);
}
document.addEventListener('contextmenu', socialContext);
document.addEventListener(
  'keydown',
  (ev) => {
    if (ev.target.id === 'pseudo-ami') {
      if (ev.key === 'Enter' || ev.key === 'ArrowDown') {
        ev.preventDefault();
        clearTimeout(finderTimer);
        const best = $('#recherche-amis .friend-row');
        (best?.querySelector('[data-action=envoyer-demande]') || best?.querySelector('button'))?.focus();
      } else if (ev.key === 'Escape') {
        ev.preventDefault();
        dialog.close();
      }
    }
    if ((ev.key === 'F10' && ev.shiftKey) || ev.key === 'ContextMenu') socialContext(ev);
  },
  true
);

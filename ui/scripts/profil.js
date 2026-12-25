'use strict';
/* La vitrine reçoit uniquement des champs de jeu autorisés. Un serveur réel devra
   produire la même projection AVANT envoi, selon l’identité du spectateur. */
const isOwnProfile = !params.has('id');
let profilDistant, profilePerson = isOwnProfile ? null : member(params.get('id'));
async function chargerProfil() {
  const r = await appelKD('amis.voir', params.get('id')); profilDistant = r.ok ? r.valeur : null;
  if (profilDistant && !member(profilDistant.id)) E.personnes.push({ statut: 'absent', id: profilDistant.id, pseudo: profilDistant.pseudo, avatar: profilDistant.avatar });
  profilePerson = profilDistant && member(profilDistant.id); render();
}
if (!isOwnProfile) chargerProfil();
const audienceLabels = { moi: 'Moi', ami: 'Ami', visiteur: 'Visiteur' };
let audience = isOwnProfile && Object.hasOwn(audienceLabels, params.get('vue')) ? params.get('vue') : 'moi';
let shownTitles = 4;
const activeProfile = () =>
  isOwnProfile ? audience : inGroup('amis', params.get('id')) ? 'ami' : 'visiteur';
const socialAllowed = (rule, role) =>
  role === 'moi' || rule === 'public' || (role === 'ami' && rule === 'amis');
const pfButton = (name, body, cls = '', attrs = '') =>
  `<button type="button" class="${cls}" data-pf="${name}" ${attrs}>${body}</button>`;
const profileTitles = () => games().filter((g) => hasPlayed(g) && !state.masques.includes(g.id));
const earnedMedals = () => E.vitrine.insignes.filter((m) => state.badges.includes(m.id));
function socialProjection() {
  const nomJeu = (id) => E.jeux.find((g) => g.id === id);
  if (!isOwnProfile) {
    const d = profilDistant; if (!d || unavailable()) return null;
    const v = { alias: d.pseudo, avatar: d.avatar, visible: d.visible, presence: d.presence }; if (!d.visible) return v;
    return { ...v, banniere: d.banniere, presentation: E.vitrine.phrases[d.phrase] || '', niveau: d.niveau, medaille: E.vitrine.insignes.find((m) => m.id === d.insigne),
      ...(d.titres ? { titres: d.titres.map((t) => ({ t, g: nomJeu(t.jeu) })).filter((x) => x.g).map(({ t, g }) => ({ id: g.id, nom: g.titre, genre: g.genre, visuel: g.visuel, mode: g.mode, ...(t.secondes != null ? { temps: E.duree(t.secondes) } : {}) })) } : {}) };
  }
  if (!hasMember()) return null;
  const role = activeProfile(), me = state.membre, acl = state.confidentialite, view = { alias: me.pseudo, avatar: me.avatar, visible: socialAllowed(acl.profil, role) };
  if (role !== 'visiteur') view.presence = offline() || (me.statut === 'invisible' && role !== 'moi') ? 'absent' : me.statut;
  if (!view.visible) return view;
  const jeuxVus = socialAllowed(acl.jeux, role), tempsVu = jeuxVus && socialAllowed(acl.temps, role);
  Object.assign(view, { banniere: state.vitrine.banniere, presentation: E.vitrine.phrases[state.vitrine.phrase] || '', niveau: state.vitrine.niveau });
  if (jeuxVus) view.titres = profileTitles().map((g) => ({ id: g.id, nom: g.titre, genre: g.genre, visuel: g.visuel, mode: g.mode, ...(tempsVu && g.suivi ? { temps: g.suivi } : {}) }));
  const m = earnedMedals().find((b) => b.id === state.vitrine.insigne); if (m && (!m.jeu || jeuxVus)) view.medaille = m;
  return view;
}
function profileBar() {
  if (!isOwnProfile)
    return `<div class="pf-toolbar"><a href="${href('amis')}" class="pf-back">${icon('back', 19)} Amis</a>${profilePerson && !unavailable() && !inGroup('bloques', profilePerson.id) ? btn('carte-ami', icon('more', 20) + ' Options', 'pf-neutral', who(profilePerson)) : ''}</div>`;
  const back =
    params.get('de') === 'confidentialite'
      ? `<a class="pf-back" href="${href('parametres')}#confidentialite">${icon('back', 18)} Confidentialité</a>`
      : '<h1>Mon profil</h1>';
  return `<div class="pf-toolbar">${back}<div class="pf-audience"><span>Voir en tant que</span><div role="group" aria-label="Voir mon profil en tant que">${Object.entries(
    audienceLabels
  )
    .map(([id, name]) => pfButton('vue', name, '', `data-view="${id}" aria-pressed="${id === audience}"`))
    .join('')}</div></div></div>`;
}
function profileTools() {
  if (isOwnProfile)
    return audience === 'moi'
      ? `<div class="pf-controls">${pfButton('prive', icon({ prive: 'lock', amis: 'people', public: 'world' }[state.confidentialite.profil], 18) + privacyNames[state.confidentialite.profil] + icon('down', 15), 'pf-scope', 'aria-haspopup="dialog" aria-label="Confidentialité du profil"')}${pfButton('editer', icon('pencil', 17) + ' Modifier le profil', 'primary', 'aria-haspopup="dialog"')}</div>`
      : '';
  if (inGroup('amis', profilePerson.id)) return '';
  return `<div class="pf-controls">${actionFor(profilePerson)}</div>`;
}
function insignia(mark) {
  return `<div class="pf-medal ${mark.couleur}" aria-hidden="true">
 <svg viewBox="0 0 160 160" fill="none">
 <defs>
 <linearGradient id="frame" x1="0" y1="0" x2="0.35" y2="1"><stop stop-color="#fff5ce"/><stop offset=".25" stop-color="#f8c46c"/><stop offset=".6" stop-color="#9f531a"/><stop offset=".86" stop-color="#ffc46a"/><stop offset="1" stop-color="#ffebae"/></linearGradient>
 <radialGradient id="amber"><stop stop-color="#935319"/><stop offset="1" stop-color="#3b200e"/></radialGradient>
 </defs>
 <path d="M56 96 36 144 54 138 63 152 81 110 98 152 107 138 125 144 104 96" fill="#c74c47" stroke="#542028" stroke-width="3"/>
 <path d="m52 112-9 23 12-4 6 9 10-25m18 0 10 25 6-9 12 4-9-23" stroke="#ffb88a" stroke-width="2"/>
 <path d="M80 5 103 18 128 23 133 46 146 70 133 94 128 117 103 122 80 135 57 122 32 117 27 94 14 70 27 46 32 23 57 18Z" fill="url(#frame)" stroke="#ffde8d" stroke-width="2"/>
 <circle cx="80" cy="70" r="51" fill="url(#amber)" stroke="#753f14" stroke-width="3"/>
 <circle cx="80" cy="70" r="46" stroke="url(#frame)" stroke-width="2" stroke-dasharray="1 3"/>
 <g stroke="#fff1bc" stroke-width="2.4" stroke-linecap="round" fill="none" stroke-linejoin="round" transform="translate(49 39) scale(2.57)"><path d="${traits[mark.icone]}"/></g>
 <path fill="#fff5d5" d="m132 13 3 10 10 3-10 3-3 10-3-10-10-3 10-3zM20 86l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>
 </svg></div>`;
}
function profileCollection(view, owner) {
  const card = view.medaille;
  const featured = card
    ? `<div class="pf-award">${insignia(card)}<div><strong>${esc(card.nom)}</strong><small>${esc(card.detail)}</small></div></div>`
    : `<div class="pf-placeholder">${icon('award', 26)} Aucun badge exposé</div>`;
  let list = '';
  if (view.titres?.length)
    list =
      view.titres
        .slice(0, shownTitles)
        .map((g) => {
          const url =
            href('jeu') +
            '?id=' +
            encodeURIComponent(g.id) +
            '&de=profil' +
            (isOwnProfile ? '' : '&membre=' + encodeURIComponent(profilePerson.id));
          return `<a class="pf-game" href="${url}">${art(g.visuel)}<span class="pf-game-title"><strong>${esc(g.nom)}</strong><small>${esc(g.genre)} · ${esc(g.mode)}</small></span>${g.temps ? `<span class="pf-time">${icon('clock', 16)}${esc(g.temps)}</span>` : ''}${icon('next', 20)}</a>`;
        })
        .join('') +
      (shownTitles < view.titres.length
        ? pfButton('plus', 'Afficher plus ' + icon('down', 16), 'pf-more')
        : '');
  else
    list = `<div class="pf-placeholder">${icon(view.titres ? 'gamepad' : 'lock', 26)}${view.titres ? (owner ? 'Aucun jeu joué à afficher.' : 'Aucun jeu à afficher.') : 'Jeux privés'}</div>`;
  return `<div class="pf-grid">
 <section><div class="pf-section-title"><h2>Jeux joués</h2>${owner ? `<a class="pf-go" href="${href('bibliotheque')}">Bibliothèque ${icon('next', 16)}</a>` : ''}</div>${list}</section>
 <section><div class="pf-section-title"><h2>Badge favori</h2>${owner ? pfButton('editer-badge', 'Changer ' + icon('next', 16), 'pf-go') : ''}</div>${featured}</section>
 </div>`;
}
function profilePage() {
  const view = socialProjection(),
    owner = isOwnProfile && audience === 'moi';
  if (!view && !isOwnProfile && profilDistant === undefined) return '<div class="page-inner pf-page"><p class="looking"><span class="spinner"></span> Chargement du profil…</p></div>';
  if (!view)
    return `<div class="page-inner pf-page">${socialEmpty('Profil indisponible', offline() ? 'Reconnecte-toi pour voir ce profil.' : 'Ce profil n’est pas accessible.', `<a href="${href('amis')}" class="secondary compact">Retour aux amis</a>`)}</div>`;
  document.title = (owner ? 'Mon profil' : view.alias) + ' · KING DUCK';
  return `<div class="page-inner pf-page">${profileBar()}
 <article id="pf-card" aria-label="Profil de ${esc(view.alias)}">
 <header class="pf-hero ${view.visible ? '' : 'pf-private'}" ${view.visible ? `data-scenery="${view.banniere}"` : ''}>
 <div class="pf-member">${portrait(view.avatar, view.presence)}<div>
 <div class="pf-alias"><h2>${esc(view.alias)}</h2>${view.visible ? `<span class="pf-level">${icon('crown', 16)} Niveau ${view.niveau}</span>` : ''}</div>
 ${view.presence ? `<span class="pf-presence"><i class="presence ${view.presence}"></i>${E.statuts[view.presence]}</span>` : ''}
 ${view.presentation ? `<p>${esc(view.presentation)}</p>` : ''}
 </div></div>${profileTools()}</header>
 ${view.visible ? profileCollection(view, owner) : `<div class="pf-locked">${icon('lock', 30)}<h2>Profil privé</h2><p>Seuls le pseudo et l’avatar sont visibles.</p></div>`}
 </article></div>`;
}
const fieldsEnd = () =>
  `<div class="form-actions">${btn('fermer', 'Annuler', 'secondary')}<button type="submit" class="primary">Enregistrer</button></div>`;
function editProfile(badgeOnly = false) {
  const me = state.membre,
    d = state.vitrine;
  const marks = [
    ...earnedMedals(),
    { id: 'aucun', nom: 'Ne pas afficher de badge', icone: 'hide' },
  ];
  const radio = (k, v, chosen, body, title) =>
    `<label class="pf-pick" title="${esc(title)}"><input type="radio" name="${k}" value="${v}" aria-label="${esc(title)}" ${chosen ? 'checked' : ''}>${body}</label>`;
  const wallpaper = Object.entries(E.decors)
    .map(([id, title]) =>
      radio('banniere', id, d.banniere === id, `<span data-scenery="${id}"></span>`, title)
    )
    .join('');
  const faces = E.compte.avatars
    .map((txt, i) => radio('avatar', i, me.avatar === i, portrait(i), txt))
    .join('');
  const medal = `<label>Badge favori<select name="insigne">${options(Object.fromEntries(marks.map((m) => [m.id, m.nom])), d.insigne)}</select></label>`;
  const edit = `<fieldset><legend>Bannière</legend><div class="pf-options pf-walls">${wallpaper}</div></fieldset>
 <fieldset><legend>Avatar</legend><div class="pf-options pf-faces">${faces}</div></fieldset>
 <label>Présentation<select name="phrase">${options(Object.fromEntries(E.vitrine.phrases.map((s, i) => [i, s || 'Aucune présentation'])), d.phrase)}</select></label>
 <small>Choisis une phrase sans coordonnées ni information personnelle.</small>`;
  openDialog(
    badgeOnly ? 'Badge favori' : 'Modifier le profil',
    `<form data-kd-form="profil">${badgeOnly ? '' : edit}${medal}${fieldsEnd()}</form>`,
    'pf-modal'
  );
  dialog.querySelector('input:checked, select')?.focus();
}
function editVisibility() {
  const acl = state.confidentialite;
  const scope = (k, title, limit) =>
    `<label>${title}<select name="${k}">${options(visibilityChoices(limit), acl[k])}</select></label>`;
  openDialog(
    'Confidentialité du profil',
    `<p>Ton pseudo et ton avatar restent visibles. Les coordonnées et les réglages du compte restent privés.</p>
 <form data-kd-form="visibilite">${scope('profil', 'Profil')}${scope('jeux', 'Jeux joués', acl.profil)}${scope('temps', 'Temps de jeu', acl.jeux)}
 <small>Les jeux masqués sont exclus. Les durées suivent au maximum la visibilité des jeux.</small>${fieldsEnd()}</form>`,
    'pf-modal'
  );
}
dialog.addEventListener('change', (ev) => {
  const f = ev.target.form;
  if (f?.dataset.kdForm !== 'visibilite') return;
  const acl = Object.fromEntries(new FormData(f));
  limitAudience(acl);
  f.elements.jeux.innerHTML = options(visibilityChoices(acl.profil), acl.jeux);
  f.elements.temps.innerHTML = options(visibilityChoices(acl.jeux), acl.temps);
});
dialog.addEventListener('submit', (ev) => {
  const f = ev.target;
  if (!f.dataset.kdForm || !isOwnProfile || audience !== 'moi') return;
  ev.preventDefault();
  const data = Object.fromEntries(new FormData(f));
  if (f.dataset.kdForm === 'profil') {
    const p = {}; if (data.banniere) p.banniere = data.banniere; if (data.avatar != null) p.avatar = Number(data.avatar); if (data.phrase != null) p.phrase = Number(data.phrase); if (data.insigne) p.insigne = data.insigne;
    agirKD('compte.profil', [p], 'Profil enregistré.');
  } else if (f.dataset.kdForm === 'visibilite') { limitAudience(data); agirKD('compte.profil', [{ vis_profil: data.profil, vis_jeux: data.jeux, vis_temps: data.temps }], 'Profil enregistré.'); }
});
main.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-pf]');
  if (!el) return;
  const key = el.dataset.pf;
  if (key === 'plus') {
    shownTitles += 6;
    const pos = $$('.pf-game').length;
    render();
    $$('.pf-game')[pos]?.focus();
    return;
  }
  if (!isOwnProfile) return;
  if (key === 'vue') {
    audience = el.dataset.view;
    shownTitles = 4;
    const u = new URL(location.href);
    if (audience === 'moi') u.searchParams.delete('vue');
    else u.searchParams.set('vue', audience);
    if (location.protocol !== 'file:') history.replaceState(null, '', u.href);
    render();
    $('[data-view="' + audience + '"]').focus({ preventScroll: true });
    return;
  }
  if (audience !== 'moi') return;
  if (key === 'editer' || key === 'editer-badge') editProfile(key === 'editer-badge');
  if (key === 'prive') editVisibility();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !dialog.open && !e.defaultPrevented) {
    if (params.get('de') === 'confidentialite') location.href = href('parametres') + '#confidentialite';
    else if (!isOwnProfile) location.href = href('amis');
    else if (audience !== 'moi') $('[data-view=moi]')?.click();
  }
});

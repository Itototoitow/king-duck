'use strict';
let prefSearch = '',
  prefSaved = false,
  feedbackTimer;
const sectionId = () => {
  const section = location.hash.slice(1);
  if (section === 'general') return 'systeme';
  return Object.hasOwn(groupsKD, section) ? section : defaultSection;
};
const actionKD = (k, text, cls = 'kd-sub', attr = '') =>
  `<button type="button" class="${cls}" data-config="${k}" ${attr}>${text}</button>`;
const category = (title, body) =>
  `<section class="pref-group">${title ? `<h2>${title}</h2>` : ''}${body}</section>`;
const prefRow = (title, description, control, extra = '') =>
  `<div class="setting-row ${extra}"><div class="setting-label"><strong>${title}</strong>${description ? `<small>${description}</small>` : ''}</div>${control}</div>`;
const selector = (k, values, title, value = prefs[k]) =>
  `<label class="pref-drop"><select name="${k}" data-rule="${k}" aria-label="${title}">${options(values, value)}</select>${icon('down', 17)}</label>`;
const toggleKD = (k, title, desc, blocked = false) =>
  prefRow(
    title,
    desc,
    `<label class="switch" data-rule="${k}"><input type="checkbox" role="switch" name="${k}" data-rule="${k}" ${prefs[k] ? 'checked' : ''} ${blocked ? 'disabled' : ''} aria-label="${title}"><span></span></label>`,
    blocked ? 'limited' : ''
  );
const segment = (key, title, values) =>
  `<div class="segments" role="group" aria-label="${title}">${values.map(([id, text, i]) => `<button type="button" data-choice="${key}" data-option="${id}" aria-pressed="${String(prefs[key]) === id}">${i ? icon(i, 18) : ''}${text}</button>`).join('')}</div>`;
const slider = (key, title, min, max, step) =>
  `<div class="slider"><input type="range" min="${min}" max="${max}" step="${step}" name="${key}" data-rule="${key}" value="${prefs[key]}" aria-label="${title}" aria-valuetext="${prefs[key]} %" style="--pct:${((prefs[key] - min) / (max - min)) * 100}%"><output>${prefs[key]} %</output></div>`;
const noteKD = (text, glyph = 'info') => `<p class="pref-note">${icon(glyph, 18)}<span>${text}</span></p>`;
const arrowKD = (k, text) => actionKD(k, text + icon('next', 16), 'kd-sub');
const formButtonsKD = (text, action = '', warn = false) =>
  `<div class="form-actions">${btn('fermer', 'Annuler', 'secondary')}<button ${action ? 'type="button" data-config="' + action + '"' : 'type="submit"'} class="primary ${warn ? 'warning-cta' : ''}">${text}</button></div>`;
const profileHint = () => (state.membre.invite ? E.identite : profileLabel());
function accountHeader() {
  const me = state.membre;
  return `<div class="account-strip" data-scenery="${esc(state.vitrine.banniere)}">${portrait(me.avatar, me.statut)}<div><strong>${esc(me.pseudo)}${actionKD('modifier-pseudo', icon('pencil', 17), 'pen-alias', label('Modifier le pseudo'))}</strong><small>${profileHint()}</small></div><a class="kd-sub" href="${href('profil')}">Voir mon profil ${icon('next', 16)}</a></div>`;
}
function wallpaperOptions() {
  return `<div class="kd-wall" data-current="${prefs.decor}"><div class="wall-crop"><div class="scenery" data-scenery="${prefs.decor}"></div></div>
 <div class="wall-copy"><span>Écran de connexion</span><h2>${E.decors[prefs.decor]}</h2>
 <div class="wall-options" role="group" aria-label="Décor de connexion">
 ${Object.entries(E.decors)
   .map(
     ([id, title]) =>
       `<button type="button" class="scenery-btn" data-choice="decor" data-option="${id}" ${label(title)} aria-pressed="${id === prefs.decor}"><span><span class="scenery" data-scenery="${id}"></span></span></button>`
   )
   .join('')}
 </div></div>
 ${duck('wall-king')}
 ${actionKD('apercu-decor', icon('expand', 18), 'preview-button', label('Agrandir le décor'))}</div>`;
}
/* Visible seulement pour le staff. Les droits sont vérifiés par le serveur, pas par ce bouton. */
function staffRow() {
  const e = E.K.reseau?.equipe;
  if (!e) return '';
  return category(
    'King Duck Studios',
    e.etat === 'pending'
      ? prefRow('Invitation dans le staff', 'On te propose le rôle ' + esc(e.role) + '.', `<span class="kd-duo">${actionKD('staff-non', 'Refuser')} ${actionKD('staff-oui', 'Accepter')}</span>`)
      : prefRow('Espace staff', esc(e.role), actionKD('staff-ouvrir', 'Ouvrir' + icon('next', 16)))
  );
}
const nomAppareil = (a) => { if (!a) return 'Appareil'; if (a.startsWith('KING DUCK')) return a; const n = /Edg\//.test(a) ? 'Edge' : /OPR\//.test(a) ? 'Opera' : /Firefox\//.test(a) ? 'Firefox' : /Chrome\//.test(a) ? 'Chrome' : /Safari\//.test(a) ? 'Safari' : 'Navigateur'; return n + ' · ' + (/Windows/.test(a) ? 'Windows' : /Android/.test(a) ? 'Android' : /iPhone|iPad/.test(a) ? 'iPhone ou iPad' : /Mac OS/.test(a) ? 'Mac' : 'autre appareil'); };
const switches = {
  systeme: () =>
    category(
      'Démarrage',
      prefRow(
        'Page de démarrage',
        'Page affichée après la connexion.',
        selector(
          'demarrage',
          { accueil: 'Accueil', bibliotheque: 'Bibliothèque', ...(E.K.magasin ? {} : { boutique: 'Boutique' }), amis: 'Amis' },
          'Page de démarrage'
        )
      ) +
        (E.K.web || E.K.magasin ? '' : toggleKD('windows', 'Lancer avec Windows', 'Ouvrir KING DUCK au démarrage du PC.') +
        toggleKD('reduire', 'Réduire à la fermeture', 'Garder KING DUCK près de l’horloge. Il se réduit aussi quand un jeu démarre.'))
    ) +
    category(
      'Langue',
      prefRow(
        'Langue du launcher',
        'Les contenus des jeux restent en français.',
        selector('langue', { fr: 'Français', en: 'English' }, 'Langue du launcher')
      )
    ),
  apparence: () =>
    wallpaperOptions() +
    category(
      '',
      prefRow(
        'Thème',
        'Choisis les couleurs du launcher.',
        segment('theme', 'Thème', [
          ['sombre', 'Sombre', 'moon'],
          ['clair', 'Clair', 'sun'],
          ['auto', 'Système', 'screen'],
        ])
      ) +
        prefRow(
          'Taille du texte',
          'Ajuste la taille des textes et des menus.',
          slider('tailleTexte', 'Taille du texte', 100, 125, 5)
        ) +
        prefRow(
          'Densité de la bibliothèque',
          'Affiche plus de jeux sur une même ligne.',
          segment('compact', 'Densité de la bibliothèque', [
            ['false', 'Standard', 'grid'],
            ['true', 'Compacte', 'boxes'],
          ])
        ) +
        toggleKD(
          'animations',
          'Animations de l’interface',
          prefs.reduit
            ? 'Les mouvements sont réduits dans Accessibilité.'
            : 'Transitions, effets de profondeur et mascotte.',
          prefs.reduit
        )
    ),
  compte: () =>
    !hasMember()
      ? guestSettings()
      : accountHeader() +
        staffRow() +
        category(
          '',
          prefRow(
            'Adresse e-mail',
            esc(state.compteTest.email),
            `<span class="kd-fixed">${icon('lock', 17)} Non modifiable</span>`
          )
        ) +
        category(
          'Sécurité',
          prefRow(
            'Mot de passe',
            state.compteTest.externe ? 'Tu te connectes avec un service externe.' : 'Réservé à ton compte KING DUCK.',
            state.compteTest.externe ? '' : actionKD('modifier-mdp', 'Modifier')
          ) +
            prefRow(
              'Authentification à deux facteurs (A2F)',
              state.compteTest.double
                ? `<span class="good">${icon('ok', 17)} Activée</span> · ${esc(factorName(state.compteTest.nom))}`
                : 'Google Authenticator, Microsoft Authenticator ou autre application.',
              actionKD('modifier-double', state.compteTest.double ? 'Gérer' : 'Configurer')
            ) +
            prefRow(
              'Appareils connectés',
              'Les appareils où ton compte est ouvert.',
              arrowKD('appareils', 'Gérer')
            ) +
            prefRow(
              'Se déconnecter partout',
              'Fermer toutes les sessions, y compris celle-ci.',
              actionKD('deconnecter', 'Se déconnecter')
            )
        ),
  confidentialite: () =>
    !hasMember()
      ? guestSettings()
      : category(
          'Visibilité',
          prefRow(
            'Visibilité du profil',
            'Ton pseudo et ton avatar restent visibles.',
            selector('profil', privacyNames, 'Visibilité du profil', state.confidentialite.profil)
          ) +
            prefRow(
              'Jeux joués',
              'Les jeux masqués restent privés.',
              selector(
                'jeux',
                visibilityChoices(state.confidentialite.profil),
                'Jeux joués',
                state.confidentialite.jeux
              )
            ) +
            prefRow(
              'Temps de jeu',
              'Limité aux personnes qui voient les jeux.',
              selector(
                'temps',
                visibilityChoices(state.confidentialite.jeux),
                'Temps de jeu',
                state.confidentialite.temps
              )
            ) +
            prefRow(
              'Aperçu de mon profil',
              'Vérifie ce que les autres peuvent voir.',
              `<a class="kd-sub" href="${href('profil')}?vue=visiteur&de=confidentialite">Aperçu ${icon('next', 16)}</a>`
            )
        ) +
        category(
          'Mes données',
          prefRow(
            'Télécharger mes données',
            'Enregistrer une copie de tout ce que KING DUCK garde sur toi.',
            actionKD('export', icon('download', 17) + ' Télécharger')
          ) +
            prefRow(
              'Supprimer mon compte',
              'Effacer ton compte et tes données, définitivement.',
              actionKD('suppression', 'Supprimer', 'kd-sub danger-link')
            )
        ),
  jeux: () =>
    storagePanel() +
    category(
      'Installation',
      toggleKD('raccourci', 'Créer un raccourci sur le bureau', 'Après chaque nouvelle installation.') +
        toggleKD('verifier', 'Vérifier les mises à jour des jeux', 'À l’ouverture du launcher.') +
        prefRow(
          'Rechercher maintenant',
          'Regarder si un jeu a une nouvelle version.',
          actionKD('store-jeux', icon('refresh', 17) + ' Rechercher')
        )
    ),
  notifications: () =>
    category(
      'Recevoir une notification',
      toggleKD('demandes', 'Demandes d’amis', 'Quand un membre t’ajoute.') +
        toggleKD('actu', 'Actualités des jeux', 'Annonces et notes de mise à jour.') +
        toggleKD('badge', 'Badges gagnés', 'Afficher le badge à la fin de la partie.') +
        (E.K.magasin ? '' : toggleKD('installation', 'Installations terminées', 'Quand un jeu est prêt à être lancé.'))
    ) +
    category(
      'Pendant une partie',
      toggleKD(
        'silenceJeu',
        'Ne pas déranger en jeu',
        'Mettre en pause les alertes et les sons de l’interface.'
      )
    ) +
    `<div class="pref-tail">${actionKD('tester-notification', icon('bell', 17) + ' Tester une notification')}</div>`,
  accessibilite: () =>
    category(
      'Affichage',
      toggleKD('contraste', 'Contraste renforcé', 'Accentuer les textes et les contours des commandes.') +
        toggleKD(
          'reduit',
          'Réduire les mouvements',
          'Couper les transitions, la profondeur et les animations.'
        ) +
        prefRow(
          'Taille du texte',
          'Ce réglage est partagé avec Apparence.',
          slider('tailleTexte', 'Taille du texte', 100, 125, 5)
        )
    ) +
    category(
      'Navigation',
      toggleKD('clavier', 'Focus clavier renforcé', 'Entourer plus nettement la commande sélectionnée.') +
        toggleKD(
          'lecteur',
          'Annonces pour lecteur d’écran',
          'Annoncer les changements de rubrique et de réglage.'
        ) +
        prefRow(
          'Raccourcis clavier',
          'Retrouve les commandes principales.',
          arrowKD('raccourcis', 'Voir la liste')
        )
    ),
  son: () =>
    audioPanel() +
    category(
      '',
      prefRow(
        'Volume de l’interface',
        'Le volume des jeux reste indépendant.',
        slider('volume', 'Volume de l’interface', 0, 100, 1)
      ) +
        toggleKD('muet', 'Couper le son', 'Désactiver tous les sons du launcher.') +
        toggleKD(
          'sonsClic',
          'Sons de navigation',
          'Jouer un clic discret lors de tes actions.',
          prefs.muet
        ) +
        toggleKD('silenceJeu', 'Ne pas déranger en jeu', 'Ce réglage est partagé avec Notifications.')
    ),
  apropos: () =>
    `<div class="about-brand"><img src="${root}identite/svg/logo-ligne-mono-blanc.svg" alt="KING DUCK"><span>King Duck Studios · ${E.K.web ? 'Version web' : E.K.magasin ? 'Version Microsoft Store' : 'Launcher PC'}</span></div>` +
    category(
      '',
      (E.K.web
        ? prefRow('KING DUCK sur le web', 'Développé par ITOW', '<a class="kd-sub" href="/">Voir la page de présentation</a>')
        : E.K.magasin ? prefRow('Version ' + E.systeme.version, 'Développé par ITOW. Les mises à jour arrivent par le Microsoft Store.', '') : prefRow('Version ' + E.systeme.version, 'Développé par ITOW', actionKD('version', icon('refresh', 17) + ' Vérifier les mises à jour'))) +
        prefRow('Licences', 'Polices et crédits du launcher.', arrowKD('licences', 'Consulter')) +
        prefRow(
          'Charte KING DUCK',
          'Les règles de la communauté.',
          arrowKD('charte-kd', 'Lire la charte')
        ) +
        prefRow(
          'Confidentialité',
          'Utilisation et visibilité des données.',
          arrowKD('prive-kd', 'Consulter')
        )
    ),
};
function guestSettings() {
  return socialEmpty(
    'Connecte-toi à KING DUCK',
    'Ces réglages sont associés à ton compte.',
    btn('sortir', 'Se connecter', 'primary')
  );
}
let stockage = null;
async function lireStockage() { const r = await appelKD('jeux.stockage'); if (r.ok) { stockage = r.valeur; if (sectionId() === 'jeux') refreshPref(); } }
function storagePanel() {
  if (!stockage) { stockage = { dossier: E.K.dossier, libre: 0, total: 0 }; lireStockage(); }
  const d = stockage;
  return category('Stockage', prefRow('Dossier des jeux', 'Pour les prochaines installations.', actionKD('dossier-jeux', icon('folder', 17) + ' Changer')) +
    `<div class="storage"><div class="disk-line">${icon('drive', 23)}<strong>${esc(d.dossier)}</strong><small>${d.total ? go(d.libre) + ' libres sur ' + go(d.total) : ''}</small></div><meter min="0" max="${d.total || 1}" value="${d.total - d.libre}" aria-label="Espace utilisé"></meter></div>`);
}
function audioPanel() {
  const silent = prefs.muet || !prefs.volume || inGameQuiet();
  return `<div class="audio-demo"><div class="speaker">${icon(silent ? 'mute' : 'speaker', 30)}</div><div class="wave" aria-hidden="true">${Array.from({ length: 69 }, (_, i) => `<i style="--h:${12 + Math.abs(Math.sin(i * 0.27) * 39 + Math.cos(i * 0.75) * 32 + Math.sin(i * 2.35) * 12)}%;--i:${i}" class="${!silent && i < (69 * prefs.volume) / 100 ? 'lit' : ''}"></i>`).join('')}</div>${actionKD('essai-son', icon('play', 15) + ' Tester', 'kd-sub', silent ? 'disabled' : '')}</div>`;
}
function sidebarSections() {
  const groups = findGroups(prefSearch);
  return (
    groups
      .map(
        ([id, [name, glyph]]) =>
          `<a href="#${id}" data-section="${id}" ${id === sectionId() ? 'aria-current="page"' : ''}>${icon(glyph, 20)}<span>${name}</span></a>`
      )
      .join('') ||
    `<div class="no-groups"><p>Aucun réglage trouvé.</p>${actionKD('vider', 'Effacer la recherche', 'link')}</div>`
  );
}
function showSettings(focus) {
  const id = sectionId();
  document.title = groupsKD[id][0] + ' · Paramètres · KING DUCK';
  main.innerHTML =
    headerLine() +
    `<div class="settings-frame">
 <aside class="settings-nav" aria-label="Rubriques des paramètres">
 <h1>Paramètres</h1>
 <label class="search-pref">${icon('search', 18)}<input type="search" value="${esc(prefSearch)}" placeholder="Rechercher un réglage" aria-label="Rechercher un réglage" id="trouver-reglage" autocomplete="off"></label>
 <div class="settings-tabs" id="sections">${sidebarSections()}</div>
 <div class="reset-box">${actionKD('reset', icon('reset', 17) + ' Réinitialiser les réglages', 'reset-pref')}</div></aside>
 <section class="settings-content" aria-labelledby="pref-title"><div class="settings-title">
 <h2 tabindex="-1" id="pref-title">${groupsKD[id][0]}</h2>
 <div class="settings-saving" role="status"></div>
 <a href="${returnURL()}" class="exit-prefs" aria-label="Fermer les paramètres" title="Retour au launcher · Échap">${icon('close', 17)} <span>Échap</span></a>
 </div>
 <div class="pref-body" data-panel="${id}">${switches[id]()}</div>
 </section></div>`;
  if (prefSaved) flashSaved();
  if (!dialog.open && focus) restore(focus);
}
function flashSaved(msg = 'Enregistré') {
  prefSaved = true;
  const status = $('.settings-saving');
  if (!status) return;
  clearTimeout(feedbackTimer);
  status.innerHTML = icon('ok', 17) + '<span>' + esc(msg) + '</span>';
  feedbackTimer = setTimeout(() => {
    prefSaved = false;
    status.replaceChildren();
  }, 2400);
}
function refreshPref(sel) {
  const y = scrollY;
  showSettings(null);
  if (sel) $(sel)?.focus({ preventScroll: true });
  window.scrollTo(0, y);
}
function navigatePref() {
  if (dialog.open) dialog.close();
  prefSaved = false;
  prefSearch = '';
  render();
  window.scrollTo(0, 0);
  $('#pref-title')?.focus({ preventScroll: true });
  if (prefs.lecteur) notify(groupsKD[sectionId()][0]);
}
window.addEventListener('hashchange', navigatePref);
document.addEventListener('keydown', (e) => {
  if (dialog.open) return;
  const filter = e.target.id === 'trouver-reglage';
  if (filter && ['ArrowDown', 'Enter'].includes(e.key)) {
    e.preventDefault();
    const result = $('#sections a');
    if (e.key === 'ArrowDown') result?.focus();
    else result?.click();
  }
  if (e.target.matches('[data-section]') && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
    e.preventDefault();
    const all = $$('#sections a');
    const n = all.indexOf(e.target);
    all[
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? all.length - 1
          : (n + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length
    ].focus();
  }
  if (e.key === 'Escape') {
    e.preventDefault();
    if (prefSearch) {
      clearPrefSearch();
      return;
    }
    location.href = returnURL();
  }
});
function clearPrefSearch() {
  prefSearch = '';
  $('#trouver-reglage').value = '';
  $('#sections').innerHTML = sidebarSections();
  $('#trouver-reglage').focus();
}

function changeRule(key, value, sel) {
  if (['temps', 'jeux', 'profil'].includes(key)) {
    state.confidentialite[key] = value;
    limitAudience(state.confidentialite);
    const c = state.confidentialite;
    appelKD('compte.profil', { vis_profil: c.profil, vis_jeux: c.jeux, vis_temps: c.temps }).then((r) => { if (!r.ok) notify(r.texte); });
  } else {
    if (!Object.hasOwn(E.interfaceDefaut, key)) return;
    prefs[key] = value;
    storePrefs();
  }
  if (key === 'demandes') shell();
  if (key === 'langue') {
    location.reload();
    return;
  }
  refreshPref(sel);
  flashSaved();
  if (prefs.lecteur)
    notify(
      $(sel)?.getAttribute('aria-label') +
        ' · ' +
        (typeof value === 'boolean' ? (value ? 'Activé' : 'Désactivé') : 'Enregistré')
    );
}
document.addEventListener('input', (e) => {
  const field = e.target;
  if (field.id === 'trouver-reglage') {
    prefSearch = field.value;
    $('#sections').innerHTML = sidebarSections();
  }
  if (field.matches('[type=range][data-rule]')) {
    const k = field.dataset.rule;
    prefs[k] = Number(field.value);
    field.style.setProperty('--pct', ((field.value - field.min) / (field.max - field.min)) * 100 + '%');
    field.setAttribute('aria-valuetext', field.value + ' %');
    field.nextElementSibling.textContent = field.value + ' %';
    if (k === 'volume') $('.audio-demo').outerHTML = audioPanel();
    storePrefs();
    flashSaved();
  }
});
document.addEventListener('change', (e) => {
  const field = e.target,
    key = field.dataset.rule;
  if (!key || field.type === 'range') return;
  changeRule(key, field.type === 'checkbox' ? field.checked : field.value, '[name="' + key + '"]');
});
function modalKD(title, body, cls = '') {
  openDialog(title, body, 'settings-modal ' + cls);
}
function infoKD(title, text) {
  modalKD(title, '<p>' + esc(text) + '</p>' + btn('fermer', 'Fermer', 'secondary compact'));
}
function previewWallpaper() {
  modalKD(
    E.decors[prefs.decor],
    `<div class="wall-preview" data-current="${prefs.decor}"><div class="scenery" data-scenery="${prefs.decor}"></div><img class="preview-logo" src="${root}identite/svg/logo-ligne-mono-blanc.svg" alt="KING DUCK">${duck('preview-king')}</div>
 <div class="preview-nav">${actionKD('precedent', icon('prev') + ' Précédent', 'kd-sub')}${actionKD('suivant', 'Suivant ' + icon('next'), 'kd-sub')}</div>`,
    'wall-modal'
  );
}
function changeWallpaper(delta) {
  const names = Object.keys(E.decors);
  prefs.decor = names[(names.indexOf(prefs.decor) + delta + names.length) % names.length];
  storePrefs();
  refreshPref();
  previewWallpaper();
  dialog.querySelector(delta === 1 ? '[data-config=suivant]' : '[data-config=precedent]').focus();
}
document.addEventListener('keydown', (e) => {
  if (
    dialog.open &&
    dialog.classList.contains('wall-modal') &&
    ['ArrowLeft', 'ArrowRight'].includes(e.key)
  ) {
    e.preventDefault();
    changeWallpaper(e.key === 'ArrowRight' ? 1 : -1);
  }
});
async function manageDevices() {
  modalKD('Appareils connectés', '<p><span class="spinner"></span> Un instant…</p>'); const r = await appelKD('compte.sessions'); if (!dialog.open) return;
  if (!r.ok) return infoKD('Appareils connectés', r.texte);
  modalKD('Appareils connectés', r.valeur.map((d) => `<div class="device">${icon('screen', 24)}<div><strong>${esc(nomAppareil(d.appareil))}</strong><small>${E.quand(d.vu_le)}</small></div>${d.ici ? '<span class="good">' + icon('ok', 17) + ' Cet appareil</span>' : actionKD('retirer-appareil', 'Déconnecter', 'kd-sub', 'data-device="' + esc(d.id) + '"')}</div>`).join('') + `<div class="pref-tail">${actionKD('deconnecter', 'Se déconnecter partout')}</div>`);
}
async function exportExample() { dialog.close(); const r = await appelKD('compte.exporter'); if (!r.ok) notify(r.texte); else if (r.valeur) notify('Tes données sont enregistrées.'); }
const formFieldKD = (k, title, type = 'text', value = '') =>
  `<label>${title}<input autocomplete="${type === 'password' ? 'new-password' : 'off'}" name="${k}" type="${type}" value="${esc(value)}" maxlength="${k === 'alias' ? 20 : 160}" required></label>`;
function accountForm(mode) {
  const fields = {
    pseudo: [
      'Modifier le pseudo',
      formFieldKD('alias', 'Pseudo public, sans coordonnées', 'text', state.membre.pseudo),
      'Enregistrer',
    ],
    mdp: [
      'Modifier le mot de passe',
      formFieldKD('actuel', 'Mot de passe actuel', 'password') +
        formFieldKD('nouveau', 'Nouveau mot de passe', 'password') +
        formFieldKD('confirmer', 'Confirme le mot de passe', 'password'),
      'Modifier',
    ],
    suppression: [
      'Supprimer mon compte',
      '<p>Ton compte, ton profil, tes amis et tes badges seront effacés définitivement. Tes jeux installés et leurs sauvegardes restent sur ce PC.</p>' +
        formFieldKD('alias', 'Pour confirmer, recopie ton pseudo « ' + esc(state.membre.pseudo) + ' ».'),
      'Supprimer mon compte',
    ],
  };
  const [name, markup, text] = fields[mode];
  modalKD(
    name,
    `<form data-settings-form="${mode}" autocomplete="off" novalidate>
 ${markup}<div class="kd-error" role="alert"></div>${formButtonsKD(text, '', mode === 'suppression')}</form>`
  );
  if (mode === 'pseudo') dialog.querySelector('input').select();
}
dialog.addEventListener('submit', (e) => {
  const f = e.target,
    type = f.dataset.settingsForm;
  if (!type) return;
  e.preventDefault();
  if (f.getAttribute('aria-busy') === 'true') return;
  const val = (k) => f.elements[k].value;
  const error = (k, msg) => {
    f.querySelector('.kd-error').textContent = msg;
    f.elements[k].focus();
  };
  let methode, args, champ;
  if (type === 'pseudo') {
    const alias = val('alias').trim(); if (alias === state.membre.pseudo) return dialog.close();
    if (!aliasKD(alias)) return error('alias', 'Choisis un pseudo de 3 à 20 caractères, avec une lettre et sans coordonnées.');
    [methode, args, champ] = ['compte.pseudo', [alias], 'alias'];
  } else if (type === 'mdp') {
    if (!val('actuel')) return error('actuel', 'Indique ton mot de passe actuel.');
    if (val('nouveau').length < E.compte.minLongueur) return error('nouveau', 'Utilise au moins ' + E.compte.minLongueur + ' caractères.');
    if (val('nouveau') === val('actuel')) return error('nouveau', 'Choisis un mot de passe différent.');
    if (val('nouveau') !== val('confirmer')) return error('confirmer', 'Les deux mots de passe sont différents.');
    [methode, args, champ] = ['compte.changerMdp', [val('actuel'), val('nouveau')], 'actuel'];
  } else if (type === 'suppression') {
    if (val('alias') !== state.membre.pseudo) return error('alias', 'Le pseudo ne correspond pas.');
    [methode, args, champ] = ['compte.supprimer', [val('alias')], 'alias'];
  }
  f.setAttribute('aria-busy', 'true');
  appelKD(methode, ...args).then((r) => {
    f.removeAttribute('aria-busy'); if (!r.ok) return f.isConnected && error(champ, r.texte);
    if (type === 'suppression') { try { sessionStorage.removeItem(key); } catch {} return location.replace(href('connexion')); }
    f.reset(); dialog.close(); render(); flashSaved('Modification enregistrée');
  });
});
async function checkVersion(el) {
  el.innerHTML = '<span class="spinner"></span> Vérification…'; el.disabled = true; const r = await appelKD('maj.verifier'); if (el.isConnected) { el.disabled = false; el.innerHTML = icon('refresh', 17) + ' Vérifier les mises à jour'; }
  const v = r.valeur || {}; if (v.etat === 'prete') return modalKD('Mise à jour prête', majHTML());
  infoKD(...({ ajour: ['KING DUCK est à jour', 'Tu as la version ' + v.version + '.'], telecharge: ['Nouvelle version ' + v.version, 'Elle se télécharge. KING DUCK te préviendra quand elle sera prête.'], dev: ['Version de test', 'Les mises à jour marchent seulement dans la version installée.'] }[v.etat] || ['Impossible de vérifier', 'Regarde ta connexion et réessaie.']));
}
function resetPreferences() {
  const language = prefs.langue;
  prefs = structuredClone(E.interfaceDefaut);
  if (hasMember()) { state.confidentialite = { profil: 'prive', jeux: 'prive', temps: 'prive' }; appelKD('compte.profil', { vis_profil: 'prive', vis_jeux: 'prive', vis_temps: 'prive' }); }
  storePrefs();
  dialog.close();
  if (language !== 'fr') {
    location.reload();
    return;
  }
  render();
  flashSaved('Réglages réinitialisés');
}
document.addEventListener('click', (ev) => {
  if (ev.target.closest('.skip')) {
    ev.preventDefault();
    main.focus();
    return;
  }
  const result = ev.target.closest('a[href*="parametres.html#"],a[href*="parametres.html?"]');
  if (result && result.hash === location.hash) {
    ev.preventDefault();
    navigatePref();
    return;
  }
  const el = ev.target.closest('[data-config],[data-choice],[data-section]');
  if (!el) return;
  const { config, choice, option, section, device } = el.dataset;
  if (section && sectionId() === section) {
    ev.preventDefault();
    navigatePref();
    return;
  }
  if (choice) {
    const next = choice === 'compact' ? option === 'true' : option;
    changeRule(choice, next, '[data-choice="' + choice + '"][data-option="' + option + '"]');
    return;
  }
  switch (config) {
    case 'vider':
      clearPrefSearch();
      break;
    case 'apercu-decor':
      previewWallpaper();
      break;
    case 'precedent':
    case 'suivant':
      changeWallpaper(config === 'precedent' ? -1 : 1);
      break;
    case 'reset':
      modalKD(
        'Réinitialiser les réglages ?',
        '<p>Le thème, le décor, les préférences et la confidentialité reviendront aux valeurs par défaut. Ton compte, tes amis et ta bibliothèque seront conservés.</p>' +
          formButtonsKD('Réinitialiser', 'reset-ok')
      );
      break;
    case 'reset-ok':
      resetPreferences();
      break;
    case 'version':
      checkVersion(el);
      break;
    case 'charte-kd':
      modalKD('Charte KING DUCK', '<div class="kd-texte">' + E.compte.charte.map((t) => '<p>' + esc(t) + '</p>').join('') + '</div>' + btn('fermer', 'Fermer', 'secondary compact'));
      break;
    case 'prive-kd':
      modalKD('Confidentialité', '<div class="kd-texte">' + E.compte.prive.map((t) => '<p>' + esc(t) + '</p>').join('') + '</div>' + btn('fermer', 'Fermer', 'secondary compact'));
      break;
    case 'licences':
      modalKD(
        'Crédits et licences',
        '<p>KING DUCK · King Duck Studios, développé par ITOW</p><p>Polices sous licence SIL Open Font License.</p><div class="menu">' +
          E.systeme.polices
            .map(
              ([font, file]) =>
                `<button type="button" class="menu-item" data-config="licence" data-option="${file}">${icon('type', 19)} ${font} ${icon('next', 16)}</button>`
            )
            .join('') +
          '</div>'
      );
      break;
    case 'essai-son':
      if (!soundCheck(true)) {
        notify('Le son est indisponible.');
        break;
      }
      $('.wave').classList.remove('play-wave');
      void $('.wave').offsetWidth;
      $('.wave').classList.add('play-wave');
      flashSaved('Son testé');
      break;
    case 'tester-notification': {
      if (inGameQuiet()) return notify('Mode Ne pas déranger actif pendant la partie.');
      const sample = [
        [prefs.demandes, 'Une demande d’ami est en attente.'],
        [prefs.actu, 'Un nouvel article est disponible.'],
        [prefs.installation, 'Installation terminée.'],
        [prefs.badge, 'Badge gagné !'],
      ].find(([ok]) => ok);
      notify(sample ? sample[1] : 'Toutes les notifications sont désactivées.');
      break;
    }
    case 'staff-ouvrir':
      appelKD('lien', 'https://kingduckstudios.com/studio').then((r) => { if (!r.ok) notify(r.texte); });
      break;
    case 'staff-oui':
    case 'staff-non':
      appelKD('studio.invitation', 'staff', config === 'staff-oui').then((r) => notify(r.ok ? (config === 'staff-oui' ? 'Bienvenue dans le staff !' : 'Invitation refusée.') : r.texte));
      break;
    case 'store-jeux':
      appelKD('jeux.actualiser').then((r) => { const l = games().filter((g) => status(g) === 'maj'); notify(!r.ok ? 'Impossible de vérifier. Regarde ta connexion.' : l.length ? 'Mise à jour disponible : ' + l.map((g) => g.titre).join(', ') : 'Tes jeux sont à jour.'); });
      break;
    case 'dossier-jeux':
      appelKD('jeux.choisirDossier').then((r) => { if (r.ok && r.valeur) { stockage = r.valeur; refreshPref(); flashSaved(); } });
      break;
    case 'licence':
      fetch(root + 'polices/' + option).then((r) => r.text()).then((t) => modalKD('Licence', '<pre style="white-space:pre-wrap;font-size:12px">' + esc(t) + '</pre>'));
      break;
    case 'raccourcis':
      modalKD(
        'Raccourcis clavier',
        [
          ['Ctrl + ,', 'Paramètres'],
          ['Ctrl + K', 'Recherche globale'],
          ['Tab', 'Commande suivante'],
          ['Maj + F10', 'Options de jeu ou d’ami'],
          ['F', 'Mode immersif'],
          ['Échap', 'Fermer ou revenir'],
        ]
          .map(([key, title]) => `<div class="shortcut"><span>${title}</span><kbd>${key}</kbd></div>`)
          .join('')
      );
      break;
    case 'export':
      modalKD(
        'Télécharger mes données',
        '<p>Le fichier contient ton adresse e-mail, ton profil, tes amis, tes badges et ton temps de jeu. Il ne contient pas ton mot de passe. Garde-le pour toi.</p>' +
          formButtonsKD('Télécharger', 'export-ok')
      );
      break;
    case 'export-ok':
      exportExample();
      break;
    case 'appareils':
      manageDevices();
      break;
    case 'retirer-appareil':
      appelKD('compte.fermerSession', device).then((r) => { if (!r.ok) notify(r.texte); manageDevices(); });
      break;
    case 'deconnecter':
      modalKD(
        'Se déconnecter partout ?',
        '<p>Ton compte sera fermé sur tous tes appareils, y compris celui-ci.</p>' +
          formButtonsKD('Se déconnecter', 'fermer-sessions')
      );
      break;
    case 'fermer-sessions':
      logout(true);
      break;
    case 'modifier-double':
      openFactor();
      break;
    case 'modifier-pseudo':
    case 'modifier-mdp':
      accountForm(config.slice(9));
      break;
    case 'suppression':
      accountForm('suppression');
      break;
  }
});

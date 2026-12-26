'use strict';
const formButtons = (label = 'Appliquer') =>
  `<div class="form-actions">${btn('fermer', 'Annuler', 'secondary')}<button type="submit" class="primary">${label}</button></div>`;
function filterPanel() {
  const genres = [...new Set(games().map((g) => g.genre))].sort();
  openDialog(
    'Filtres',
    `<form id="filtrer">
 <label>Genre<select name="genre">${options({ '': 'Tous les genres', ...Object.fromEntries(genres.map((v) => [v, v])) }, genre)}</select></label>
 <label class="check"><input type="checkbox" name="installe" ${onlyInstalled ? 'checked' : ''}> Jeux installés uniquement</label>
 <div class="form-actions">${btn('effacer-filtres', 'Réinitialiser', 'link')}<button class="primary" type="submit">Appliquer</button></div></form>`
  );
}
function collectionPanel(g) {
  const has = (coll) => g && coll.jeux.includes(g.id);
  openDialog(
    g ? 'Classer ce jeu' : 'Collections',
    `<div class="menu">${state.collections.map((coll) => btn(g ? 'classer' : 'section', icon(has(coll) ? 'check' : 'folder') + esc(coll.nom), 'menu-item', 'data-val="' + coll.id + '" ' + (g ? gid(g) + ' aria-pressed="' + has(coll) + '"' : ''))).join('')}</div>
  <form id="collection" ${g ? gid(g) : ''}><label>Nouvelle collection<input type="text" name="nom" maxlength="32" required placeholder="Nom de la collection" autocomplete="off"></label>${formButtons(g ? 'Créer et ajouter' : 'Créer')}</form>`
  );
}
function gameMenu(g, ev, trigger) {
  const hidden = state.masques.includes(g.id);
  const list = [
    ['etat-jeu', 'play', status(g) === 'bientot' ? 'Sortie le ' + g.sortie : E.etats[status(g)]],
    ['favori', 'heart', favorite(g) ? 'Retirer des favoris' : 'Ajouter aux favoris'],
    ['ranger', 'folder', 'Gérer les collections'],
    ['masquer', 'hide', hidden ? 'Afficher de nouveau' : 'Masquer ce jeu'],
    ['raccourci', 'external', 'Créer un raccourci'],
    ['dossier', 'folder', 'Ouvrir le dossier'],
    ['supprimer', 'trash', 'Désinstaller'],
  ].slice(0, E.K.magasin ? 4 : 7);
  openDialog(
    g.titre,
    `<div class="menu">${list
      .map(([act, ic, txt], i) => {
        let disabled =
          (i > 3 && !installed(g)) ||
          (!i && ['indisponible', 'bientot', 'lancement'].includes(status(g)));
        return (
          btn(act, icon(ic) + txt, 'menu-item', gid(g) + (disabled ? ' disabled' : '')) +
          (!i && !isGame
            ? `<a href="${href('jeu', g)}" class="menu-item">${icon('info')}Voir la page du jeu</a>`
            : '')
        );
      })
      .join('')}</div>`,
    'small-dialog context-menu'
  );
  placeMenu(ev, trigger);
}
async function lancerAction(methode, g) {
  const r = await appelKD(methode, g.id);
  if (!r.ok) openDialog(g.titre, duck('error-duck', true) + '<p>' + esc(r.texte) + '</p><div class="form-actions">' + (r.code === 'fichier_manquant' ? btn('reessayer', 'Réparer', 'primary', gid(g)) : btn('fermer', 'Fermer', 'secondary')) + '</div>');
  return r.ok;
}
function voirTelechargements() { openDialog('Téléchargements', '<div id="kd-telechargements">' + telechargementsHTML() + '</div>'); }
/* Les alertes du navigateur et de Windows, expliquées avec les mêmes boutons qu'à l'écran. */
function aideInstallation() {
  const touche = (t) => `<kbd>${t}</kbd>`, edge = /Edg\//.test(navigator.userAgent), fichier = '<strong>KING_DUCK_Installation</strong>';
  const ligne = (t) => `<li><span>${t}</span></li>`;
  return `<ol class="kd-aide">${edge
    ? ligne(`En haut à droite, passe la souris sur ${fichier} et clique sur ${touche('…')}`) + ligne(`Clique sur ${touche('Conserver')}`) + ligne(`Clique sur ${touche('Afficher plus')} puis ${touche('Conserver quand même')}`) + ligne(`Clique sur ${touche('Ouvrir un fichier')}`)
    : ligne(`En haut à droite, clique sur ${fichier}. S’il est bloqué, choisis ${touche('Conserver')}`)}${ligne(`Windows affiche un écran bleu ? Clique sur ${touche('Informations complémentaires')} puis ${touche('Exécuter quand même')}`)}</ol><p>Ces alertes sont normales : l’app est toute neuve. Tu ne le fais qu’une fois, ensuite KING DUCK s’ouvre tout seul.</p>`;
}
/* Version web : les jeux se téléchargent et se lancent depuis le launcher. */
function installerApp(g) {
  const { pc, launcherPret } = E.K, intro = g ? `Pour installer ${g.titre} et y jouer, il te faut le launcher KING DUCK. ` : 'Le launcher se met sur ton bureau. ';
  try { localStorage.setItem('kd:app-vue', '1'); } catch {}
  openDialog(pc && launcherPret ? 'Installer KING DUCK sur ton PC ?' : 'KING DUCK sur PC', duck('error-duck', true) + `<p>${!launcherPret ? 'Le launcher arrive bientôt. En attendant, tu peux déjà tout faire ici : ton profil, tes amis et tes réglages.' : pc ? intro + 'Il est gratuit, et tu gardes le même compte, les mêmes amis et le même profil.' : 'Les jeux s’installent sur un PC Windows. Ouvre <strong>kingduckstudios.com</strong> sur ton PC pour télécharger le launcher.'}</p><div class="form-actions">${pc && launcherPret ? btn('app-ouvrir', 'Je l’ai déjà', 'link') + btn('fermer', 'Plus tard', 'secondary') + btn('app-telecharger', icon('download') + ' Installer', 'primary wide') : btn('fermer', 'D’accord', 'primary')}</div>`);
}
/* Propositions automatiques, une seule fois chacune : l'invitation au test, puis l'installation du jeu. */
const dejaVu = (cle) => { try { return localStorage.getItem('kd:vu:' + cle) === '1'; } catch { return true; } };
const noterVu = (cle) => { try { localStorage.setItem('kd:vu:' + cle, '1'); } catch {} };
// Retenu seulement quand le joueur répond ou ferme : s'il change de page avant, on lui redemandera.
const noterFermeture = (cle) => { if (dialog.open) dialog.addEventListener('close', () => noterVu(cle), { once: true }); };
let derniereProposition = 0;
async function proposerJeu(g, essais = 20) {
  if (!g || Date.now() - derniereProposition < 4000) return;
  derniereProposition = Date.now();
  for (; essais > 0 && status(g) === 'bientot'; essais--) await new Promise((ok) => setTimeout(ok, 150));
  if (status(g) !== 'installer' || dialog.open) return;
  await run(g); noterFermeture('jeu:' + g.id);
}
// Un site partenaire demande un jeu qui n'est pas encore installé.
function demanderJeu(id) {
  const g = E.jeux.find((j) => j.id === id); if (!g) return;
  if (status(g) !== 'bientot') { derniereProposition = Date.now(); return void run(g); }
  if (dialog.open) return;
  openDialog(g.titre + ' arrive bientôt', `<p>${g.titre} sort le ${g.sortie}. Si tu fais partie des testeurs, entre ton code pour y jouer tout de suite.</p><div class="form-actions">${btn('fermer', 'D’accord', 'secondary')}${btn('code-beta', 'J’ai un code bêta', 'primary', gid(g))}</div>`);
}
function proposer(fin = false) {
  if (document.documentElement.classList.contains('kd-app-ouverte') || page !== 'accueil' || dialog.open || E.K.reseau?.avis?.length) return;
  for (const i of hasMember() ? E.K.reseau?.invitations || [] : []) {
    const g = E.jeux.find((j) => j.id === i.jeu);
    if (g && !dejaVu('invitation:' + g.id)) { ouvrirInvitation(g); return noterFermeture('invitation:' + g.id); }
  }
  if (E.K.web && !(E.K.pc && E.K.launcherPret)) return;
  const g = E.jeux.find((j) => status(j) === 'installer' && !dejaVu('jeu:' + j.id));
  if (g) return void proposerJeu(g);
  if (fin && E.K.web && hasMember()) { let vu = '1'; try { vu = localStorage.getItem('kd:app-vue'); } catch {} if (!vu) installerApp(); }
}
function ouvrirInvitation(g) {
  openDialog('Tu es invité !', `<p>L’équipe t’invite à tester <strong>${g.titre}</strong> avant sa sortie. Tu veux y jouer ?</p>${g.avertissement ? '<p class="warning">' + icon('warning') + ' ' + g.avertissement + '</p>' : ''}<div class="form-actions">${btn('test-reponse', 'Non merci', 'secondary', gid(g) + ' data-val="non"')}${btn('test-reponse', 'Oui, je teste', 'primary', gid(g) + ' data-val="oui"')}</div>`);
}
async function run(g) {
  const st = offline() && status(g) === 'maj' ? 'jouer' : status(g);
  if (dialog.open) dialog.close();
  if (st === 'installation') return voirTelechargements();
  if (E.K.web && st === 'installer') return installerApp(g);
  if (st === 'installer' || st === 'maj') {
    const maj = st === 'maj', d = await appelKD('jeux.stockage');
    openDialog(
      maj ? 'Mettre à jour ' + g.titre + ' ?' : 'Installer ' + g.titre + ' ?',
      `<p>${maj ? 'Tes sauvegardes sont conservées.' : 'Tout se fait tout seul. Tu pourras jouer dès que c’est fini.'}</p>
   <dl class="kd-infos"><div><dt>Téléchargement</dt><dd>${go(g.fichier.taille)}</dd></div>${d.ok ? `<div><dt>Dossier</dt><dd>${esc(g.dossier || d.valeur.dossier)} ${maj ? '' : btn('changer-dossier', 'Changer', 'link', gid(g))}</dd></div><div><dt>Place libre</dt><dd>${go(d.valeur.libre)}</dd></div>` : ''}</dl>
   ${g.avertissement && !maj ? '<p class="warning">' + icon('warning') + ' ' + g.avertissement + '</p>' : ''}
   <div class="form-actions">${btn('fermer', 'Plus tard', 'secondary')}${btn('installer-ok', icon('download') + (maj ? ' Mettre à jour' : ' Oui, installer'), 'primary wide', gid(g))}</div>`
    );
  } else if (st === 'jouer') {
    state.recents = [g.id, ...state.recents.filter((k) => k !== g.id)]; state.dernier = g.id; save();
    lancerAction('jeu.lancer', g);
  } else if (st === 'cours') {
    openDialog('Partie en cours', `<p>${g.titre} est ouvert. Si tu le fermes d’ici, la progression depuis la dernière sauvegarde automatique est perdue.</p><div class="form-actions">${btn('fermer', 'Continuer à jouer', 'secondary') + btn('terminer', 'Fermer le jeu', 'primary', gid(g))}</div>`);
  } else if (st === 'erreur') {
    openDialog('Le jeu a besoin d’être réparé', duck('error-duck', true) + `<p>Le roi est vexé. Un fichier manque ou le jeu n’a pas démarré. ${E.K.magasin ? 'Réessaie. Si ça continue, réinstalle-le depuis le Microsoft Store.' : 'La réparation retélécharge le jeu et garde tes sauvegardes.'}</p><div class="form-actions">${btn('fermer', 'Annuler', 'secondary') + btn('reessayer', E.K.magasin ? 'Réessayer' : 'Réparer', 'primary', gid(g))}</div>`);
  }
}
function showGallery(g, n) {
  slideGame = g;
  slide = (n + g.photos.length) % g.photos.length;
  const v = g.photos[slide];
  openDialog(
    (E.photos[v] || g.titre) + ' · ' + (slide + 1) + ' / ' + g.photos.length,
    art(v, 'full-image', E.photos[v] || g.titre) +
      (g.photos.length > 1
        ? `<div class="gallery-controls">${ib('precedente', 'prev', 'Capture précédente') + ib('suivante', 'next', 'Capture suivante')}</div>`
        : ''),
    'lightbox'
  );
}
function newsPanel() {
  const g = E.jeux[0];
  openDialog('Actualités du jeu', '<div class="stories">' + actualites(g) + '</div>', 'wide-dialog');
}
function resetFilter() {
  query = '';
  genre = '';
  onlyInstalled = false;
  sort = isLibrary ? state.tri : 'recent';
}
document.addEventListener('submit', (ev) => {
  ev.preventDefault();
  if (
    ev.target.id === 'signalement' ||
    ev.target.hasAttribute('data-kd-form') ||
    ev.target.hasAttribute('data-settings-form')
  )
    return;
  const form = ev.target,
    values = new FormData(form);
  if (form.id === 'test-retour') {
    const b = form.querySelector('[type=submit]'); b.disabled = true;
    appelKD('studio.retour', form.dataset.game, values.get('titre'), values.get('texte')).then((r) => { b.disabled = false; if (r.ok) { dialog.close(); notify('Retour envoyé, merci !'); } else form.querySelector('.kd-error').textContent = r.texte; });
    return;
  }
  if (form.id === 'code-beta') {
    appelKD('jeux.debloquer', values.get('code')).then((r) => { if (r.ok) { dialog.close(); notify('Code accepté, bon test !'); proposerJeu(E.jeux.find((j) => r.valeur?.includes?.(j.titre))); } else form.querySelector('.kd-error').textContent = r.texte; });
    return;
  }
  if (form.id === 'filtrer') {
    genre = values.get('genre');
    onlyInstalled = values.has('installe');
  } else if (form.id === 'collection') {
    const nom = values.get('nom').trim(),
      id = 'collection-' + state.collections.length;
    if (!nom || state.collections.some((x) => x.nom.toLowerCase() === nom.toLowerCase())) {
      const input = form.elements.nom;
      input.setCustomValidity('Donne un nom unique à cette collection.');
      input.reportValidity();
      return;
    }
    state.collections.push({ id, nom, jeux: form.dataset.id ? [form.dataset.id] : [] });
    if (!form.dataset.id) state.onglet = id;
    notify('Collection créée.');
  }
  save();
  dialog.close();
  render();
});
document.addEventListener('input', (ev) => {
  if (ev.target.id === 'recherche') {
    query = ev.target.value;
    refreshResults();
  }
  if (ev.target.name === 'nom') ev.target.setCustomValidity('');
});
document.addEventListener('change', (ev) => {
  if (ev.target.id === 'tri') {
    sort = ev.target.value;
    if (isLibrary) {
      state.tri = sort;
      save();
    }
    refreshResults();
  }
});
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  const { action, id, val } = el.dataset,
    g = id ? byId(id) : current();
  if (friendAction(action, id, val, ev, el) || newActions(action, id)) return;
  switch (action) {
    case 'fermer':
      dialog.close();
      break;
    case 'en-ligne':
      notify('Je cherche le réseau…');
      appelKD('amis.sync').then((r) => { if (!r.ok) notify('Toujours pas de réseau.'); });
      break;
    case 'app-pc':
      installerApp();
      break;
    case 'app-ouvrir':
      dialog.close(); window.KDApp?.ouvrir();
      break;
    case 'app-telecharger':
      appelKD('launcher.telecharger');
      openDialog('Ouvre le fichier', aideInstallation() + btn('fermer', 'Compris', 'primary'));
      setTimeout(() => window.KDApp?.fleche(), 900);
      break;
    case 'etat-jeu':
      run(g);
      break;
    case 'test-invitation':
      ouvrirInvitation(g);
      break;
    case 'test-reponse':
      appelKD('studio.invitation', g.id, val === 'oui').then((r) => { dialog.close(); notify(!r.ok ? r.texte : val === 'oui' ? 'Bienvenue dans le test !' : 'Invitation refusée.'); if (r.ok && val === 'oui') proposerJeu(g); });
      break;
    case 'test-retour':
      openDialog('Envoyer un retour', `<p>Dis-nous ce qui bloque, ce qui est trop dur ou ce que tu as aimé dans ${g.titre}.</p><form id="test-retour" data-game="${g.id}"><label>Titre<input type="text" name="titre" maxlength="70" required placeholder="Je reste bloqué à l’étage 2"></label><label>Détails<textarea name="texte" rows="5" maxlength="1600" required placeholder="Ce que tu faisais, ce qui s’est passé"></textarea></label><div class="kd-error" role="alert"></div>${formButtons('Envoyer')}</form>`, 'member-modal');
      break;
    case 'code-beta':
      openDialog('Code bêta', `<p>Entre le code reçu pour tester ${g.titre} avant tout le monde.</p><form id="code-beta"><label>Code<input type="text" name="code" maxlength="40" required autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX"></label><div class="kd-error" role="alert"></div>${formButtons('Valider')}</form>`);
      break;
    case 'avis-lu':
      appelKD('studio.avisLu', Number(val)); dialog.close();
      break;
    case 'installer-ok':
      dialog.close();
      lancerAction('jeu.installer', g).then((ok) => { if (ok && page !== 'jeu') voirTelechargements(); });
      break;
    case 'changer-dossier':
      appelKD('jeux.choisirDossier').then(() => run(g));
      break;
    case 'barre-jouer': barrePrete = null; barreTelechargement(); run(g); break;
    case 'barre-fermer': barrePrete = null; barreTelechargement(); break;
    case 'dl-pause': appelKD('jeu.pause', g.id); break;
    case 'dl-reprendre': appelKD('jeu.reprendre', g.id); break;
    case 'dl-annuler': appelKD('jeu.annuler', g.id); break;
    case 'maj-installer': appelKD('maj.installer'); break;
    case 'terminer': dialog.close(); appelKD('jeu.quitter', g.id); break;
    case 'reessayer': dialog.close(); lancerAction('jeu.reparer', g); break;
    case 'options-jeu':
      gameMenu(g, ev, el);
      break;
    case 'favori':
      state.favoris = toggle(state.favoris, g.id);
      save();
      dialog.close();
      render();
      notify(favorite(g) ? 'Ajouté aux favoris.' : 'Retiré des favoris.');
      break;
    case 'masquer':
      state.masques = toggle(state.masques, g.id);
      if (hasMember()) appelKD('compte.masquer', g.id, state.masques.includes(g.id));
      save();
      dialog.close();
      render();
      notify(
        state.masques.includes(g.id)
          ? 'Jeu masqué dans la bibliothèque.'
          : 'Jeu affiché dans la bibliothèque.'
      );
      break;
    case 'raccourci':
      dialog.close();
      appelKD('jeu.raccourci', g.id).then((r) => notify(r.ok && r.valeur ? 'Raccourci créé sur le bureau.' : 'Impossible de créer le raccourci.'));
      break;
    case 'dossier':
      dialog.close();
      appelKD('jeu.dossier', g.id);
      break;
    case 'supprimer':
      openDialog('Désinstaller ' + g.titre + ' ?', `<p>Le jeu sera effacé de ce PC. Tes sauvegardes et ton temps de jeu sont conservés, et tu pourras le réinstaller quand tu veux.</p><div class="form-actions">${btn('fermer', 'Annuler', 'secondary') + btn('confirmer-suppression', 'Désinstaller', 'primary', gid(g))}</div>`);
      break;
    case 'confirmer-suppression':
      dialog.close();
      lancerAction('jeu.desinstaller', g).then((ok) => ok && notify(g.titre + ' est désinstallé.'));
      break;
    case 'collections':
      collectionPanel();
      break;
    case 'ranger':
      collectionPanel(g);
      break;
    case 'classer': {
      const coll = state.collections.find((v) => v.id === val);
      coll.jeux = toggle(coll.jeux, g.id);
      save();
      dialog.close();
      render();
      notify(coll.jeux.includes(g.id) ? 'Ajouté à la collection.' : 'Retiré de la collection.');
      break;
    }
    case 'onglet':
      tab = val;
      render();
      break;
    case 'section':
      state.onglet = val;
      save();
      dialog.close();
      render();
      break;
    case 'boutique-section':
      storeTab = val;
      render();
      break;
    case 'vue':
      state.vue = val;
      save();
      render();
      break;
    case 'filtres':
      filterPanel();
      break;
    case 'effacer':
      state.onglet = 'tous';
      save();
      resetFilter();
      render();
      break;
    case 'effacer-filtres':
      genre = '';
      onlyInstalled = false;
      dialog.close();
      render();
      break;
    case 'zoom':
      showGallery(g, Number(val));
      break;
    case 'precedente':
    case 'suivante':
      showGallery(slideGame, slide + (action === 'precedente' ? -1 : 1));
      dialog.querySelector('[data-action="' + action + '"]').focus();
      break;
    case 'projection':
      openDialog(
        'Bande-annonce · ' + g.titre,
        `<p>Bande-annonce officielle.</p><video controls playsinline preload="metadata" autoplay aria-label="Bande-annonce du jeu" src="${root}images/apercu.mp4"></video>`,
        'lightbox'
      );
      break;
    case 'alerte':
      state.alertes = toggle(state.alertes, E.bientot.id);
      save();
      render();
      notify(state.alertes.length ? 'Rappel enregistré.' : 'Rappel annulé.');
      break;
    case 'articles':
      newsPanel();
      break;
    case 'article': {
      const a = g.actus[Number(val)];
      openDialog(
        a.titre,
        art(a.image, 'news-art') + `<small>${a.type} · ${a.date}</small><p>${a.texte}</p>`
      );
      break;
    }
    case 'aide': {
      const t = { son: ['Je n’entends rien', 'Vérifie le volume de Windows et le casque choisi, puis relance le jeu. Le volume du jeu se règle aussi dans ses paramètres.'], lent: ['Le jeu rame', 'Baisse la qualité graphique dans les paramètres du jeu, ferme les autres programmes et mets à jour ta carte graphique.'], bloque: ['Le jeu ne démarre pas', 'Redémarre ton PC, puis utilise « Réparer » si le bouton apparaît. En dernier recours, désinstalle et réinstalle le jeu : tes sauvegardes restent.'] }[val];
      showInfo(t[0], t[1]);
      break;
    }
    case 'telechargements':
      voirTelechargements();
      break;
  }
});
dialog.addEventListener('click', (e) => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    dialog.close();
});
dialog.addEventListener('close', () => {
  if (!dialog.open) {
    dialog.querySelector('video')?.pause();
    dialog.innerHTML = '';
  }
});
function context(ev) {
  const tile = ev.target.closest('[data-game]');
  if (!tile || dialog.open) return;
  ev.preventDefault();
  tile.querySelector('[data-action="options-jeu"]')?.focus({ preventScroll: true });
  gameMenu(byId(tile.dataset.game), ev, tile.querySelector('[data-action="options-jeu"]') || tile);
}
document.addEventListener('contextmenu', context);
document.addEventListener('keydown', (ev) => {
  if (dialog.open) {
    if (
      dialog.classList.contains('lightbox') &&
      ['ArrowLeft', 'ArrowRight'].includes(ev.key) &&
      dialog.querySelector('.gallery-controls')
    ) {
      ev.preventDefault();
      showGallery(slideGame, slide + (ev.key === 'ArrowLeft' ? -1 : 1));
      return;
    }
    const items = $$('.menu-item:not(:disabled)');
    if (items.length && ['ArrowUp', 'ArrowDown'].includes(ev.key)) {
      ev.preventDefault();
      items[
        (items.indexOf(document.activeElement) + (ev.key === 'ArrowUp' ? -1 : 1) + items.length) %
          items.length
      ].focus();
    }
    return;
  }
  if ((ev.key === 'F10' && ev.shiftKey) || ev.key === 'ContextMenu') context(ev);
});
window.addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
render();
// À l'arrivée sur l'accueil : invitation, puis installation, sans rien avoir à chercher.
window.addEventListener('load', () => { setTimeout(proposer, 400); setTimeout(proposer, 3500, true); });

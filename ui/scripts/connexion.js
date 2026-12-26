'use strict';
const cfg = E.compte;
let step = 'connexion',
  mode = 'creation',
  provider = '',
  pseudo = '',
  address = '',
  chosen = cfg.avatar,
  secoursRestants = 0,
  motdepasse = '',
  pending = false,
  alertText = '';
const command = (name, text, cls = 'inline-link', attrs = '') => btn(name, text, cls, attrs);
const backTo = (action = 'retour') => command(action, icon('back', 18) + ' Retour', 'back-auth');
const continueButton = (text) =>
  `<button type="submit" class="primary auth-submit">${text} ${icon('right', 22)}</button>`;
const feedback = () => '<div class="auth-error" role="alert" id="erreur"></div>';
function field(id, title, type, placeholder, symbol, value = '', aside = '') {
  const password = type === 'password';
  return `<div class="auth-field"><div><label for="${id}">${title}</label>${aside}</div>
 <div class="entry">${icon(symbol, 20)}<input name="${id}" id="${id}" type="${type}" placeholder="${esc(placeholder)}" value="${esc(value)}" maxlength="${id === 'pseudo' ? 20 : 200}" aria-describedby="erreur" spellcheck="false" autocapitalize="off" autocomplete="off" required>
 ${password ? ib('voir-mdp', 'eye', 'Afficher le mot de passe', 'data-val="' + id + '" aria-pressed="false"') : ''}</div></div>`;
}
const mail = () => field('email', 'Adresse e-mail', 'email', 'nom@exemple.fr', 'mail', address);
const pass = () =>
  field(
    'nouveau',
    'Nouveau mot de passe KING DUCK',
    'password',
    cfg.minLongueur + ' caractères minimum',
    'lock'
  );
function providers() {
  const actifs = cfg.fournisseurs.filter(([id]) => (E.K.fournisseurs || []).includes(id));
  if (!actifs.length) return '';
  return `<div class="divide"><span>ou continuer avec</span></div><div class="providers">${actifs.map(([id, text]) => command('fournisseur', providerIcon(id) + `<span>${text}</span>`, 'provider', label('Continuer avec ' + text) + (id === 'google' ? ' aria-description="Compte Google, y compris Gmail"' : '') + ' data-val="' + id + '"')).join('')}</div>`;
}
function login() {
  return `<h1>Connexion</h1>
 <p class="subtitle">Pas encore de compte ? ${command('creer', 'Créer un compte')}</p>
 ${alertText ? `<div role="status" class="auth-success">${icon('ok')}${alertText}</div>` : ''}
 <form id="connexion" novalidate autocomplete="off">
 ${mail()}${field('mdp', 'Mot de passe', 'password', 'Ton mot de passe KING DUCK', 'lock', '', command('oubli', 'Mot de passe oublié ?', 'forgot'))}
 ${feedback()}${continueButton('Se connecter')}</form>
 ${providers()}
  ${sansCompte()}`;
}
function signup() {
  return `<h1>Créer un compte</h1>
 <p class="subtitle">${provider ? command('annuler-profil', 'Utiliser un autre compte') : 'Déjà membre ? ' + command('accueil-auth', 'Se connecter')}</p>
 ${provider ? `<div class="linked">${icon('ok', 18)} Compte vérifié. Il ne reste que ton pseudo.</div>` : ''}
 <form id="inscription" novalidate autocomplete="off">
 ${provider ? '' : mail()}
 ${field('pseudo', 'Pseudo', 'text', 'Pseudo public, sans coordonnées', 'user', pseudo)}
 ${provider ? '' : pass()}
 <div class="policies"><label><input id="age" name="age" type="checkbox" required>J’ai au moins ${cfg.age} ans.</label>
 <div><label><input required name="accord" id="accord" type="checkbox" aria-label="J’accepte la charte">J’accepte la</label> ${command('charte', 'charte')}. ${command('confidentialite', 'Confidentialité')}</div></div>
 ${feedback()}${continueButton(provider ? 'Choisir mon avatar' : 'Créer mon compte')}</form>
 ${provider ? '' : providers()}
`;
}
function forgotten() {
  return `${backTo()}<h1>Mot de passe oublié ?</h1><p class="subtitle">Indique l’adresse de ton compte KING DUCK pour recevoir un code de réinitialisation.</p>
 <form id="oubli" novalidate autocomplete="off">${mail()}${feedback()}${continueButton('Recevoir un code')}</form>
 <div class="test-line">${icon('mail', 17)}Pense à regarder dans les courriers indésirables.</div>`;
}
function confirmEmail() {
  const two = mode === 'double', secours = two && recoveryMode;
  return `${backTo()}<h1>${secours ? 'Code de secours' : two ? 'Double authentification' : 'Vérifie ton e-mail'}</h1>
 <p class="subtitle">${secours ? 'Utilise un des codes gardés à l’activation. La double authentification sera ensuite désactivée, tu pourras la remettre avec ton nouveau téléphone.' : two ? 'Le code est dans ton application, par exemple Google Authenticator, sur ton téléphone. <b>Aucun e-mail n’est envoyé.</b>' : 'Un code à six chiffres a été envoyé à <b>' + esc(address) + '</b>. Regarde aussi dans les courriers indésirables.'}</p>
 <form id="verification" novalidate autocomplete="off"><label for="code">${secours ? 'Code de secours' : 'Code de vérification'}</label>
 <input id="code" name="code" type="text" inputmode="${secours ? 'text' : 'numeric'}" class="${secours ? 'backup-input' : ''}" autocomplete="off" spellcheck="false" maxlength="${secours ? 14 : 6}" required aria-describedby="erreur" placeholder="${secours ? 'XXXX-XXXX-XXXX' : '000000'}">
 ${feedback()}${continueButton('Vérifier le code')}</form>
 ${two ? (secoursRestants || secours ? command('a2f-secours', secours ? 'Utiliser mon application' : 'Utiliser un code de secours', 'resend') : '') : command('renvoyer', 'Renvoyer le code', 'resend')}`;
}
function newPassword() {
  return `${backTo()}<h1>Nouveau mot de passe</h1><p class="subtitle">Choisis un mot de passe réservé à KING DUCK. Les autres appareils seront déconnectés.</p>
 <form id="reinitialisation" autocomplete="off" novalidate>${pass()}${field('confirmation', 'Confirme ton mot de passe', 'password', 'Répète le mot de passe', 'lock')}${feedback()}${continueButton('Modifier le mot de passe')}</form>`;
}
function chooseAvatar() {
  return `<h1>Choisis ton avatar</h1><p class="subtitle">Bienvenue, <strong>${esc(pseudo)}</strong>. Ton profil est privé par défaut.</p>
 <form id="choisir-avatar"><fieldset class="avatar-list"><legend class="sr">Choisis un avatar</legend>${cfg.avatars.map((name, i) => `<label class="choice"><input type="radio" name="avatar" value="${i}" ${i === chosen ? 'checked' : ''}>${portrait(i)}<span>${name}</span></label>`).join('')}</fieldset>
 ${continueButton('Entrer dans KING DUCK')}</form>`;
}
const views = {
  connexion: login,
  inscription: signup,
  oubli: forgotten,
  verification: confirmEmail,
  reinitialisation: newPassword,
  avatar: chooseAvatar,
};
function show(next, first = false) {
  step = next;
  pending = false;
  document.body.dataset.step = step;
  main.innerHTML = `<div class="stage">${views[step]()}</div>`;
  document.title = $('h1').textContent + ' · KING DUCK';
  if (!first) {
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  alertText = '';
}
function fail(id, text) {
  const f = $('#' + id);
  f.setAttribute('aria-invalid', 'true');
  $('#erreur').innerHTML = icon('warning', 17) + '<span>' + esc(text) + '</span>';
  f.focus();
}
const sansCompte = () => cfg.obligatoire && !state.horsligne ? '' : `<div class="test-line">${icon(cfg.obligatoire ? 'wifi' : 'info', 16)}<span>${cfg.obligatoire ? 'Pas de réseau.' : E.K.magasin ? 'Pas besoin de compte.' : 'Juste envie de regarder ?'}</span>${command('invite', E.K.magasin ? 'Jouer sans compte' : 'Continuer sans compte', 'inline-link')}</div>`;
function verify(modeToUse) { recoveryMode = false; mode = modeToUse; show('verification'); $('#code')?.focus(); }
function entrer(guest = false) {
  motdepasse = ''; address = '';
  try { sessionStorage.setItem(key, JSON.stringify({ invite: guest, onglet: 'tous' })); } catch {}
  location.replace(href(prefs.demarrage));
}
function startOver() { address = ''; pseudo = ''; provider = ''; motdepasse = ''; chosen = cfg.avatar; show('connexion'); }
// Étape suivante décidée par le serveur de comptes.
function suivre(v) {
  if (v.etape === 'fini') return entrer();
  if (v.etape === 'code') return verify('creation');
  if (v.etape === 'a2f') { secoursRestants = v.secours; const etait = mode; verify('double'); if (etait === 'mdp') apresDouble = 'mdp'; return; }
  if (v.etape === 'mdp') return show('reinitialisation');
  if (v.etape === 'profil') { if (pseudo) return show('avatar'); provider = 'oui'; return show('inscription'); }
}
let apresDouble = '';
async function travail(button, methode, args, champ, suite) {
  if (pending) return; pending = true; const texte = button.innerHTML; button.innerHTML = '<span class="spinner"></span> Un instant…'; button.setAttribute('aria-busy', 'true'); main.inert = true;
  const r = await appelKD(methode, ...args); main.inert = false; pending = false;
  if (r.ok) return suite(r.valeur);
  if (button.isConnected) { button.innerHTML = texte; button.removeAttribute('aria-busy'); }
  if (r.code === 'email_not_confirmed') { await appelKD('compte.renvoyer', address, 'creation'); verify('creation'); notify('Un nouveau code vient de partir.'); return; }
  if (['pseudo_pris', 'pseudo_invalide'].includes(r.code)) { if (step === 'avatar') { provider = 'oui'; show('inscription'); } champ = 'pseudo'; }
  if (champ && $('#' + champ)) fail(champ, r.texte); else if (dialog.open || !$('#erreur')) { openDialog('KING DUCK', '<p>' + esc(r.texte) + '</p>' + command('fermer', 'Fermer', 'secondary compact'), 'auth-modal'); } else $('#erreur').innerHTML = icon('warning', 17) + '<span>' + esc(r.texte) + '</span>';
}
function surConnexion(type) { if (['fournisseurs', 'horsligne'].includes(type)) { state.horsligne = E.K.horsligne; if (step === 'connexion' && !$('#email')?.value && !pending) show('connexion', true); } }
function reportValue(ev) {
  const tgt = ev.target; if (!tgt.matches('input')) return; tgt.removeAttribute('aria-invalid'); if ($('#erreur')) $('#erreur').replaceChildren();
  if (tgt.id === 'code') tgt.value = recoveryMode && mode === 'double' ? rescueFormat(tgt.value) : tgt.value.replace(/\D/g, '');
}
main.addEventListener('input', reportValue);
main.addEventListener('submit', (ev) => {
  ev.preventDefault(); if (pending) return;
  const f = ev.target, go = ev.submitter || f.querySelector('[type=submit]'), v = (k) => f.elements[k].value;
  if (f.elements.email) {
    const e = f.elements.email; if (!e.value || e.validity.typeMismatch || !e.value.split('@').pop().includes('.')) return fail('email', 'Entre une adresse e-mail valide.'); address = e.value.trim().toLowerCase();
  }
  if (step === 'connexion') { if (!v('mdp')) return fail('mdp', 'Entre ton mot de passe KING DUCK.'); mode = 'connexion'; return travail(go, 'compte.connexion', [address, v('mdp')], 'mdp', suivre); }
  if (step === 'inscription') {
    pseudo = v('pseudo').trim(); if (!aliasKD(pseudo)) return fail('pseudo', 'Choisis un pseudo de 3 à 20 caractères, avec une lettre et sans coordonnées.');
    if (!provider && v('nouveau').length < cfg.minLongueur) return fail('nouveau', 'Utilise au moins ' + cfg.minLongueur + ' caractères.');
    if (!f.elements.age.checked) return fail('age', 'Il faut avoir au moins ' + cfg.age + ' ans pour créer un compte.');
    if (!f.elements.accord.checked) return fail('accord', 'Accepte la charte pour continuer.');
    if (provider) return travail(go, 'compte.pseudoLibre', [pseudo], 'pseudo', () => show('avatar'));
    mode = 'creation'; return travail(go, 'compte.inscription', [address, v('nouveau'), pseudo], '', suivre);
  }
  if (step === 'oubli') { mode = 'mdp'; return travail(go, 'compte.oubli', [address], 'email', () => verify('mdp')); }
  if (step === 'verification') {
    const c = v('code').trim();
    if (mode === 'double') { if (c.length < (recoveryMode ? 14 : 6)) return fail('code', 'Entre le code en entier.'); return travail(go, recoveryMode ? 'compte.secours' : 'compte.a2f', [c], 'code', (r) => { if (apresDouble === 'mdp') { apresDouble = ''; return show('reinitialisation'); } suivre(r); }); }
    if (c.length !== 6) return fail('code', 'Entre les six chiffres du code.');
    return travail(go, 'compte.verifier', [address, c, mode], 'code', suivre);
  }
  if (step === 'reinitialisation') {
    if (v('nouveau').length < cfg.minLongueur) return fail('nouveau', 'Utilise au moins ' + cfg.minLongueur + ' caractères.'); if (v('nouveau') !== v('confirmation')) return fail('confirmation', 'Les deux mots de passe sont différents.');
    return travail(go, 'compte.nouveauMdp', [v('nouveau')], 'nouveau', suivre);
  }
  if (step === 'avatar') { chosen = Number(new FormData(f).get('avatar')); return travail(go, 'compte.creerProfil', [pseudo, chosen], '', () => entrer()); }
});
const providerName = (id) => cfg.fournisseurs.find((x) => x[0] === id)[1];
function initMotion() {
  applyPreferences(); const motion = $('.motion'), noMotion = prefs.reduit || !prefs.animations, txt = noMotion ? 'Activer les animations' : 'Réduire les animations';
  motion.innerHTML = icon(noMotion ? 'play' : 'pause', 18); motion.setAttribute('aria-label', txt); motion.title = txt;
}
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]'); if (!el) return; const { action, val } = el.dataset;
  if (action === 'annuler-externe') { appelKD('compte.annulerExterne'); return; } if (pending) return;
  switch (action) {
    case 'fermer': dialog.close(); break;
    case 'invite': entrer(true); break;
    case 'creer': provider = ''; pseudo = ''; address = ''; show('inscription'); break;
    case 'accueil-auth': startOver(); break;
    case 'annuler-profil': appelKD('compte.deconnexion', false).then(startOver); break;
    case 'oubli': address = $('#email').value; show('oubli'); break;
    case 'retour': if (step === 'verification' && mode === 'creation') show('inscription'); else if (step === 'verification' && mode === 'mdp') show('oubli'); else appelKD('compte.deconnexion', false).then(() => show('connexion')); break;
    case 'voir-mdp': {
      const input = $('#' + val), reveal = input.type === 'password'; input.type = reveal ? 'text' : 'password'; el.innerHTML = icon(reveal ? 'hide' : 'eye'); el.setAttribute('aria-pressed', String(reveal)); el.title = reveal ? 'Masquer le mot de passe' : 'Afficher le mot de passe'; el.setAttribute('aria-label', el.title); break;
    }
    case 'a2f-secours': recoveryMode = !recoveryMode; show('verification'); $('#code').focus(); break;
    case 'renvoyer': el.disabled = true; appelKD('compte.renvoyer', address, mode).then((r) => { notify(r.ok ? 'Nouveau code envoyé.' : r.texte); setTimeout(() => { el.disabled = false; }, 20000); }); break;
    case 'charte': case 'confidentialite': openDialog(action === 'charte' ? 'Charte KING DUCK' : 'Confidentialité', `<div class="kd-texte">${(action === 'charte' ? cfg.charte : cfg.prive).map((t) => '<p>' + esc(t) + '</p>').join('')}</div>${command('fermer', 'Fermer', 'secondary compact')}`, 'auth-modal'); break;
    case 'fournisseur': {
      pending = true; mode = 'connexion'; pseudo = '';
      openDialog('Continuer avec ' + providerName(val), `<p>La page de ${providerName(val)} vient de s’ouvrir dans ton navigateur. Connecte-toi là-bas, puis reviens ici.</p><p><span class="spinner"></span> En attente…</p>${command('annuler-externe', 'Annuler', 'secondary compact')}`, 'auth-modal');
      appelKD('compte.externe', val).then((r) => { pending = false; dialog.close(); if (r.ok) suivre(r.valeur); else if (r.code !== 'annule') notify(r.texte); }); break;
    }
    case 'animations': prefs.reduit = !(prefs.reduit || !prefs.animations); if (!prefs.reduit) prefs.animations = true; storePrefs(); initMotion(); break;
  }
});
dialog.addEventListener('cancel', () => { if (pending) appelKD('compte.annulerExterne'); });
window.addEventListener('pagehide', () => main.querySelectorAll('input').forEach((n) => (n.value = '')));
initMotion();
show('connexion', true);

'use strict';
/* Compte KING DUCK sur le site : le même que dans le launcher. */
const LAUNCHER_PRET = false; // passe à true quand l'installateur est en ligne sur GitHub
const INSTALLATEUR = 'https://github.com/Itototoitow/king-duck/releases/latest/download/KING_DUCK_Installation.exe';
const sb = supabase.createClient('https://ftbuxbcqbagizukgcqvl.supabase.co', 'sb_publishable_BZQ9SCtd6SwRFsbUNZWS-Q_RHTGGpxd', { auth: { detectSessionInUrl: false, storageKey: 'king-duck' } });
const $ = (s) => document.querySelector(s), vue = $('#vue');
const windows = /Windows NT/.test(navigator.userAgent), pret = LAUNCHER_PRET || new URLSearchParams(location.search).has('essai');
const memo = { lire: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, ecrire: (k, v) => { try { localStorage.setItem(k, v); } catch { /* navigation privée */ } } };
const TEXTES = {
  invalid_credentials: 'E-mail ou mot de passe incorrect.', otp_expired: 'Code incorrect ou expiré. Demande un nouveau code.', weak_password: 'Ce mot de passe est trop facile à deviner. Choisis-en un plus long.',
  same_password: 'Choisis un mot de passe différent de l’ancien.', user_already_exists: 'Cette adresse a déjà un compte. Connecte-toi.', email_exists: 'Cette adresse a déjà un compte. Connecte-toi.', over_email_send_rate_limit: 'Trop d’e-mails demandés. Réessaie un peu plus tard.',
  over_request_rate_limit: 'Trop d’essais. Attends quelques minutes.', email_address_invalid: 'Cette adresse e-mail n’est pas acceptée.', mfa_verification_failed: 'Code incorrect. Vérifie l’heure de ton téléphone et réessaie.', user_banned: 'Ce compte est suspendu.',
  pseudo_pris: 'Ce pseudo est déjà pris.', pseudo_invalide: 'Ce pseudo n’est pas possible. Prends 3 à 20 caractères, avec une lettre et sans coordonnées.', trop_de_demandes: 'Doucement ! Attends un peu avant de réessayer.', secours: 'Code de secours incorrect ou déjà utilisé.',
};
let email = '', pseudo = '', motif = 'signup', vientDeSeConnecter = false;
const dire = (e) => TEXTES[e?.code] || TEXTES[e?.message] || (e?.name === 'AuthRetryableFetchError' || /fetch/i.test(e?.message || '') ? 'Pas de connexion à KING DUCK. Vérifie ton réseau et réessaie.' : 'Quelque chose a coincé. Réessaie dans un instant.');
const ok = ({ data, error }) => { if (error) throw error; return data; };
const refus = (code) => { throw { code }; };
const champ = (id, texte, type, auto, aide = '', plus = '') => `<label>${texte}<input id="${id}" name="${id}" type="${type}" autocomplete="${auto}" required ${plus}>${aide ? `<span class="aide">${aide}</span>` : ''}</label>`;
const bouton = (t) => `<p class="erreur" role="alert" hidden></p><button class="bouton">${t}</button>`;
const lien = (a, t) => `<button type="button" class="lien" data-aller="${a}">${t}</button>`;
const MDP = 'minlength="10"', CASES = `<label class="case"><input type="checkbox" required><span>J’ai au moins 15 ans.</span></label><label class="case"><input type="checkbox" required><span>J’accepte la <button type="button" class="lien" data-charte>charte</button> et j’ai lu la page <a href="/confidentialite" target="_blank">Confidentialité</a>.</span></label>`;
const PSEUDO = champ('pseudo', 'Pseudo', 'text', 'nickname', 'De 3 à 20 caractères. Tout le monde peut le voir.', 'minlength="3" maxlength="20"');
const ECRANS = {
  inscription: () => `<h1>Créer un compte</h1><p>Il est gratuit, et c’est le même dans le launcher.</p><form>${champ('email', 'Adresse e-mail', 'email', 'email')}${PSEUDO}${champ('mdp', 'Mot de passe', 'password', 'new-password', '10 caractères minimum.', MDP)}${CASES}${bouton('Créer mon compte')}</form><div class="sous">${lien('connexion', 'J’ai déjà un compte')}</div>`,
  connexion: () => `<h1>Se connecter</h1><form>${champ('email', 'Adresse e-mail', 'email', 'email')}${champ('mdp', 'Mot de passe', 'password', 'current-password')}${bouton('Me connecter')}</form><div class="sous">${lien('inscription', 'Créer un compte')}${lien('oubli', 'Mot de passe oublié')}</div>`,
  oubli: () => `<h1>Mot de passe oublié</h1><p>On t’envoie un code par e-mail.</p><form>${champ('email', 'Adresse e-mail', 'email', 'email')}${bouton('Recevoir un code')}</form><div class="sous">${lien('connexion', 'Retour')}</div>`,
  code: () => `<h1>Regarde tes e-mails</h1><p>On a envoyé un code à 6 chiffres à <strong data-email></strong>. Regarde aussi dans les spams.</p><form>${champ('code', 'Code', 'text', 'one-time-code', '', 'inputmode="numeric" pattern="[0-9 ]{6,7}" maxlength="7"')}${bouton('Valider')}</form><div class="sous"><button type="button" class="lien" data-renvoyer>Renvoyer le code</button>${lien('inscription', 'Changer d’adresse')}</div>`,
  a2f: () => `<h1>Double authentification</h1><p>Entre le code de ton application, ou un code de secours.</p><form>${champ('code', 'Code', 'text', 'one-time-code', '', 'maxlength="20"')}${bouton('Valider')}</form><div class="sous"><button type="button" class="lien" data-sortir>Annuler</button></div>`,
  nouveau: () => `<h1>Nouveau mot de passe</h1><form>${champ('mdp', 'Mot de passe', 'password', 'new-password', '10 caractères minimum.', MDP)}${bouton('Enregistrer')}</form>`,
  profil: () => `<h1>Choisis ton pseudo</h1><form>${PSEUDO}${CASES}${bouton('Continuer')}</form><div class="sous"><button type="button" class="lien" data-sortir>Me déconnecter</button></div>`,
  espace: () => `<h1>Salut <span data-pseudo></span> !</h1><div id="launcher-bloc"></div><div class="sous"><button type="button" class="lien" data-sortir>Me déconnecter</button></div>`,
};
let ecran = '';
function aller(nom) {
  ecran = nom; vue.innerHTML = ECRANS[nom](); if ($('[data-email]')) $('[data-email]').textContent = email; if (email && $('#email')) $('#email').value = email; if (pseudo && $('#pseudo')) $('#pseudo').value = pseudo;
  if (nom === 'espace') espace(); else if (nom !== 'inscription' || vientDeSeConnecter) $('input')?.focus();
}
function erreur(t, info) { const p = $('.erreur'); if (p) { p.textContent = t; p.hidden = !t; p.setAttribute('role', info ? 'status' : 'alert'); } }
async function verifierPseudo() { const r = ok(await sb.rpc('pseudo_libre', { p_pseudo: pseudo })); if (r === 'pris') refus('pseudo_pris'); if (r !== 'libre') refus('pseudo_invalide'); }
async function creerProfil() { ok(await sb.rpc('creer_profil', { p_pseudo: pseudo, p_avatar: 4, p_accord: true })); }
async function suite() {
  const n = ok(await sb.auth.mfa.getAuthenticatorAssuranceLevel()); if (n.nextLevel === 'aal2' && n.currentLevel !== 'aal2') return aller('a2f');
  if (motif === 'recovery') return aller('nouveau');
  const r = ok(await sb.rpc('synchroniser', { p_jeu: null })); if (!r?.profil) return aller('profil'); pseudo = r.profil.pseudo; aller('espace');
}
const ENVOI = {
  async inscription(v) { email = v('email').trim().toLowerCase(); pseudo = v('pseudo').trim(); motif = 'signup'; await verifierPseudo(); const d = ok(await sb.auth.signUp({ email, password: v('mdp') })); if (d.user && !d.user.identities?.length) refus('user_already_exists'); aller('code'); },
  async connexion(v) {
    email = v('email').trim().toLowerCase(); motif = 'signup'; const { error } = await sb.auth.signInWithPassword({ email, password: v('mdp') });
    if (error?.code === 'email_not_confirmed') { pseudo = ''; await sb.auth.resend({ type: 'signup', email }); return aller('code'); } if (error) throw error; await suite();
  },
  async oubli(v) { email = v('email').trim().toLowerCase(); motif = 'recovery'; ok(await sb.auth.resetPasswordForEmail(email)); aller('code'); },
  async code(v) {
    ok(await sb.auth.verifyOtp({ email, token: v('code').replace(/\D/g, ''), type: motif }));
    if (motif === 'signup' && pseudo) { try { await creerProfil(); } catch (e) { aller('profil'); return erreur(dire(e)); } } await suite();
  },
  async a2f(v) {
    const c = v('code').trim();
    if (/^\d{6}$/.test(c.replace(/\s/g, ''))) { const f = ok(await sb.auth.mfa.listFactors()).totp[0]; ok(await sb.auth.mfa.challengeAndVerify({ factorId: f.id, code: c.replace(/\s/g, '') })); } else { if (!ok(await sb.rpc('utiliser_secours', { p_code: c }))) refus('secours'); await sb.auth.refreshSession(); }
    await suite();
  },
  async nouveau(v) { ok(await sb.auth.updateUser({ password: v('mdp') })); await sb.auth.signOut({ scope: 'others' }); motif = 'signup'; await suite(); },
  async profil(v) { pseudo = v('pseudo').trim(); await verifierPseudo(); await creerProfil(); await suite(); },
};
vue.addEventListener('submit', async (ev) => {
  ev.preventDefault(); const f = ev.target, b = f.querySelector('.bouton'); if (b.disabled) return; b.disabled = true; erreur(''); vientDeSeConnecter = true;
  try { await ENVOI[ecran]((k) => f.elements[k].value); } catch (e) { erreur(dire(e)); } finally { b.disabled = false; }
});
document.addEventListener('click', async (ev) => {
  const t = ev.target.closest('button'); if (!t) return;
  if (t.dataset.aller) aller(t.dataset.aller);
  if ('charte' in t.dataset) { ev.preventDefault(); $('#charte').showModal(); }
  if ('sortir' in t.dataset) { await sb.auth.signOut({ scope: 'local' }).catch(() => {}); pseudo = ''; motif = 'signup'; aller('connexion'); }
  if ('renvoyer' in t.dataset) { t.disabled = true; const { error } = motif === 'recovery' ? await sb.auth.resetPasswordForEmail(email) : await sb.auth.resend({ type: 'signup', email }); erreur(error ? dire(error) : 'Nouveau code envoyé.', !error); setTimeout(() => { t.disabled = false; }, 60000); }
  if (t.id === 'installer-pc' || t.id === 'oui') { $('#installer').close(); memo.ecrire('kd-launcher', 'oui'); installer(); }
  if (t.id === 'non') { $('#installer').close(); memo.ecrire('kd-launcher', 'plus-tard'); }
});
$('#installer').addEventListener('cancel', () => memo.ecrire('kd-launcher', 'plus-tard'));
/* La proposition d'installer : seulement sur PC Windows, et une seule fois. */
function espace() {
  $('[data-pseudo]').textContent = pseudo; const b = $('#launcher-bloc');
  if (!pret) { b.innerHTML = '<p>Ton compte est prêt. Le launcher KING DUCK arrive le 1er janvier 2027 sur PC Windows, et tu pourras le télécharger ici.</p>'; return; }
  if (!windows) { b.innerHTML = '<p>Ton compte est prêt. KING DUCK s’installe sur un PC Windows : ouvre <strong>kingduckstudios.com/compte</strong> sur ton PC pour le télécharger.</p>'; return; }
  b.innerHTML = '<p>Ton compte est prêt. Il te faut le launcher pour installer nos jeux et y jouer.</p><p><button class="bouton" id="installer-pc">Télécharger KING DUCK</button></p>';
  if (!memo.lire('kd-launcher')) $('#installer').showModal();
}
function installer() {
  location.href = INSTALLATEUR;
  $('#launcher-bloc').innerHTML = `<p><strong>Le téléchargement démarre.</strong></p><ol><li>Ouvre <strong>KING_DUCK_Installation.exe</strong> dans tes téléchargements.</li><li>Windows affichera sans doute « éditeur inconnu », car le launcher n’est pas encore signé. Clique sur <strong>Informations complémentaires</strong>, puis <strong>Exécuter quand même</strong>.</li><li>Connecte-toi avec le même compte.</li></ol><p><button class="lien" id="installer-pc">Relancer le téléchargement</button></p>`;
}
(async () => {
  try { const { data } = await sb.auth.getSession(); if (data.session) return await suite(); } catch (e) { aller('connexion'); return erreur(dire(e)); } aller('inscription');
})();

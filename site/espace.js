'use strict';
/* Compte KING DUCK sur le site : le même que dans le launcher. */
const LAUNCHER_PRET = false; // passe à true quand l'installateur est en ligne sur GitHub
const INSTALLATEUR = 'https://github.com/Itototoitow/king-duck/releases/latest/download/KING_DUCK_Installation.exe';
const sb = supabase.createClient('https://ftbuxbcqbagizukgcqvl.supabase.co', 'sb_publishable_BZQ9SCtd6SwRFsbUNZWS-Q_RHTGGpxd', { auth: { detectSessionInUrl: true, flowType: 'pkce', storageKey: 'king-duck' } });
const $ = (s) => document.querySelector(s), vue = $('#vue');
const windows = /Windows NT/.test(navigator.userAgent), pret = LAUNCHER_PRET || new URLSearchParams(location.search).has('essai');
const memo = { lire: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, ecrire: (k, v) => { try { localStorage.setItem(k, v); } catch { /* navigation privée */ } } };
const TEXTES = {
  invalid_credentials: 'E-mail ou mot de passe incorrect.', otp_expired: 'Code incorrect ou expiré. Demande un nouveau code.', weak_password: 'Ce mot de passe est trop facile à deviner. Choisis-en un plus long.',
  same_password: 'Choisis un mot de passe différent de l’ancien.', user_already_exists: 'Cette adresse a déjà un compte. Connecte-toi.', email_exists: 'Cette adresse a déjà un compte. Connecte-toi.', over_email_send_rate_limit: 'Trop d’e-mails demandés. Réessaie un peu plus tard.',
  over_request_rate_limit: 'Trop d’essais. Attends quelques minutes.', email_address_invalid: 'Cette adresse e-mail n’est pas acceptée.', mfa_verification_failed: 'Code incorrect. Vérifie l’heure de ton téléphone et réessaie.', user_banned: 'Ce compte est suspendu.',
  pseudo_pris: 'Ce pseudo est déjà pris.', pseudo_invalide: 'Ce pseudo n’est pas possible. Prends 3 à 20 caractères, avec une lettre et sans coordonnées.', trop_de_demandes: 'Doucement ! Attends un peu avant de réessayer.', mdp_incorrect: 'Ton mot de passe actuel est incorrect.', secours: 'Code de secours incorrect ou déjà utilisé.', invitation_finie: 'Cette invitation n’est plus valable.',
};
/* Connexions rapides : un carré n'apparaît que si le service est vraiment activé. */
const SERVICES = { discord: ['discord', 'Discord'], google: ['google', 'Google'], twitch: ['twitch', 'Twitch'], azure: ['microsoft', 'Microsoft'], github: ['github', 'GitHub'], apple: ['apple', 'Apple'] };
const MARQUES = {"google": "<path fill=\"#4285F4\" d=\"M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5 5 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z\"/><path fill=\"#34A853\" d=\"M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.22 1.06-3.72 1.06-2.86 0-5.3-1.94-6.17-4.55H2.16v2.84A11 11 0 0 0 12 23Z\"/><path fill=\"#FBBC05\" d=\"M5.83 14.09a6.6 6.6 0 0 1 0-4.18V7.07H2.16a11 11 0 0 0 0 9.86Z\"/><path fill=\"#EA4335\" d=\"M12 5.36c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.56 10.56 0 0 0 12 1 11 11 0 0 0 2.16 7.07l3.67 2.84C6.7 7.3 9.14 5.36 12 5.36Z\"/>", "discord": "<path fill=\"#7883ff\" d=\"M5 5q2.4-1.2 4.45-1.4l.65 1.3q1.9-.28 3.8 0l.65-1.3Q17 4 19 5q3.7 5 4 12.2a18 18 0 0 1-5.6 2.9l-1.2-2 2-1.1-.6-.49q-5.6 2.62-11.2 0L5.8 17l2 1.1-1.2 2A18 18 0 0 1 1 17.2Q1.3 10 5 5Z\"/><g fill=\"#191a1f\"><ellipse cx=\"8.25\" cy=\"12\" rx=\"1.98\" ry=\"2.38\"/><ellipse cx=\"15.75\" cy=\"12\" rx=\"1.98\" ry=\"2.38\"/></g>", "microsoft": "<path fill=\"#f35325\" d=\"M2 2h9.5v9.5H2Z\"/><path fill=\"#81bc06\" d=\"M12.5 2H22v9.5h-9.5Z\"/><path fill=\"#05a6f0\" d=\"M2 12.5h9.5V22H2Z\"/><path fill=\"#ffba08\" d=\"M12.5 12.5H22V22h-9.5Z\"/>", "apple": "<path fill=\"white\" d=\"M17.1.8c.2 2.2-1.7 5.3-4.9 5.3-.3-2.6 2.5-5.2 4.9-5.3ZM20.9 8.6c-3.6 2.1-3.4 7.4.6 9.05-1.2 2.85-3.1 5.56-5 5.56-1.52 0-2.35-.92-4.25-.92-1.94 0-3.03.92-4.25.92C5.85 23.2 2 17.7 2 12.8 2 8.35 5.14 6.05 8.3 6.05c1.72 0 3.1 1 4.1 1 1.1 0 2.53-1.13 4.32-1.13 1.57 0 3.18.92 4.18 2.68Z\"/>", "twitch": "<path fill=\"#a970ff\" d=\"M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z\"/>", "github": "<path fill=\"white\" d=\"M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12\"/>"};
let services = [];
const carres = () => (services.length ? `<div class="ou"><span>ou continuer avec</span></div><div class="carres">${services.map((k) => `<button type="button" class="carre" data-service="${k}"><svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">${MARQUES[SERVICES[k][0]]}</svg><span>${SERVICES[k][1]}</span></button>`).join('')}</div>` : '');
const lireServices = async () => { try { const r = await (await fetch(sb.supabaseUrl + '/auth/v1/settings', { headers: { apikey: sb.supabaseKey } })).json(); services = Object.keys(SERVICES).filter((k) => r.external?.[k]); if (services.length && $('#carres')) $('#carres').innerHTML = carres(); } catch { /* sans réseau, le formulaire suffit */ } };
let reseau = null, double = false, facteur = null;
let email = '', pseudo = '', motif = 'signup', vientDeSeConnecter = false;
const dire = (e) => e?.message === 'compte_suspendu' ? (e.details ? 'Ton compte est suspendu jusqu’au ' + e.details + '.' : 'Ton compte est banni.') + (e.hint ? ' Motif : ' + e.hint : '') : TEXTES[e?.code] || TEXTES[e?.message] || (e?.name === 'AuthRetryableFetchError' || /fetch/i.test(e?.message || '') ? 'Pas de connexion à KING DUCK. Vérifie ton réseau et réessaie.' : 'Quelque chose a coincé. Réessaie dans un instant.');
const ok = ({ data, error }) => { if (error) throw error; return data; };
const refus = (code) => { throw { code }; };
const champ = (id, texte, type, auto, aide = '', plus = '') => `<label>${texte}<input id="${id}" name="${id}" type="${type}" autocomplete="${auto}" required ${plus}>${aide ? `<span class="aide">${aide}</span>` : ''}</label>`;
const bouton = (t) => `<p class="erreur" role="alert" hidden></p><button class="bouton">${t}</button>`;
const lien = (a, t) => `<button type="button" class="lien" data-aller="${a}">${t}</button>`;
const MDP = 'minlength="10"', CASES = `<label class="case"><input type="checkbox" required><span>J’ai au moins 15 ans.</span></label><label class="case"><input type="checkbox" required><span>J’accepte la <button type="button" class="lien" data-charte>charte</button> et j’ai lu la page <a href="/confidentialite" target="_blank">Confidentialité</a>.</span></label>`;
const PSEUDO = champ('pseudo', 'Pseudo', 'text', 'nickname', 'De 3 à 20 caractères. Tout le monde peut le voir.', 'minlength="3" maxlength="20"');
const ECRANS = {
  inscription: () => `<h1>Créer un compte</h1><p>Il est gratuit, et c’est le même dans le launcher.</p><form>${champ('email', 'Adresse e-mail', 'email', 'email')}${PSEUDO}${champ('mdp', 'Mot de passe', 'password', 'new-password', '10 caractères minimum.', MDP)}${CASES}${bouton('Créer mon compte')}</form><div id="carres">${carres()}</div><div class="sous">${lien('connexion', 'J’ai déjà un compte')}</div>`,
  connexion: () => `<h1>Se connecter</h1><form>${champ('email', 'Adresse e-mail', 'email', 'email')}${champ('mdp', 'Mot de passe', 'password', 'current-password')}${bouton('Me connecter')}</form><div id="carres">${carres()}</div><div class="sous">${lien('inscription', 'Créer un compte')}${lien('oubli', 'Mot de passe oublié')}</div>`,
  oubli: () => `<h1>Mot de passe oublié</h1><p>On t’envoie un code par e-mail.</p><form>${champ('email', 'Adresse e-mail', 'email', 'email')}${bouton('Recevoir un code')}</form><div class="sous">${lien('connexion', 'Retour')}</div>`,
  code: () => `<h1>Regarde tes e-mails</h1><p>On a envoyé un code à 6 chiffres à <strong data-email></strong>. Regarde aussi dans les spams.</p><form>${champ('code', 'Code', 'text', 'one-time-code', '', 'inputmode="numeric" pattern="[0-9 ]{6,7}" maxlength="7"')}${bouton('Valider')}</form><div class="sous"><button type="button" class="lien" data-renvoyer>Renvoyer le code</button>${lien('inscription', 'Changer d’adresse')}</div>`,
  a2f: () => `<h1>Double authentification</h1><p>Entre le code de ton application, ou un code de secours.</p><form>${champ('code', 'Code', 'text', 'one-time-code', '', 'maxlength="20"')}${bouton('Valider')}</form><div class="sous"><button type="button" class="lien" data-sortir>Annuler</button></div>`,
  nouveau: () => `<h1>Nouveau mot de passe</h1><form>${champ('mdp', 'Mot de passe', 'password', 'new-password', '10 caractères minimum.', MDP)}${bouton('Enregistrer')}</form>`,
  profil: () => `<h1>Choisis ton pseudo</h1><form>${PSEUDO}${CASES}${bouton('Continuer')}</form><div class="sous"><button type="button" class="lien" data-sortir>Me déconnecter</button></div>`,
  activer: () => `<h1>Double authentification</h1><p>${reseau?.equipe ? 'C’est la façon la plus sûre d’ouvrir l’espace staff. ' : ''}Il te faut une application comme Google Authenticator sur ton téléphone.</p><div id="qr"><p>Préparation du code…</p></div><form>${champ('code', 'Code à 6 chiffres affiché dans l’application', 'text', 'one-time-code', '', 'inputmode="numeric" pattern="[0-9 ]{6,7}" maxlength="7"')}${bouton('Activer')}</form><div class="sous">${lien('espace', 'Plus tard')}</div>`,
  secours: () => `<h1>Tes codes de secours</h1><p>La double authentification est activée. Garde ces codes en lieu sûr : si tu perds ton téléphone, un seul suffit pour te reconnecter. <strong>Ils ne seront plus affichés.</strong></p><ol id="codes"></ol><div class="sous"><button type="button" class="bouton" data-codes>Télécharger les codes</button>${lien('espace', 'C’est noté')}</div>`,
  verif: () => `<h1>Vérifie que c’est toi</h1><p>L’espace staff permet de bannir des gens, alors ton mot de passe ne suffit pas.</p><div class="pile"><button type="button" class="bouton" data-aller="codemail">Recevoir un code par e-mail</button><button type="button" class="bouton sombre" data-aller="activer">Utiliser une application sur mon téléphone</button></div><div class="sous">${lien('espace', 'Plus tard')}</div>`,
  codemail: () => `<h1>Regarde tes e-mails</h1><p>On t’envoie un code à 6 chiffres à l’adresse de ton compte. Regarde aussi dans les spams.</p><form>${champ('code', 'Code', 'text', 'one-time-code', '', 'inputmode="numeric" pattern="[0-9 ]{6,7}" maxlength="7"')}${bouton('Ouvrir l’espace staff')}</form><div class="sous"><button type="button" class="lien" data-code-staff>Renvoyer le code</button>${lien('espace', 'Plus tard')}</div>`,
  motdepasse: () => `<h1>Changer de mot de passe</h1><form>${champ('actuel', 'Mot de passe actuel', 'password', 'current-password')}${champ('mdp', 'Nouveau mot de passe', 'password', 'new-password', '10 caractères minimum.', MDP)}${bouton('Enregistrer')}</form><div class="sous">${lien('espace', 'Annuler')}</div>`,
  espace: () => `<h1>Mon compte</h1><p>Salut <strong data-pseudo></strong> !</p><div id="messages"></div><div id="launcher-bloc"></div><h2>Paramètres</h2><div class="reglages" id="reglages"></div>`,
};
let ecran = '';
function aller(nom) {
  ecran = nom; vue.innerHTML = ECRANS[nom](); if ($('[data-email]')) $('[data-email]').textContent = email; if (email && $('#email')) $('#email').value = email; if (pseudo && $('#pseudo')) $('#pseudo').value = pseudo;
  if (nom === 'activer') preparer(); if (nom === 'codemail') envoyerCode(); if (nom === 'espace') espace(); else if (nom !== 'inscription' || vientDeSeConnecter) $('input')?.focus();
}
function erreur(t, info) { const p = $('.erreur'); if (p) { p.textContent = t; p.hidden = !t; p.setAttribute('role', info ? 'status' : 'alert'); } }
async function verifierPseudo() { const r = ok(await sb.rpc('pseudo_libre', { p_pseudo: pseudo })); if (r === 'pris') refus('pseudo_pris'); if (r !== 'libre') refus('pseudo_invalide'); }
async function creerProfil() { ok(await sb.rpc('creer_profil', { p_pseudo: pseudo, p_avatar: 4, p_accord: true })); }
async function suite() {
  const n = ok(await sb.auth.mfa.getAuthenticatorAssuranceLevel()); if (n.nextLevel === 'aal2' && n.currentLevel !== 'aal2') return aller('a2f');
  if (motif === 'recovery') return aller('nouveau');
  const r = ok(await sb.rpc('synchroniser', { p_jeu: null })); if (!r?.profil) return aller('profil'); pseudo = r.profil.pseudo; reseau = r; double = n.currentLevel === 'aal2';
  // Vers l'espace staff seulement si le serveur va vraiment l'ouvrir. Sinon on reste ici, sans boucle.
  if (new URLSearchParams(location.search).get('suite') === 'studio' && r.equipe?.etat === 'active') { if (r.equipe.ouvert) { location.replace('/studio'); return; } history.replaceState(null, '', '/compte'); return aller('verif'); }
  aller('espace');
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
  async activer(v) {
    if (!facteur) refus('mfa_verification_failed'); ok(await sb.auth.mfa.challengeAndVerify({ factorId: facteur, code: v('code').replace(/\D/g, '') })); facteur = null; double = true; await sb.auth.refreshSession();
    const codes = ok(await sb.rpc('creer_secours')); aller('secours'); for (const c of codes) { const l = document.createElement('li'); l.textContent = c; $('#codes').append(l); }
  },
  async codemail(v) { if (!ok(await sb.rpc('verifier_code_staff', { p_code: v('code') }))) refus('otp_expired'); location.href = '/studio'; },
  async motdepasse(v) {
    const u = (await sb.auth.getUser()).data.user, essai = supabase.createClient(sb.supabaseUrl, sb.supabaseKey, { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'kd-essai' } });
    const { error } = await essai.auth.signInWithPassword({ email: u.email, password: v('actuel') }); if (error) refus(error.code === 'invalid_credentials' ? 'mdp_incorrect' : error.code); await essai.auth.signOut({ scope: 'local' });
    ok(await sb.auth.updateUser({ password: v('mdp') })); await sb.auth.signOut({ scope: 'others' }).catch(() => {}); aller('espace'); info('Mot de passe changé. Tes autres appareils sont déconnectés.');
  },
  async profil(v) { pseudo = v('pseudo').trim(); await verifierPseudo(); await creerProfil(); await suite(); },
};
vue.addEventListener('submit', async (ev) => {
  ev.preventDefault(); const f = ev.target, b = f.querySelector('.bouton'); if (b.disabled) return; b.disabled = true; erreur(''); vientDeSeConnecter = true;
  try { await ENVOI[ecran]((k) => f.elements[k].value); } catch (e) { erreur(dire(e)); } finally { b.disabled = false; }
});
document.addEventListener('click', async (ev) => {
  const t = ev.target.closest('button'); if (!t) return;
  if (t.dataset.aller) aller(t.dataset.aller);
  if (t.dataset.service) { t.disabled = true; const { error } = await sb.auth.signInWithOAuth({ provider: t.dataset.service, options: { redirectTo: location.origin + '/compte', ...(t.dataset.service === 'azure' ? { scopes: 'email' } : {}) } }); if (error) { t.disabled = false; erreur(dire(error)); } }
  if ('codes' in t.dataset) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['Codes de secours KING DUCK\r\nChaque code marche une seule fois.\r\n\r\n' + [...document.querySelectorAll('#codes li')].map((x) => x.textContent).join('\r\n')], { type: 'text/plain;charset=utf-8' })); a.download = 'KING_DUCK_codes_de_secours.txt'; a.click(); }
  if ('charte' in t.dataset) { ev.preventDefault(); $('#charte').showModal(); }
  if ('sortir' in t.dataset) sortir();
  if ('codeStaff' in t.dataset) { t.disabled = true; await envoyerCode(); setTimeout(() => { t.disabled = false; }, 60000); }
  if ('renvoyer' in t.dataset) { t.disabled = true; const { error } = motif === 'recovery' ? await sb.auth.resetPasswordForEmail(email) : await sb.auth.resend({ type: 'signup', email }); erreur(error ? dire(error) : 'Nouveau code envoyé.', !error); setTimeout(() => { t.disabled = false; }, 60000); }
  if (t.id === 'installer-pc' || t.id === 'oui') { $('#installer').close(); memo.ecrire('kd-launcher', 'oui'); installer(); }
  if (t.id === 'non') { $('#installer').close(); memo.ecrire('kd-launcher', 'plus-tard'); }
});
$('#installer').addEventListener('cancel', () => memo.ecrire('kd-launcher', 'plus-tard'));
/* Double authentification : le QR code vient du serveur et ne quitte pas cette page. */
async function preparer() {
  try {
    const l = ok(await sb.auth.mfa.listFactors()); for (const f of l.all.filter((x) => x.status !== 'verified')) await sb.auth.mfa.unenroll({ factorId: f.id });
    const d = ok(await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Site · ' + Date.now().toString(36), issuer: 'KING DUCK' })); facteur = d.id;
    const z = $('#qr'); if (!z) return; z.textContent = ''; const i = document.createElement('img'), p = document.createElement('p'), c = document.createElement('code'); i.src = d.totp.qr_code; i.alt = 'QR code à scanner avec l’application'; i.width = i.height = 220; p.textContent = 'Scanne ce QR code dans l’application, ou tape cette clé : '; c.textContent = d.totp.secret; p.append(c); z.append(i, p);
  } catch (e) { const z = $('#qr'); if (z) z.textContent = ''; erreur(dire(e)); }
}
/* Code par e-mail pour ouvrir l'espace staff. Supabase l'envoie, le serveur le vérifie. */
async function envoyerCode() { const { error } = await sb.auth.reauthenticate(); if (error) erreur(error.code === 'over_email_send_rate_limit' ? 'Un code vient déjà de partir. Regarde tes e-mails, ou attends une minute.' : dire(error)); else erreur('Code envoyé.', true); }
const info = (t) => { const p = document.createElement('p'); p.className = 'info'; p.setAttribute('role', 'status'); p.textContent = t; $('#reglages')?.before(p); };
/* Paramètres du compte. */
async function reglages() {
  const z = $('#reglages'); if (!z) return; const u = (await sb.auth.getSession()).data.session?.user; if (!u || !z.isConnected) return; const externe = u.app_metadata?.provider !== 'email', app = (u.factors || []).some((f) => f.status === 'verified') || double;
  const ligne = (titre, texte, action, f) => { const d = document.createElement('div'), t = document.createElement('div'), b = document.createElement('strong'), p = document.createElement('span'); b.textContent = titre; p.textContent = texte; t.append(b, p); d.append(t); if (action) { const k = document.createElement('button'); k.type = 'button'; k.className = 'petit'; k.textContent = action; k.addEventListener('click', f); d.append(k); } z.append(d); };
  z.textContent = '';
  if (reseau?.equipe?.etat === 'active') ligne('Espace staff', reseau.equipe.role, 'Ouvrir', () => window.open(reseau.equipe.ouvert ? '/studio' : '/compte?suite=studio', 'kd-studio')); // nouvel onglet : le site reste ouvert ici
  ligne('Adresse e-mail', u.email || '');
  if (!externe) ligne('Mot de passe', 'Réservé à ton compte KING DUCK.', 'Modifier', () => aller('motdepasse'));
  ligne('Double authentification', app ? 'Activée. Pour la gérer, ouvre Paramètres dans le launcher.' : 'Protège ton compte avec une application sur ton téléphone.', app ? '' : 'Configurer', () => aller('activer'));
  ligne('Déconnexion', 'Sur cet appareil seulement.', 'Me déconnecter', sortir);
}
async function sortir() { await sb.auth.signOut({ scope: 'local' }).catch(() => {}); pseudo = ''; reseau = null; double = false; motif = 'signup'; aller('connexion'); }
/* Messages du studio : staff, invitations et avertissements. Tout le texte variable passe par textContent. */
function messages() {
  const z = $('#messages'); if (!z || !reseau) return; z.textContent = '';
  const bloc = (titre, texte, actions) => { const d = document.createElement('div'); d.className = 'message'; const h = document.createElement('h2'), p = document.createElement('p'), a = document.createElement('div'); h.textContent = titre; p.textContent = texte; a.className = 'choix'; for (const [t, f, cls] of actions) { const b = document.createElement('button'); b.type = 'button'; b.className = cls || 'bouton'; b.textContent = t; b.addEventListener('click', async () => { b.disabled = true; try { await f(); } catch (e) { p.textContent = dire(e); b.disabled = false; } }); a.append(b); } d.append(h, p, a); z.append(d); };
  const agir = (n, args) => async () => { ok(await sb.rpc(n, args)); await suite(); };
  for (const x of reseau.avis || []) bloc('Avertissement', 'L’équipe de King Duck Studios t’a envoyé un avertissement. Motif : ' + x.motif, [['J’ai compris', agir('avis_lu', { p_id: x.id })]]);
  if (reseau.equipe?.etat === 'pending') bloc('Rejoindre le staff ?', 'On te propose le rôle ' + reseau.equipe.role + '.', [['Accepter', agir('repondre_invitation', { p_quoi: 'staff', p_oui: true })], ['Refuser', agir('repondre_invitation', { p_quoi: 'staff', p_oui: false }), 'lien']]);
  for (const x of reseau.invitations || []) bloc('Tu es invité à un test', 'L’équipe te propose de tester ' + x.nom + ' avant sa sortie.', [['Accepter', agir('repondre_invitation', { p_quoi: x.jeu, p_oui: true })], ['Refuser', agir('repondre_invitation', { p_quoi: x.jeu, p_oui: false }), 'lien']]);
}
/* La proposition d'installer : seulement sur PC Windows, et une seule fois. */
function espace() {
  $('[data-pseudo]').textContent = pseudo; messages(); reglages(); const b = $('#launcher-bloc');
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
  lireServices();
  try { const { data } = await sb.auth.getSession(); if (data.session) return await suite(); } catch (e) { aller('connexion'); return erreur(dire(e)); } aller(new URLSearchParams(location.search).has('suite') ? 'connexion' : 'inscription');
  if (new URLSearchParams(location.search).has('error') || /error=/.test(location.hash)) erreur('La connexion a été annulée ou refusée. Réessaie.');
})();

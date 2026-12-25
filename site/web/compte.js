/* Fichier fabriqué par outils/fabriquer_web.py à partir de src/compte.js. Ne pas modifier ici. */
(window.KD_MODULES ??= {}).compte = function (require, module) {
'use strict';
/* Comptes KING DUCK. Les jetons de session restent ici, la fenêtre n'y a jamais accès. */
const http = require('http'), os = require('os');
const { app, safeStorage, shell } = require('electron');
const { createClient } = require('@supabase/supabase-js');
const { lire, ecrire, ErreurKD, conf } = require('./commun');
const PORT = 47823, RETOUR = `http://localhost:${PORT}/retour`;
const TEXTES = {
  invalid_credentials: 'E-mail ou mot de passe incorrect.', email_not_confirmed: 'Vérifie d’abord ton adresse e-mail.', otp_expired: 'Code incorrect ou expiré. Demande un nouveau code.',
  weak_password: 'Ce mot de passe est trop facile à deviner. Choisis-en un plus long.', same_password: 'Choisis un mot de passe différent de l’ancien.', user_already_exists: 'Cette adresse a déjà un compte. Connecte-toi.',
  over_email_send_rate_limit: 'Trop d’e-mails demandés. Attends une minute avant de réessayer.', over_request_rate_limit: 'Trop d’essais. Attends quelques minutes.', email_address_invalid: 'Cette adresse e-mail n’est pas acceptée.',
  signup_disabled: 'Les inscriptions sont fermées pour le moment.', mfa_verification_failed: 'Code incorrect. Vérifie l’heure de ton téléphone et réessaie.', mfa_challenge_expired: 'Ce code a expiré. Réessaie.', user_banned: 'Ce compte est suspendu.', email_exists: 'Cette adresse a déjà un compte.',
  pseudo_pris: 'Ce pseudo est déjà pris.', pseudo_invalide: 'Choisis un pseudo de 3 à 20 caractères, avec une lettre et sans coordonnées.', pseudo_trop_tot: 'Tu peux changer de pseudo une fois par semaine.', pseudo_different: 'Le pseudo ne correspond pas.',
  trop_de_demandes: 'Doucement ! Attends un peu avant de réessayer.', membre_introuvable: 'Ce membre est introuvable.', non_connecte: 'Reconnecte-toi à ton compte.', a2f_requise: 'Entre d’abord ton code de double authentification.', badge_non_gagne: 'Tu n’as pas encore gagné ce badge.',
  invitation_finie: 'Cette invitation n’est plus valable.', retour_vide: 'Écris un titre et une description.', proprietaire: 'Le propriétaire du studio ne peut pas supprimer son compte.', compte_suspendu: 'Ton compte est suspendu.',
  hors_ligne: 'Pas de connexion à KING DUCK. Vérifie ton réseau et réessaie.', mdp_incorrect: 'Ton mot de passe actuel est incorrect.', annule: 'Connexion annulée.', inconnu: 'Quelque chose a coincé. Réessaie dans un instant.',
};
class Compte {
  constructor(prevenir, jeuEnCours) {
    this.prevenir = prevenir; this.jeuEnCours = jeuEnCours; this.reseau = lire('reseau.json', null); this.horsligne = false; this.actif = !!(conf.serveur.url && conf.serveur.cle);
    this.externes = []; if (!this.actif) return;
    this.sb = this.client(true);
  }
  client(garde) {
    const coffre = lire('session.json', {});
    const chiffre = safeStorage.isEncryptionAvailable(); const memoire = {};
    const storage = !garde ? { getItem: (k) => memoire[k] ?? null, setItem: (k, v) => void (memoire[k] = v), removeItem: (k) => void delete memoire[k] } : {
      getItem: (k) => { const v = coffre[k]; if (!v) return memoire[k] ?? null; try { return v.c ? safeStorage.decryptString(Buffer.from(v.c, 'base64')) : !app.isPackaged ? v.t : null; } catch { return null; } },
      setItem: (k, v) => { if (chiffre) coffre[k] = { c: safeStorage.encryptString(v).toString('base64') }; else if (!app.isPackaged) coffre[k] = { t: v }; else { memoire[k] = v; return; } ecrire('session.json', coffre); },
      removeItem: (k) => { delete memoire[k]; delete coffre[k]; ecrire('session.json', coffre); } };
    const win = process.platform === 'win32' ? 'Windows ' + (Number(os.release().split('.')[2]) >= 22000 ? '11' : '10') : os.type();
    return createClient(conf.serveur.url, conf.serveur.cle, { auth: { storage, persistSession: true, autoRefreshToken: garde, flowType: 'pkce', detectSessionInUrl: false },
      global: { headers: { 'User-Agent': `KING DUCK ${app.getVersion()} (${win})` }, fetch: (u, o) => fetch(u, { ...o, signal: o?.signal || AbortSignal.timeout(15000) }) } });
  }
  erreur(e) {
    if (e instanceof ErreurKD) return e;
    const m = String(e?.message || ''), code = e?.code;
    if (e?.name === 'AuthRetryableFetchError' || e?.status === 0 || /fetch failed|timeout|aborted|ENOTFOUND|ECONN/i.test(m)) return new ErreurKD('hors_ligne', TEXTES.hors_ligne);
    if (m === 'compte_suspendu') return new ErreurKD(m, (e.details ? 'Ton compte est suspendu jusqu’au ' + e.details + '.' : 'Ton compte est banni.') + (e.hint ? ' Motif : ' + e.hint : ''));
    if (TEXTES[code]) return new ErreurKD(code, TEXTES[code]); if (TEXTES[m]) return new ErreurKD(m, TEXTES[m]);
    if (['session_not_found', 'refresh_token_not_found', 'refresh_token_already_used', 'bad_jwt'].includes(code) || e?.name === 'AuthSessionMissingError' || code === 'PGRST301') return new ErreurKD('non_connecte', TEXTES.non_connecte);
    if (code === 'insufficient_aal') return new ErreurKD('a2f_requise', TEXTES.a2f_requise);
    if (code === 'validation_failed' && /email/i.test(m)) return new ErreurKD('email_address_invalid', TEXTES.email_address_invalid);
    if (/rate limit|security purposes/i.test(m)) return new ErreurKD('over_email_send_rate_limit', TEXTES.over_email_send_rate_limit);
    return new ErreurKD('inconnu', TEXTES.inconnu);
  }
  ok({ data, error }) { if (error) throw this.erreur(error); return data; }
  async rpc(nom, args) { return this.ok(await this.sb.rpc(nom, args)); }
  // ----- état -----
  async session() { return this.actif ? (await this.sb.auth.getSession()).data.session : null; }
  async demarrer() {
    if (!this.actif) return;
    this.lireFournisseurs().catch(() => {});
    if (!(await this.session())) { if (!this.horsligne) this.oublier(); return; }
    await this.synchroniser().catch(() => {});
  }
  async lireFournisseurs() {
    const r = await fetch(conf.serveur.url + '/auth/v1/settings', { headers: { apikey: conf.serveur.cle }, signal: AbortSignal.timeout(8000) }); const s = await r.json();
    this.externes = [['google', 'google'], ['discord', 'discord'], ['twitch', 'twitch'], ['github', 'github'], ['azure', 'microsoft'], ['apple', 'apple']].filter(([k]) => s.external?.[k]).map(([, v]) => v); this.prevenir('fournisseurs', this.externes);
  }
  async synchroniser() {
    if (!this.actif || !(await this.session())) return null;
    try {
      await this.envoyerBadges();
      const r = await this.rpc('synchroniser', { p_jeu: this.jeuEnCours() });
      const u = (await this.sb.auth.getSession()).data.session?.user, f = (u?.factors || []).filter((x) => x.status === 'verified');
      if (r.profil) { r.email = u?.email || ''; r.fournisseur = u?.app_metadata?.provider || 'email'; r.a2f = f.length > 0; r.a2fNom = f[0]?.friendly_name || ''; const avant = this.reseau; this.reseau = r; ecrire('reseau.json', r); this.nouveautes(avant, r); }
      this.passer(false); this.prevenir('reseau', this.reseau); return r;
    } catch (e) {
      if (e.code === 'hors_ligne') this.passer(true); if (e.code === 'compte_suspendu') { await this.sb.auth.signOut({ scope: 'local' }).catch(() => {}); this.oublier(); this.prevenir('suspendu', e.message); } if (e.code === 'non_connecte') { this.oublier(); this.prevenir('deconnecte'); } throw e;
    }
  }
  nouveautes(a, r) { if (!a || a.profil?.id !== r.profil.id) return; const vus = new Set(a.recu.map((x) => x.id)); for (const p of r.recu) if (!vus.has(p.id)) this.prevenir('demande', { pseudo: p.pseudo }); const deja = new Set(a.badges); for (const b of r.badges) if (!deja.has(b)) this.prevenir('badge', { badge: b }); }
  // Badges gagnés en jeu : gardés sur le PC tant que le serveur ne les a pas reçus.
  async badgesJeu(jeu, liste) {
    const p = this.reseau?.profil; if (!p) return; const manque = liste.map((x) => jeu + ':' + x).filter((x) => !this.reseau.badges.includes(x)); if (!manque.length) return;
    const a = lire('badges_attente.json', {}); a[p.id] = [...new Set([...(a[p.id] || []), ...manque])]; ecrire('badges_attente.json', a); await this.synchroniser().catch(() => {});
  }
  async envoyerBadges() {
    const id = this.reseau?.profil?.id, a = lire('badges_attente.json', {}), l = id && a[id]; if (!l?.length) return;
    const parJeu = {}; for (const x of l) { const [jeu, b] = x.split(':'); (parJeu[jeu] ||= []).push(b); }
    try { for (const [jeu, b] of Object.entries(parJeu)) await this.rpc('gagner_badges', { p_jeu: jeu, p_badges: b }); }
    catch (e) { if (e.code !== 'jeu_invalide') { if (['hors_ligne', 'compte_suspendu', 'non_connecte'].includes(e.code)) throw e; return; } }
    const n = lire('badges_attente.json', {}); n[id] = (n[id] || []).filter((x) => !l.includes(x)); if (!n[id].length) delete n[id]; ecrire('badges_attente.json', n);
  }
  passer(h) { if (this.horsligne !== h) { this.horsligne = h; this.prevenir('horsligne', h); } }
  oublier() { this.reseau = null; ecrire('reseau.json', null); }
  async suite() {
    const n = this.ok(await this.sb.auth.mfa.getAuthenticatorAssuranceLevel());
    if (n.nextLevel === 'aal2' && n.currentLevel !== 'aal2') return { etape: 'a2f', secours: await this.rpc('reste_secours').catch(() => 0) };
    const r = await this.synchroniser(); return { etape: r?.profil ? 'fini' : 'profil' };
  }
  // ----- connexion -----
  async connexion(email, mdp) { this.ok(await this.sb.auth.signInWithPassword({ email, password: mdp })); return this.suite(); }
  async pseudoLibre(p) { const r = await this.rpc('pseudo_libre', { p_pseudo: p }); if (r === 'pris') throw new ErreurKD('pseudo_pris', TEXTES.pseudo_pris); if (r !== 'libre') throw new ErreurKD('pseudo_invalide', TEXTES.pseudo_invalide); return true; }
  async inscription(email, mdp, pseudo) {
    await this.pseudoLibre(pseudo); const d = this.ok(await this.sb.auth.signUp({ email, password: mdp }));
    if (d.user && !d.user.identities?.length) throw new ErreurKD('user_already_exists', TEXTES.user_already_exists); return { etape: d.session ? 'profil' : 'code' };
  }
  async verifier(email, code, type) { this.ok(await this.sb.auth.verifyOtp({ email, token: code, type: type === 'mdp' ? 'recovery' : 'signup' })); if (type !== 'mdp') return this.suite();
    const n = this.ok(await this.sb.auth.mfa.getAuthenticatorAssuranceLevel()); return { etape: n.nextLevel === 'aal2' && n.currentLevel !== 'aal2' ? 'a2f' : 'mdp', secours: await this.rpc('reste_secours').catch(() => 0) }; }
  async renvoyer(email, type) { if (type === 'mdp') return this.oubli(email); this.ok(await this.sb.auth.resend({ type: 'signup', email })); return true; }
  async oubli(email) { this.ok(await this.sb.auth.resetPasswordForEmail(email)); return true; }
  async nouveauMdp(mdp) { this.ok(await this.sb.auth.updateUser({ password: mdp })); await this.sb.auth.signOut({ scope: 'others' }).catch(() => {}); return this.suite(); }
  async creerProfil(pseudo, avatar) { await this.rpc('creer_profil', { p_pseudo: pseudo, p_avatar: avatar, p_accord: true }); await this.synchroniser(); return true; }
  async a2f(code) { const f = await this.facteur(); this.ok(await this.sb.auth.mfa.challengeAndVerify({ factorId: f.id, code })); return this.suite(); }
  async secours(code) { if (!(await this.rpc('utiliser_secours', { p_code: code }))) throw new ErreurKD('mfa', 'Code de secours incorrect ou déjà utilisé.'); await this.sb.auth.refreshSession(); return this.suite(); }
  async externe(id) {
    const fournisseur = { google: 'google', discord: 'discord', twitch: 'twitch', github: 'github', microsoft: 'azure', apple: 'apple' }[id]; if (!fournisseur || !this.externes.includes(id)) throw new ErreurKD('inconnu', 'Ce service n’est pas disponible.');
    this.arreterRetour?.(); const attente = this.attendreRetour();
    try {
      const d = this.ok(await this.sb.auth.signInWithOAuth({ provider: fournisseur, options: { redirectTo: RETOUR, skipBrowserRedirect: true, ...(id === 'microsoft' ? { scopes: 'email' } : {}) } }));
      if (!d.url.startsWith(conf.serveur.url)) throw new ErreurKD('inconnu', TEXTES.inconnu); await shell.openExternal(d.url);
      const code = await attente; this.ok(await this.sb.auth.exchangeCodeForSession(code)); this.prevenir('devant'); return this.suite();
    } finally { this.arreterRetour?.(); }
  }
  attendreRetour() {
    const p = new Promise((ok, non) => {
      const s = http.createServer((q, r) => {
        const u = new URL(q.url, RETOUR); if (u.pathname !== '/retour') { r.writeHead(404).end(); return; } const code = u.searchParams.get('code');
        r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(`<!doctype html><meta charset="utf-8"><title>KING DUCK</title><body style="margin:0;height:100vh;display:grid;place-items:center;background:#160428;color:#fff;font:600 22px system-ui;text-align:center"><p>${code ? 'C’est bon !' : 'Connexion annulée.'}<br><span style="font-weight:400;font-size:17px;opacity:.75">Tu peux fermer cette page et revenir dans KING DUCK.</span></p>`);
        code ? ok(code) : non(new ErreurKD('annule', TEXTES.annule));
      });
      s.on('error', () => non(new ErreurKD('port', 'Une autre fenêtre de connexion est déjà ouverte.'))); s.listen(PORT, '127.0.0.1');
      const fin = setTimeout(() => non(new ErreurKD('annule', 'La connexion a pris trop de temps. Réessaie.')), 300000);
      this.arreterRetour = () => { clearTimeout(fin); s.close(); s.closeAllConnections?.(); this.arreterRetour = null; non(new ErreurKD('annule', TEXTES.annule)); };
    }); p.catch(() => {}); return p;
  }
  annulerExterne() { this.arreterRetour?.(); }
  async deconnexion(partout) { if (this.actif) await this.sb.auth.signOut({ scope: partout ? 'global' : 'local' }).catch(() => {}); if (this.actif && (await this.session())) await this.sb.auth.signOut({ scope: 'local' }); this.oublier(); return true; }
  // ----- sécurité -----
  async facteur() { const l = this.ok(await this.sb.auth.mfa.listFactors()); const f = l.totp[0]; if (!f) throw new ErreurKD('mfa', 'La double authentification n’est pas active.'); return f; }
  async verifierMdp(mdp) { const u = (await this.session())?.user; const c = this.client(false); const { error } = await c.auth.signInWithPassword({ email: u?.email, password: mdp }); if (error) { const e = this.erreur(error); throw e.code === 'invalid_credentials' ? new ErreurKD('mdp_incorrect', TEXTES.mdp_incorrect) : e; } await c.auth.signOut({ scope: 'local' }).catch(() => {}); }
  async changerMdp(actuel, nouveau) { await this.verifierMdp(actuel); this.ok(await this.sb.auth.updateUser({ password: nouveau })); await this.sb.auth.signOut({ scope: 'others' }).catch(() => {}); return true; }
  async a2fPreparer(nom) {
    const l = this.ok(await this.sb.auth.mfa.listFactors()); for (const f of l.all.filter((x) => x.status !== 'verified')) await this.sb.auth.mfa.unenroll({ factorId: f.id });
    const d = this.ok(await this.sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: String(nom).slice(0, 40) + ' · ' + Date.now().toString(36), issuer: 'KING DUCK' })); return { id: d.id, cle: d.totp.secret, uri: d.totp.uri };
  }
  async a2fActiver(id, code) {
    const l = this.ok(await this.sb.auth.mfa.listFactors()); this.ok(await this.sb.auth.mfa.challengeAndVerify({ factorId: id, code }));
    for (const f of l.totp.filter((x) => x.id !== id)) await this.sb.auth.mfa.unenroll({ factorId: f.id }); await this.sb.auth.refreshSession(); const codes = await this.rpc('creer_secours'); await this.synchroniser(); return codes;
  }
  async a2fVerifier(code) { const f = await this.facteur(); this.ok(await this.sb.auth.mfa.challengeAndVerify({ factorId: f.id, code })); return true; }
  async a2fArreter(code) { await this.a2fVerifier(code); const f = await this.facteur(); this.ok(await this.sb.auth.mfa.unenroll({ factorId: f.id })); await this.sb.auth.refreshSession(); await this.synchroniser(); return true; }
  async a2fRenouveler(code) { await this.a2fVerifier(code); return this.rpc('creer_secours'); }
  a2fReste() { return this.rpc('reste_secours'); }
  sessions() { return this.rpc('mes_sessions'); }
  fermerSession(id) { return this.rpc('fermer_session', { p_id: id }); }
  donnees() { return this.rpc('mes_donnees'); }
  async supprimer(pseudo) { await this.rpc('supprimer_compte', { p_pseudo: pseudo }); await this.sb.auth.signOut({ scope: 'local' }).catch(() => {}); this.oublier(); return true; }
  // ----- profil et amis -----
  async agir(nom, args) { const r = await this.rpc(nom, args); await this.synchroniser().catch(() => {}); return r; }
  pseudo(p) { return this.agir('changer_pseudo', { p_pseudo: p }); }
  profil(p) { return this.agir('regler_profil', { p }); }
  voir(id) { return this.rpc('voir_profil', { p_id: id }); }
  masquer(jeu, oui) { return this.rpc('masquer_jeu', { p_jeu: jeu, p_masque: oui }); }
  chercher(t) { return this.rpc('chercher_membres', { p_texte: t }); }
  demander(id) { return this.agir('demander_ami', { p_id: id }); }
  repondre(id, oui) { return this.agir('repondre_ami', { p_id: id, p_oui: oui }); }
  retirer(id) { return this.agir('retirer_ami', { p_id: id }); }
  epingler(id, oui) { return this.agir('epingler', { p_id: id, p_oui: oui }); }
  bloquer(id, oui) { return this.agir('bloquer', { p_id: id, p_oui: oui }); }
  invitation(quoi, oui) { return this.agir('repondre_invitation', { p_quoi: quoi, p_oui: oui }); }
  avisLu(id) { return this.agir('avis_lu', { p_id: id }); }
  retour(jeu, titre, texte) { return this.rpc('envoyer_retour', { p_jeu: jeu, p_titre: titre, p_texte: texte }); }
  signaler(id, motif, detail) { return this.rpc('signaler', { p_id: id, p_motif: motif, p_detail: detail }); }
}
module.exports = { Compte };

};

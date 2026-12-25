'use strict';
/* KING DUCK dans le navigateur : remplace le moteur du launcher (window.KD).
   Les comptes, amis, profils et tests passent par le même serveur. Les jeux, eux, ont besoin du launcher. */
(() => {
  if (window.KD) return;
  const INSTALLATEUR = 'https://github.com/Itototoitow/king-duck/releases/latest/download/KING_DUCK_Installation.exe', SITE = '/launcher/';
  const conf = { serveur: { url: 'https://ftbuxbcqbagizukgcqvl.supabase.co', cle: 'sb_publishable_BZQ9SCtd6SwRFsbUNZWS-Q_RHTGGpxd' }, liens: ['kingduckstudios.com'] };
  const memoire = {}, boite = { get: (k) => { try { return localStorage.getItem(k); } catch { return memoire[k] ?? null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { memoire[k] = v; } } };
  const lire = (nom, defaut) => { try { return JSON.parse(boite.get('kd:' + nom)) ?? structuredClone(defaut); } catch { return structuredClone(defaut); } };
  const ecrire = (nom, v) => boite.set('kd:' + nom, JSON.stringify(v));
  class ErreurKD extends Error { constructor(code, texte) { super(texte || code); this.code = code; } }
  const pieces = { './commun': { lire, ecrire, ErreurKD, conf }, electron: { app: {}, safeStorage: {}, shell: {} }, http: {}, os: {}, '@supabase/supabase-js': window.supabase };
  const module = { exports: {} }; window.KD_MODULES.compte((n) => pieces[n], module);
  // ----- événements vers la page -----
  let ecoute = null; const attente = [];
  const emettre = (t, v) => (ecoute ? ecoute(t, v) : attente.push([t, v]));
  // ----- jeux : on montre l'état, l'installation se fait dans le launcher -----
  const catalogue = window.KD_CATALOGUE, page = location.pathname.split('/').pop(), entree = !page || page === 'index.html';
  let beta = lire('beta.json', []), acces = { tests: [], interdits: [] };
  const droits = (r) => { acces = { tests: r?.tests || [], interdits: r?.interdits || [] }; };
  const sorti = (j) => !!j.fichier && (!j.sortieLe || Date.now() >= Date.parse(j.sortieLe) || acces.tests.includes(j.id) || (j.beta || []).some((h) => beta.includes(h)));
  const jeux = () => ({ etats: Object.fromEntries(catalogue.jeux.map((j) => [j.id, sorti(j) ? 'installer' : 'bientot'])), suivi: Object.fromEntries(catalogue.jeux.map((j) => [j.id, { secondes: 0, derniere: null, version: null, dossier: null, erreur: null, travail: null }])) });
  // ----- comptes : le même code que le launcher, avec la session gardée par le navigateur -----
  class CompteWeb extends module.exports.Compte {
    client(garde) { return window.supabase.createClient(conf.serveur.url, conf.serveur.cle, { auth: { storageKey: garde ? 'king-duck' : 'kd-essai', persistSession: garde, autoRefreshToken: garde, detectSessionInUrl: garde, flowType: 'pkce' } }); }
    async externe(id) {
      const fournisseur = { google: 'google', discord: 'discord', twitch: 'twitch', github: 'github', microsoft: 'azure', apple: 'apple' }[id]; if (!fournisseur || !this.externes.includes(id)) throw new ErreurKD('inconnu', 'Ce service n’est pas disponible.');
      this.ok(await this.sb.auth.signInWithOAuth({ provider: fournisseur, options: { redirectTo: location.origin + SITE + 'index.html', ...(id === 'microsoft' ? { scopes: 'email' } : {}) } })); return new Promise(() => {}); // la page part chez le service, puis revient
    }
  }
  const compte = new CompteWeb((t, v) => { if (['reseau', 'suspendu', 'deconnecte'].includes(t)) { droits(t === 'reseau' ? v : null); emettre('jeux', jeux()); } emettre(t, v); }, () => null);
  droits(compte.reseau);
  const telecharger = (nom, texte, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texte], { type })); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true; };
  const dansLauncher = () => { throw new ErreurKD('launcher', 'Ça se fait dans le launcher, sur ton PC.'); };
  const actions = {
    bibliotheque: (p) => ecrire('bibliotheque.json', p), reglages: () => {},
    'jeux.debloquer': async (c) => {
      const o = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('king-duck:' + c.toUpperCase().replace(/[^A-Z0-9]/g, ''))), h = [...new Uint8Array(o)].map((x) => x.toString(16).padStart(2, '0')).join(''), l = catalogue.jeux.filter((j) => (j.beta || []).includes(h));
      if (!l.length) throw new ErreurKD('code_beta', 'Ce code n’est pas valable. Vérifie-le avec la personne qui te l’a donné.');
      if (!beta.includes(h)) { beta.push(h); ecrire('beta.json', beta); } emettre('jeux', jeux()); if (!l.some((j) => j.fichier)) throw new ErreurKD('beta_attente', 'Ton code est bon ! Le jeu n’est pas encore en ligne, le bouton apparaîtra tout seul.'); return l.map((j) => j.titre);
    },
    'jeux.actualiser': () => true, 'jeux.stockage': () => ({ dossier: '', libre: 0, total: 0 }), 'maj.verifier': () => ({ etat: 'ajour', version: 'web' }),
    'launcher.telecharger': () => { boite.set('kd:app-telechargee', '1'); location.href = INSTALLATEUR; },
    'compte.connexion': (e, m) => compte.connexion(e, m), 'compte.inscription': (e, m, p) => compte.inscription(e, m, p), 'compte.pseudoLibre': (p) => compte.pseudoLibre(p), 'compte.verifier': (e, c, t) => compte.verifier(e, c, t), 'compte.renvoyer': (e, t) => compte.renvoyer(e, t), 'compte.oubli': (e) => compte.oubli(e), 'compte.nouveauMdp': (m) => compte.nouveauMdp(m),
    'compte.creerProfil': (p, a) => compte.creerProfil(p, a), 'compte.a2f': (c) => compte.a2f(c), 'compte.secours': (c) => compte.secours(c), 'compte.externe': (id) => compte.externe(id), 'compte.annulerExterne': () => {}, 'compte.deconnexion': (p) => compte.deconnexion(!!p), 'compte.changerMdp': (a, n) => compte.changerMdp(a, n), 'compte.pseudo': (p) => compte.pseudo(p), 'compte.profil': (p) => compte.profil(p),
    'compte.sessions': () => compte.sessions(), 'compte.fermerSession': (id) => compte.fermerSession(id), 'compte.supprimer': (p) => compte.supprimer(p), 'compte.masquer': (j, o) => compte.masquer(j, o),
    'a2f.preparer': (n) => compte.a2fPreparer(n), 'a2f.activer': (id, c) => compte.a2fActiver(id, c), 'a2f.arreter': (c) => compte.a2fArreter(c), 'a2f.verifier': (c) => compte.a2fVerifier(c), 'a2f.renouveler': (c) => compte.a2fRenouveler(c), 'a2f.reste': () => compte.a2fReste(),
    'amis.sync': () => compte.synchroniser().then(() => true), 'amis.voir': (id) => compte.voir(id), 'amis.chercher': (t) => compte.chercher(t), 'amis.demander': (id) => compte.demander(id), 'amis.repondre': (id, o) => compte.repondre(id, o), 'amis.retirer': (id) => compte.retirer(id), 'amis.epingler': (id, o) => compte.epingler(id, o), 'amis.bloquer': (id, o) => compte.bloquer(id, o), 'amis.signaler': (id, m, d) => compte.signaler(id, m, d),
    'studio.invitation': (q, o) => compte.invitation(q, o), 'studio.avisLu': (id) => compte.avisLu(id), 'studio.retour': (j, t, x) => compte.retour(j, t, x),
    'compte.exporter': async () => telecharger('KING_DUCK_mes_donnees.json', JSON.stringify({ ...((await compte.session()) ? await compte.donnees() : {}), bibliotheque: lire('bibliotheque.json', {}) }, null, 2), 'application/json'),
    'texte.enregistrer': (nom, t) => telecharger(nom, t, 'text/plain;charset=utf-8'),
    lien: (u) => { const x = new URL(u); if (x.protocol !== 'https:' || !conf.liens.includes(x.hostname)) throw new ErreurKD('inconnu', 'Lien refusé.'); window.open(x.hostname === 'kingduckstudios.com' ? x.pathname + x.search : x.href, 'kd-studio'); return true; },
  };
  window.KD = {
    instantane: () => ({ web: true, pc: /Windows NT/.test(navigator.userAgent), launcherPret: !!catalogue.launcher?.pret, version: 'web', catalogue, ...jeux(), reseau: compte.reseau, horsligne: compte.horsligne, comptes: true, obligatoire: false, fournisseurs: compte.externes, bibliotheque: lire('bibliotheque.json', {}), dossier: '', maj: { etat: 'inconnu' }, systeme: 'web' }),
    async appeler(m, ...a) { try { return { ok: true, valeur: (await (Object.hasOwn(actions, m) ? actions[m](...a) : dansLauncher())) ?? null }; } catch (e) { const x = e instanceof ErreurKD ? e : compte.erreur(e); return { ok: false, code: x.code, texte: x.message }; } },
    sur(cb) { ecoute = cb; for (const [t, v] of attente.splice(0)) cb(t, v); },
  };
  // ----- pont vers l'app installée sur le PC -----
  const pont = document.createElement('script'); pont.src = '/launcher/web/app.js'; document.head.append(pont);
  // ----- arrivée : une session déjà ouverte entre directement -----
  if (entree && compte.reseau?.profil) location.replace(SITE + 'accueil.html' + location.hash);
  window.addEventListener('load', async () => {
    const s = await compte.session().catch(() => null);
    if (entree) { compte.lireFournisseurs().catch(() => {}); if (new URLSearchParams(location.search).has('error')) window.notify?.('La connexion a été annulée ou refusée. Réessaie.'); if (s) { try { window.suivre(await compte.suite()); } catch (e) { window.notify?.(e.message); } } return; }
    if (s) compte.synchroniser().catch((e) => { if (e.code === 'a2f_requise') { compte.oublier(); location.replace(SITE + 'index.html'); } }); else if (compte.reseau) { compte.oublier(); emettre('deconnecte'); }
  });
  setInterval(() => { if (!document.hidden && !entree) compte.synchroniser().catch(() => {}); }, 60000);
})();

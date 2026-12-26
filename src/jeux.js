'use strict';
/* Catalogue, téléchargement, installation, lancement et temps de jeu. */
const fs = require('fs'), fsp = fs.promises, path = require('path'), crypto = require('crypto');
const { spawn } = require('child_process');
const { app, shell } = require('electron');
const { pipeline } = require('stream/promises');
const { Transform } = require('stream');
const yauzl = require('yauzl');
const { lire, ecrire, ErreurKD, conf, magasin } = require('./commun');
const MARQUE = '.king-duck.json';
const embarque = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'catalogue.json'), 'utf8'));
const horsWindows = process.platform !== 'win32';

class Jeux {
  constructor(prevenir) {
    this.prevenir = prevenir; this.fiches = magasin ? Object.fromEntries(Object.entries(magasin.jeux).map(([id, j]) => [id, { dossier: path.dirname(path.resolve(magasin.racine, j.exe)), exe: path.basename(j.exe.replace(/\\/g, '/')), version: j.version }])) : lire('jeux.json', {}); this.travaux = {}; this.enJeu = {}; this.erreurs = {}; this.reglages = {}; this.beta = lire('beta.json', []); this.acces = { tests: [], interdits: [] };
    const cache = lire('catalogue.json', null);
    this.catalogue = this.adapter(this.valider(cache) && cache.numero >= embarque.numero ? cache : embarque) || this.adapter(embarque);
  }
  // Dans la version Microsoft, on ne montre que les jeux du paquet, sans adresse de téléchargement ni code bêta.
  adapter(c) {
    if (!magasin) return c;
    const l = c.jeux.filter((j) => magasin.jeux[j.id]).map(({ fichier: _f, beta: _b, sortieLe: _s, ...j }) => ({ ...j, ...magasin.jeux[j.id].fiche, id: j.id, version: magasin.jeux[j.id].version })), n = { ...c, jeux: l };
    return this.valider(n) ? n : null;
  }
  parLeStore() { if (magasin) throw new ErreurKD('magasin', 'Ici, c’est le Microsoft Store qui installe et met à jour le jeu.'); }
  valider(c) {
    return !!c && Number.isInteger(c.numero) && Array.isArray(c.jeux) && c.jeux.length > 0 && c.jeux.every((j) => /^[a-z0-9-]{2,40}$/.test(j.id) && typeof j.titre === 'string' && typeof j.version === 'string' && (j.badges === undefined || (Array.isArray(j.badges) && j.badges.length <= 100 && j.badges.every((b) => /^[a-z0-9-]{2,40}$/.test(b?.id) && typeof b.nom === 'string' && typeof b.detail === 'string'))) && (j.beta === undefined || (Array.isArray(j.beta) && j.beta.every((x) => /^[a-f0-9]{64}$/.test(x))))
      && (!j.fichier || (this.adresseSure(j.fichier.url) && /^[a-f0-9]{64}$/.test(j.fichier.sha256) && j.fichier.taille > 0 && typeof j.fichier.exe === 'string' && !path.isAbsolute(j.fichier.exe) && !j.fichier.exe.split(/[\\/]/).includes('..'))));
  }
  // Le jeu écrit ses badges gagnés dans ce fichier : {"version":1,"badges":["fin"]}. Rien n'est cru sur parole : taille, forme et liste connue.
  fichierBadges(id) { return path.join(app.getPath('userData'), 'badges', id + '.json'); }
  lireBadges(id) {
    try {
      const f = this.fichierBadges(id); if (fs.statSync(f).size > 20000) return []; const d = JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
      const connus = new Set((this.jeu(id).badges || []).map((b) => b.id)); return d.version === 1 && Array.isArray(d.badges) ? [...new Set(d.badges)].filter((x) => connus.has(x)) : [];
    } catch { return []; }
  }
  releverBadges(id) {
    const l = this.lireBadges(id), vus = lire('badges_vus.json', {}), nouveaux = l.filter((x) => !(vus[id] || []).includes(x));
    if (nouveaux.length) { vus[id] = [...(vus[id] || []), ...nouveaux]; ecrire('badges_vus.json', vus); this.diffuser(); }
    if (l.length) this.prevenir('badges', { id, liste: l, nouveaux });
  }
  adresseSure(u) {
    try { const x = new URL(u); return (x.protocol === 'https:' && conf.hotes.includes(x.hostname)) || (!app.isPackaged && x.hostname === '127.0.0.1'); } catch { return false; }
  }
  jeu(id) { const j = this.catalogue.jeux.find((x) => x.id === id); if (!j) throw new ErreurKD('jeu_inconnu', 'Jeu introuvable.'); return j; }
  async actualiser() {
    if (!conf.catalogue || !this.adresseSure(conf.catalogue)) return false;
    const r = await fetch(conf.catalogue, { cache: 'no-store', signal: AbortSignal.timeout(12000) });
    if (!r.ok) return false;
    const c = await r.json();
    if (!this.valider(c) || c.numero < this.catalogue.numero) return false;
    const n = this.adapter(c); if (!n) return false;
    this.catalogue = n; ecrire('catalogue.json', c); this.prevenir('catalogue', n); this.diffuser(); return true;
  }
  sorti(j) { return !!j.fichier && (!j.sortieLe || Date.now() >= Date.parse(j.sortieLe) || this.acces.tests.includes(j.id) || (j.beta || []).some((h) => this.beta.includes(h))); }
  // Accès donnés ou retirés par le staff, reçus avec le compte.
  droits(r) { const a = { tests: r?.tests || [], interdits: r?.interdits || [] }; if (JSON.stringify(a) !== JSON.stringify(this.acces)) { this.acces = a; this.diffuser(); } }
  // Code bêta : le catalogue public ne contient que son empreinte.
  async debloquer(code) {
    this.parLeStore();
    const h = crypto.createHash('sha256').update('king-duck:' + code.toUpperCase().replace(/[^A-Z0-9]/g, '')).digest('hex'), trouve = () => this.catalogue.jeux.filter((j) => (j.beta || []).includes(h));
    if (!trouve().length) await this.actualiser().catch(() => {}); const l = trouve();
    if (!l.length) throw new ErreurKD('code_beta', 'Ce code n’est pas valable. Vérifie-le avec la personne qui te l’a donné.');
    if (!this.beta.includes(h)) { this.beta.push(h); ecrire('beta.json', this.beta); } this.diffuser();
    if (!l.some((j) => j.fichier)) throw new ErreurKD('beta_attente', 'Ton code est bon ! Le jeu n’est pas encore en ligne, le bouton apparaîtra tout seul.');
    return l.map((j) => j.titre);
  }
  exe(id) { const f = this.fiches[id]; return f && path.join(f.dossier, f.exe); }
  etat(j) {
    const t = this.travaux[j.id], f = this.fiches[j.id];
    if (this.enJeu[j.id]) return this.enJeu[j.id].pret ? 'cours' : 'lancement';
    if (t) return 'installation';
    if (f) { if (this.erreurs[j.id] || !fs.existsSync(this.exe(j.id))) return 'erreur'; return this.sorti(j) && f.version !== j.version ? 'maj' : 'jouer'; }
    return this.sorti(j) ? 'installer' : 'bientot';
  }
  instantane() {
    const etats = {}, suivi = {};
    for (const j of this.catalogue.jeux) {
      etats[j.id] = this.etat(j); const f = this.fiches[j.id], t = this.travaux[j.id], p = lire('parties.json', {})[j.id] || {};
      suivi[j.id] = { badges: lire('badges_vus.json', {})[j.id] || [], secondes: p.secondes || 0, derniere: p.derniere || null, version: f?.version || null, dossier: f?.dossier || null, erreur: this.erreurs[j.id] || null,
        travail: t ? { phase: t.phase, fait: t.fait, total: t.total, vitesse: t.vitesse, pause: t.pause } : null };
    }
    return { etats, suivi };
  }
  diffuser() { this.prevenir('jeux', this.instantane()); }
  dossierParDefaut() { return this.reglages.dossier || path.join(app.getPath('home'), 'KING DUCK', 'Jeux'); }
  async stockage(dossier = this.dossierParDefaut()) {
    let d = path.resolve(dossier); while (!fs.existsSync(d) && path.dirname(d) !== d) d = path.dirname(d);
    const s = await fsp.statfs(d); return { dossier, libre: s.bavail * s.bsize, total: s.blocks * s.bsize };
  }
  async installer(id) {
    this.parLeStore();
    const j = this.jeu(id); if (this.travaux[id]) return this.reprendre(id);
    if (this.enJeu[id]) throw new ErreurKD('en_jeu', 'Ferme le jeu avant de continuer.');
    if (!this.sorti(j)) throw new ErreurKD('pas_sorti', 'Ce jeu n’est pas encore sorti.');
    const cible = this.fiches[id]?.dossier || path.join(this.dossierParDefaut(), j.titre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 _-]/g, '').trim() || id);
    const st = await this.stockage(path.dirname(cible)), besoin = j.fichier.taille + (j.fichier.tailleInstalle || j.fichier.taille * 1.3) + 2e8;
    if (st.libre < besoin) throw new ErreurKD('disque_plein', `Il manque de la place : il faut ${(besoin / 1e9).toFixed(1).replace('.', ',')} Go libres pendant l’installation.`);
    if (fs.existsSync(cible) && !fs.existsSync(path.join(cible, MARQUE)) && (await fsp.readdir(cible)).length) throw new ErreurKD('dossier_occupe', 'Le dossier « ' + cible + ' » contient déjà des fichiers. Choisis un autre dossier dans les paramètres.');
    const t = (this.travaux[id] = { phase: 'telechargement', fait: 0, total: j.fichier.taille, vitesse: 0, pause: false, stop: new AbortController(), cible });
    delete this.erreurs[id]; this.diffuser(); this.travail(j, t); return true;
  }
  async travail(j, t) {
    const zip = path.join(path.dirname(t.cible), '.telechargements', `${j.id}-${j.fichier.sha256.slice(0, 12)}.zip.partiel`), neuf = t.cible + '.nouveau', ancien = t.cible + '.ancien';
    const nouvelle = !this.fiches[j.id];
    try {
      await fsp.mkdir(path.dirname(zip), { recursive: true });
      await this.telecharger(j, t, zip);
      t.phase = 'verification'; t.fait = 0; this.diffuser();
      if ((await this.empreinte(zip, t)) !== j.fichier.sha256) { await fsp.rm(zip, { force: true }); throw new ErreurKD('fichier_abime', 'Le fichier téléchargé est abîmé. Réessaie.'); }
      t.phase = 'extraction'; t.fait = 0; this.diffuser();
      await fsp.rm(neuf, { recursive: true, force: true });
      await this.extraire(zip, neuf, t);
      const exe = this.trouver(neuf, j.fichier.exe); if (!exe) throw new ErreurKD('exe_absent', 'Le jeu téléchargé est incomplet.');
      ecrireMarque(neuf, { id: j.id, version: j.version });
      await fsp.rm(ancien, { recursive: true, force: true });
      if (fs.existsSync(t.cible)) await fsp.rename(t.cible, ancien);
      try { await fsp.rename(neuf, t.cible); } catch (e) { if (fs.existsSync(ancien)) await fsp.rename(ancien, t.cible); throw e; }
      this.fiches[j.id] = { dossier: t.cible, exe, version: j.version, installeLe: new Date().toISOString() }; ecrire('jeux.json', this.fiches);
      fsp.rm(ancien, { recursive: true, force: true }).catch(() => {}); fsp.rm(zip, { force: true }).catch(() => {});
      if (nouvelle && this.reglages.raccourci) this.raccourci(j.id);
      delete this.travaux[j.id]; this.diffuser(); this.prevenir('installe', { id: j.id, titre: j.titre, maj: !nouvelle });
    } catch (e) {
      await fsp.rm(neuf, { recursive: true, force: true }).catch(() => {});
      if (t.annule) { await fsp.rm(zip, { force: true }).catch(() => {}); delete this.travaux[j.id]; this.diffuser(); return; }
      if (t.pause) { t.vitesse = 0; this.diffuser(); return; }
      delete this.travaux[j.id]; this.diffuser();
      const texte = e instanceof ErreurKD ? e.message : ['ENOSPC'].includes(e.code) ? 'Il n’y a plus de place sur le disque.' : ['EACCES', 'EPERM', 'EBUSY'].includes(e.code) ? 'Windows bloque un fichier du jeu. Ferme le jeu, puis réessaie.' : 'Le téléchargement s’est interrompu. Vérifie ta connexion et réessaie : il reprendra où il s’est arrêté.';
      this.prevenir('erreur', { id: j.id, titre: j.titre, texte });
    }
  }
  async ouvrir(url, debut, signal) {
    for (let i = 0; i < 6; i++) {
      if (!this.adresseSure(url)) throw new ErreurKD('adresse', 'Adresse de téléchargement refusée.');
      const r = await fetch(url, { redirect: 'manual', signal, headers: debut ? { Range: `bytes=${debut}-` } : {} });
      if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { url = new URL(r.headers.get('location'), url).href; await r.body?.cancel(); continue; }
      return r;
    }
    throw new ErreurKD('adresse', 'Trop de redirections.');
  }
  async telecharger(j, t, zip) {
    let essais = 0;
    for (;;) {
      let deja = fs.existsSync(zip) ? (await fsp.stat(zip)).size : 0;
      if (deja > j.fichier.taille) { await fsp.rm(zip); deja = 0; }
      if (deja === j.fichier.taille) { t.fait = deja; return; }
      try {
        const r = await this.ouvrir(j.fichier.url, deja, t.stop.signal);
        if (r.status === 200) deja = 0; else if (r.status !== 206) throw new ErreurKD('serveur', 'Le téléchargement est indisponible pour le moment (' + r.status + ').');
        t.fait = deja; let ref = Date.now(), repere = deja, dernier = 0; const moi = this;
        const compteur = new Transform({ transform(bloc, _e, fin) {
          t.fait += bloc.length; const n = Date.now(); if (t.fait > j.fichier.taille) return fin(new ErreurKD('fichier_abime', 'Le fichier reçu ne correspond pas au jeu.'));
          if (n - dernier > 300) { dernier = n; if (n - ref > 1200) { t.vitesse = Math.round(((t.fait - repere) / (n - ref)) * 1000); ref = n; repere = t.fait; } moi.diffuser(); }
          fin(null, bloc); } });
        await pipeline(r.body, compteur, fs.createWriteStream(zip, { flags: deja ? 'a' : 'w' }));
        if (t.fait === j.fichier.taille) return;
        throw new Error('incomplet');
      } catch (e) {
        if (t.stop.signal.aborted || e instanceof ErreurKD || e.code === 'ENOSPC' || ++essais > 5) throw e;
        t.vitesse = 0; this.diffuser(); await new Promise((ok) => setTimeout(ok, 1500 * essais));
      }
    }
  }
  async empreinte(f, t) { const h = crypto.createHash('sha256'); let vu = 0; for await (const b of fs.createReadStream(f, { highWaterMark: 1 << 20 })) { if (t.stop.signal.aborted) throw new Error('arret'); h.update(b); t.fait += b.length; if (Date.now() - vu > 300) { vu = Date.now(); this.diffuser(); } } return h.digest('hex'); }
  extraire(zip, cible, t) {
    const racine = path.resolve(cible) + path.sep;
    return new Promise((ok, non) => yauzl.open(zip, { lazyEntries: true, decodeStrings: true }, (e, z) => {
      if (e) return non(new ErreurKD('fichier_abime', 'L’archive du jeu est illisible.'));
      let vu = 0; const fini = (err) => { z.close(); err ? non(err) : ok(); }; t.total = 0; z.on('error', fini); z.on('end', () => fini());
      z.on('entry', async (en) => { try {
        if (t.stop.signal.aborted) throw new Error('arret');
        const dest = path.resolve(cible, en.fileName); if (!(dest + path.sep).startsWith(racine)) throw new ErreurKD('fichier_abime', 'Archive refusée : chemin interdit.');
        if (en.fileName.endsWith('/')) { await fsp.mkdir(dest, { recursive: true }); return z.readEntry(); }
        await fsp.mkdir(path.dirname(dest), { recursive: true });
        z.openReadStream(en, async (er, s) => { if (er) return fini(er); try { s.on('data', (b) => { t.fait += b.length; if (Date.now() - vu > 300) { vu = Date.now(); this.diffuser(); } }); await pipeline(s, fs.createWriteStream(dest)); z.readEntry(); } catch (x) { fini(x); } });
      } catch (x) { fini(x); } }); t.total = this.jeuTailleInstalle(t) ; z.readEntry();
    }));
  }
  jeuTailleInstalle(t) { const id = Object.keys(this.travaux).find((k) => this.travaux[k] === t), j = id && this.jeu(id); return j?.fichier.tailleInstalle || Math.round((j?.fichier.taille || 1) * 1.3); }
  trouver(racine, exe) {
    if (fs.existsSync(path.join(racine, exe))) return exe;
    for (const d of fs.readdirSync(racine, { withFileTypes: true })) if (d.isDirectory() && fs.existsSync(path.join(racine, d.name, exe))) return path.join(d.name, exe);
    return null;
  }
  pause(id) { const t = this.travaux[id]; if (!t || t.phase !== 'telechargement' || t.pause) return; t.pause = true; t.stop.abort(); }
  reprendre(id) { const t = this.travaux[id]; if (!t?.pause) return; t.pause = false; t.stop = new AbortController(); this.diffuser(); this.travail(this.jeu(id), t); }
  async annuler(id) {
    const t = this.travaux[id]; if (!t) return; t.annule = true;
    if (t.pause) { t.pause = false; await fsp.rm(path.join(path.dirname(t.cible), '.telechargements', `${id}-${this.jeu(id).fichier.sha256.slice(0, 12)}.zip.partiel`), { force: true }); delete this.travaux[id]; this.diffuser(); } else t.stop.abort();
  }
  async lancer(id) {
    const j = this.jeu(id), f = this.fiches[id]; if (this.enJeu[id]) return; if (this.acces.interdits.includes(id)) throw new ErreurKD('interdit', 'Ton accès à ce jeu est suspendu par l’équipe de King Duck Studios.'); if (!f) throw new ErreurKD('non_installe', 'Installe d’abord le jeu.');
    const exe = this.exe(id); if (!fs.existsSync(exe)) { this.erreurs[id] = 'fichier_manquant'; this.diffuser(); throw new ErreurKD(magasin ? 'magasin' : 'fichier_manquant', magasin ? 'Un fichier du jeu manque. Réinstalle Hôtel Minuit depuis le Microsoft Store.' : 'Un fichier du jeu manque. Répare-le pour continuer.'); }
    const debut = Date.now(), e = (this.enJeu[id] = { pret: false, debut });
    this.diffuser();
    const badges = this.fichierBadges(id); fs.mkdirSync(path.dirname(badges), { recursive: true });
    const p = spawn(exe, [], { cwd: path.dirname(exe), detached: true, stdio: 'ignore', shell: false, env: { ...process.env, KING_DUCK_BADGES: badges } }); e.proc = p;
    fs.watchFile(badges, { interval: 2500 }, () => this.releverBadges(id));
    const fin = (code, err) => {
      if (this.enJeu[id] !== e) return; delete this.enJeu[id]; fs.unwatchFile(badges); const s = Math.round((Date.now() - debut) / 1000);
      if (err || (code && s < 8)) { this.erreurs[id] = 'lancement'; this.diffuser(); this.prevenir('erreur', { id, titre: j.titre, texte: magasin ? 'Le jeu n’a pas démarré. Réessaie. Si ça continue, réinstalle-le depuis le Microsoft Store.' : 'Le jeu n’a pas démarré. Répare-le, puis réessaie.' }); return; }
      const parties = lire('parties.json', {}), avant = parties[id]; parties[id] = { secondes: (avant?.secondes || 0) + s, derniere: new Date().toISOString() }; ecrire('parties.json', parties);
      this.releverBadges(id); this.diffuser(); this.prevenir('partie-finie', { id, titre: j.titre, secondes: s, premiere: !avant });
    };
    p.on('error', () => fin(1, true)); p.on('exit', (code) => fin(code)); p.unref();
    setTimeout(() => { if (this.enJeu[id] === e) { e.pret = true; delete this.erreurs[id]; this.diffuser(); this.prevenir('partie-lancee', { id }); } }, 1800);
  }
  quitter(id) { this.enJeu[id]?.proc?.kill(); }
  async reparer(id) { if (magasin) { if (!fs.existsSync(this.exe(id) || '')) throw new ErreurKD('magasin', 'Un fichier du jeu manque. Réinstalle Hôtel Minuit depuis le Microsoft Store.'); delete this.erreurs[id]; this.diffuser(); return this.lancer(id); } if (this.erreurs[id] === 'lancement' && fs.existsSync(this.exe(id) || '')) { delete this.erreurs[id]; } return this.installer(id); }
  async desinstaller(id) {
    this.parLeStore();
    const f = this.fiches[id]; if (!f) return; if (this.enJeu[id] || this.travaux[id]) throw new ErreurKD('en_jeu', 'Ferme le jeu avant de le désinstaller.');
    // On n'efface qu'un dossier créé par KING DUCK pour ce jeu.
    let m = null; try { m = JSON.parse(fs.readFileSync(path.join(f.dossier, MARQUE), 'utf8')); } catch {}
    if (m?.id === id) await fsp.rm(f.dossier, { recursive: true, force: true, maxRetries: 3 }); else if (fs.existsSync(f.dossier)) throw new ErreurKD('dossier_inconnu', 'Ce dossier n’a pas été créé par KING DUCK. Efface-le toi-même.');
    delete this.fiches[id]; delete this.erreurs[id]; ecrire('jeux.json', this.fiches);
    if (!horsWindows) fsp.rm(path.join(app.getPath('desktop'), this.jeu(id).titre + '.lnk'), { force: true }).catch(() => {});
    this.diffuser();
  }
  raccourci(id) {
    const j = this.jeu(id); if (horsWindows || magasin) return false;
    return shell.writeShortcutLink(path.join(app.getPath('desktop'), j.titre + '.lnk'), 'create', { target: process.execPath, args: '--jouer=' + id, description: j.titre + ' · KING DUCK', icon: this.exe(id), iconIndex: 0 });
  }
  ouvrirDossier(id) { const f = this.fiches[id]; if (f) shell.openPath(f.dossier); }
}
function ecrireMarque(d, v) { fs.writeFileSync(path.join(d, MARQUE), JSON.stringify(v)); }
module.exports = { Jeux };

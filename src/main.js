'use strict';
const { app, BrowserWindow, protocol, ipcMain, shell, dialog, Tray, Menu, Notification, session } = require('electron');
const fs = require('fs'), path = require('path');
app.commandLine.appendSwitch('disable-component-update');
protocol.registerSchemesAsPrivileged([{ scheme: 'kd', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
if (!app.isPackaged && process.env.KD_DONNEES) app.setPath('userData', process.env.KD_DONNEES);
const { lire, ecrire, ErreurKD, conf, magasin } = require('./commun');
const { Jeux } = require('./jeux'), { Compte } = require('./compte');
const UI = path.join(__dirname, '..', 'ui'), SITE = 'kd://app/';
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', ttf: 'font/ttf', ico: 'image/x-icon', mp4: 'video/mp4', txt: 'text/plain; charset=utf-8' };
let win, tray, quitte = false, jeux, compte, reglages, maj = { etat: 'inconnu' };
const envoyer = (t, v) => { if (win && !win.isDestroyed()) win.webContents.send('kd:evenement', t, v); };
const alerte = (titre, corps, cle) => {
  if (cle && reglages[cle] === false) return; if (reglages.silenceJeu !== false && Object.keys(jeux.enJeu).length) return;
  if (win?.isFocused()) return; if (Notification.isSupported()) { const n = new Notification({ title: titre, body: corps, icon: path.join(UI, 'identite/png/tete-256.png'), silent: !!reglages.muet }); n.on('click', montrer); n.show(); }
};
function evenement(t, v) {
  if (t === 'devant') return montrer();
  if (t === 'reseau') jeux.droits(v);
  if (t === 'jeux' && win && !win.isDestroyed()) { const x = Object.values(v.suivi).find((y) => y.travail)?.travail; win.setProgressBar(x?.total ? Math.min(1, x.fait / x.total) : -1, { mode: x?.pause ? 'paused' : 'normal' }); }
  if (t === 'suspendu' || t === 'deconnecte') jeux.droits(null);
  if (t === 'installe') alerte(v.maj ? 'Mise à jour terminée' : 'Installation terminée', v.titre + ' est prêt.', 'installation');
  if (t === 'demande') alerte('Nouvelle demande d’ami', v.pseudo + ' veut t’ajouter.', 'demandes');
  if (t === 'badges') { if (compte.reseau?.profil) compte.badgesJeu(v.id, v.liste).catch(() => {}); else for (const x of v.nouveaux) envoyer('badge', { badge: v.id + ':' + x }); return; }
  if (t === 'partie-lancee' && reglages.reduire !== false) win?.minimize();
  if (t === 'partie-lancee' || t === 'partie-finie') compte.synchroniser().catch(() => {});
  if (t === 'partie-finie') montrer();
  envoyer(t, v);
}
function montrer() { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
function appliquer() {
  jeux.reglages = { dossier: reglages.dossier, raccourci: !!reglages.raccourci };
  if (process.platform === 'win32' && app.isPackaged && !magasin) app.setLoginItemSettings({ openAtLogin: !!reglages.windows, args: ['--discret'] });
}
const garde = (v, t, max = 300) => { if (typeof v !== t || (t === 'string' && v.length > max)) throw new ErreurKD('inconnu', 'Valeur refusée.'); return v; };
const s = (v, m) => garde(v, 'string', m), b = (v) => garde(v, 'boolean'), uuid = (v) => { if (!/^[0-9a-f-]{36}$/.test(v)) throw new ErreurKD('inconnu', 'Membre inconnu.'); return v; };
// Seules ces actions peuvent être demandées par la fenêtre.
const actions = {
  'jeu.installer': (id) => jeux.installer(s(id)), 'jeu.reparer': (id) => jeux.reparer(s(id)), 'jeu.pause': (id) => jeux.pause(s(id)), 'jeu.reprendre': (id) => jeux.reprendre(s(id)), 'jeu.annuler': (id) => jeux.annuler(s(id)),
  'jeu.lancer': (id) => jeux.lancer(s(id)), 'jeu.quitter': (id) => jeux.quitter(s(id)), 'jeu.desinstaller': (id) => jeux.desinstaller(s(id)), 'jeu.dossier': (id) => jeux.ouvrirDossier(s(id)), 'jeu.raccourci': (id) => jeux.raccourci(s(id)),
  'jeux.debloquer': (c) => jeux.debloquer(s(c, 40)), 'jeux.stockage': () => jeux.stockage(), 'jeux.actualiser': () => jeux.actualiser(),
  'jeux.choisirDossier': async () => { jeux.parLeStore(); const r = await dialog.showOpenDialog(win, { title: 'Dossier des jeux', defaultPath: jeux.dossierParDefaut(), properties: ['openDirectory', 'createDirectory'] }); if (r.canceled) return null; reglages.dossier = path.basename(r.filePaths[0]).toUpperCase() === 'KING DUCK' ? r.filePaths[0] : path.join(r.filePaths[0], 'KING DUCK'); ecrire('reglages.json', reglages); appliquer(); return jeux.stockage(); },
  reglages: (p) => { garde(p, 'object'); for (const k of ['windows', 'reduire', 'raccourci', 'verifier', 'demandes', 'actu', 'badge', 'installation', 'silenceJeu', 'muet']) if (typeof p[k] === 'boolean') reglages[k] = p[k]; ecrire('reglages.json', reglages); appliquer(); },
  bibliotheque: (p) => { const t = JSON.stringify(garde(p, 'object')); if (t.length < 200000) ecrire('bibliotheque.json', JSON.parse(t)); },
  'compte.connexion': (e, m) => compte.connexion(s(e), s(m)), 'compte.inscription': (e, m, p) => compte.inscription(s(e), s(m), s(p, 20)), 'compte.pseudoLibre': (p) => compte.pseudoLibre(s(p, 20)), 'compte.verifier': (e, c, t) => compte.verifier(s(e), s(c, 12), s(t, 12)), 'compte.renvoyer': (e, t) => compte.renvoyer(s(e), s(t, 12)),
  'compte.oubli': (e) => compte.oubli(s(e)), 'compte.nouveauMdp': (m) => compte.nouveauMdp(s(m)), 'compte.creerProfil': (p, a) => compte.creerProfil(s(p, 20), garde(a, 'number')), 'compte.a2f': (c) => compte.a2f(s(c, 12)), 'compte.secours': (c) => compte.secours(s(c, 20)), 'compte.externe': (id) => compte.externe(s(id, 20)), 'compte.annulerExterne': () => compte.annulerExterne(),
  'compte.deconnexion': (p) => compte.deconnexion(!!p), 'compte.changerMdp': (a, n) => compte.changerMdp(s(a), s(n)), 'compte.pseudo': (p) => compte.pseudo(s(p, 20)), 'compte.profil': (p) => compte.profil(garde(p, 'object')), 'compte.sessions': () => compte.sessions(), 'compte.fermerSession': (id) => compte.fermerSession(uuid(id)), 'compte.supprimer': (p) => compte.supprimer(s(p, 20)), 'compte.masquer': (j, o) => compte.masquer(s(j, 40), b(o)),
  'a2f.preparer': (n) => compte.a2fPreparer(s(n, 60)), 'a2f.activer': (id, c) => compte.a2fActiver(uuid(id), s(c, 6)), 'a2f.arreter': (c) => compte.a2fArreter(s(c, 6)), 'a2f.verifier': (c) => compte.a2fVerifier(s(c, 6)), 'a2f.renouveler': (c) => compte.a2fRenouveler(s(c, 6)), 'a2f.reste': () => compte.a2fReste(),
  'amis.sync': () => compte.synchroniser().then(() => true), 'amis.voir': (id) => compte.voir(uuid(id)), 'amis.chercher': (t) => compte.chercher(s(t, 20)), 'amis.demander': (id) => compte.demander(uuid(id)), 'amis.repondre': (id, o) => compte.repondre(uuid(id), b(o)), 'amis.retirer': (id) => compte.retirer(uuid(id)), 'amis.epingler': (id, o) => compte.epingler(uuid(id), b(o)), 'amis.bloquer': (id, o) => compte.bloquer(uuid(id), b(o)), 'amis.signaler': (id, m, d) => compte.signaler(uuid(id), s(m, 60), s(d, 400)),
  'studio.invitation': (q, o) => compte.invitation(s(q, 40), b(o)), 'studio.avisLu': (id) => compte.avisLu(garde(id, 'number')), 'studio.retour': (j, t, x) => compte.retour(s(j, 40), s(t, 70), s(x, 1600)),
  'compte.exporter': async () => { const d = (await compte.session()) ? await compte.donnees() : {}; const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), 'KING_DUCK_mes_donnees.json'), filters: [{ name: 'JSON', extensions: ['json'] }] }); if (r.canceled) return false; fs.writeFileSync(r.filePath, JSON.stringify({ ...d, bibliotheque: lire('bibliotheque.json', {}), parties_sur_ce_pc: lire('parties.json', {}) }, null, 2)); return true; },
  'texte.enregistrer': async (nom, t) => { const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), path.basename(s(nom, 80))) }); if (r.canceled) return false; fs.writeFileSync(r.filePath, s(t, 4000)); return true; },
  lien: (u) => { const x = new URL(s(u, 500)); if (x.protocol !== 'https:' || !(conf.liens || []).includes(x.hostname)) throw new ErreurKD('inconnu', 'Lien refusé.'); return shell.openExternal(x.href); },
  'maj.verifier': () => verifierMaj(), 'maj.installer': () => { if (maj.etat === 'prete') { quitte = true; require('electron-updater').autoUpdater.quitAndInstall(); } },
};
async function verifierMaj() {
  if (magasin) return { etat: 'magasin', version: app.getVersion() };
  if (!app.isPackaged) return { etat: 'dev', version: app.getVersion() };
  try { const { autoUpdater } = require('electron-updater'); autoUpdater.autoDownload = true; autoUpdater.logger = null;
    if (!verifierMaj.pret) { verifierMaj.pret = true; autoUpdater.on('update-downloaded', (i) => { maj = { etat: 'prete', version: i.version }; envoyer('maj', maj); }); autoUpdater.on('error', () => {}); }
    const r = await autoUpdater.checkForUpdates(); const v = r?.updateInfo?.version; return v && v !== app.getVersion() ? (maj.etat === 'prete' ? maj : { etat: 'telecharge', version: v }) : { etat: 'ajour', version: app.getVersion() };
  } catch { return { etat: 'erreur', version: app.getVersion() }; }
}
function instantane() { return { version: app.getVersion(), catalogue: jeux.catalogue, ...jeux.instantane(), reseau: compte.reseau, horsligne: compte.horsligne, comptes: compte.actif, obligatoire: compte.actif && !conf.sansCompte, fournisseurs: compte.externes, bibliotheque: lire('bibliotheque.json', {}), dossier: jeux.dossierParDefaut(), magasin: magasin?.nom || null, maj, systeme: process.platform }; }
const cheznous = (e) => e.senderFrame && e.senderFrame.url.startsWith(SITE);
ipcMain.on('kd:instantane', (e) => { e.returnValue = cheznous(e) ? instantane() : null; });
ipcMain.handle('kd:appel', async (e, m, args) => {
  if (!cheznous(e) || !Object.hasOwn(actions, m)) return { ok: false, code: 'refuse', texte: 'Action refusée.' };
  if (/^(compte|a2f|amis|studio)\./.test(m) && !compte.actif) return { ok: false, code: 'hors_ligne', texte: 'Les comptes ne sont pas encore ouverts.' };
  try { return { ok: true, valeur: (await actions[m](...(Array.isArray(args) ? args : []))) ?? null }; }
  catch (x) { if (!(x instanceof ErreurKD) && !app.isPackaged) console.error(m, x); return { ok: false, code: x.code || 'inconnu', texte: x instanceof ErreurKD ? x.message : 'Quelque chose a coincé. Réessaie dans un instant.' }; }
});
function creer(discret) {
  win = new BrowserWindow({ width: 1440, height: 900, minWidth: 1000, minHeight: 660, show: false, backgroundColor: '#0f1016', title: 'KING DUCK', autoHideMenuBar: true, icon: path.join(UI, 'identite/KING_DUCK.ico'), webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false, devTools: !app.isPackaged } });
  win.removeMenu(); win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith(SITE + 'polices/')) win.webContents.send('kd:evenement', 'licence', url.split('/').pop()); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, u) => { if (!u.startsWith(SITE)) e.preventDefault(); }); win.webContents.on('will-attach-webview', (e) => e.preventDefault());
  win.once('ready-to-show', () => { if (!discret) win.show(); }); win.on('close', (e) => { if (!quitte && reglages.reduire !== false && tray) { e.preventDefault(); win.hide(); } });
  win.loadURL(SITE + (compte.reseau?.profil ? 'accueil.html' : 'index.html'));
}
// Un site ouvre l'app avec kingduck://ouvrir, ou un jeu avec kingduck://jouer/<jeu>. Tout le reste de l'adresse est ignoré.
function ouvrirJeu(id) {
  montrer(); const j = jeux.catalogue.jeux.find((x) => x.id === id); if (!j || jeux.enJeu[id]) return;
  if (['jouer', 'maj'].includes(jeux.etat(j))) return void jeux.lancer(id).catch((e) => envoyer('erreur', { id, titre: j.titre, texte: e.message }));
  const dire = () => envoyer('demande-jeu', { id }); if (win.webContents.isLoading()) win.webContents.once('did-finish-load', dire); else dire();
}
const lancerDepuis = (argv) => {
  const u = argv.find((x) => /^kingduck:/i.test(x)); if (u) { const m = /^kingduck:\/\/jouer\/([a-z0-9-]{2,40})\/?$/i.exec(u); if (!m) return false; ouvrirJeu(m[1].toLowerCase()); return true; }
  const a = argv.find((x) => x.startsWith('--jouer=')); if (a) { const id = a.slice(8); jeux.lancer(id).catch((e) => { montrer(); envoyer('erreur', { id, titre: 'KING DUCK', texte: e.message }); }); return true; } return false;
};
if (!app.requestSingleInstanceLock()) app.quit(); else {
  app.on('second-instance', (_e, argv) => { if (!lancerDepuis(argv)) montrer(); });
  if (!magasin) app.setAppUserModelId('com.kingduck.launcher'); // le paquet du Store a déjà sa propre identité
  if (process.platform === 'win32' && app.isPackaged && !magasin) app.setAsDefaultProtocolClient('kingduck', process.execPath, ['--']);
  app.whenReady().then(async () => {
    protocol.handle('kd', async (q) => {
      const u = new URL(q.url), f = path.normalize(path.join(UI, decodeURIComponent(u.pathname))); if (u.hostname !== 'app' || !f.startsWith(UI + path.sep)) return new Response('', { status: 404 });
      try {
        const t = (await fs.promises.stat(f)).size, type = TYPES[path.extname(f).slice(1)] || 'application/octet-stream', r = /bytes=(\d+)-(\d*)/.exec(q.headers.get('range') || '');
        const h = { 'Content-Type': type, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Accept-Ranges': 'bytes', 'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'" };
        if (r) { const a = +r[1], z = r[2] ? Math.min(+r[2], t - 1) : t - 1; const d = Buffer.alloc(z - a + 1), fd = await fs.promises.open(f); await fd.read(d, 0, d.length, a); await fd.close(); return new Response(d, { status: 206, headers: { ...h, 'Content-Range': `bytes ${a}-${z}/${t}`, 'Content-Length': String(d.length) } }); }
        return new Response(await fs.promises.readFile(f), { headers: h });
      } catch { return new Response('', { status: 404 }); }
    });
    session.defaultSession.setPermissionRequestHandler((_w, p, ok) => ok(p === 'clipboard-sanitized-write'));
    reglages = lire('reglages.json', {}); jeux = new Jeux(evenement);
    compte = new Compte(evenement, () => Object.keys(jeux.enJeu)[0] || null); jeux.droits(compte.reseau); appliquer();
    const debut = compte.demarrer().catch(() => {}); await Promise.race([debut, new Promise((ok) => setTimeout(ok, 2500))]);
    // Version Microsoft : fermer la fenêtre ferme vraiment l'app, sinon le Store ne pourrait pas la mettre à jour.
    if (!magasin) try { tray = new Tray(path.join(UI, process.platform === 'win32' ? 'identite/KING_DUCK.ico' : 'identite/png/tete-32.png')); tray.setToolTip('KING DUCK'); tray.setContextMenu(Menu.buildFromTemplate([{ label: 'Ouvrir KING DUCK', click: montrer }, { type: 'separator' }, { label: 'Quitter', click: () => { quitte = true; app.quit(); } }])); tray.on('click', montrer); } catch { tray = null; }
    creer(process.argv.includes('--discret')); lancerDepuis(process.argv);
    const veille = () => { compte.synchroniser().catch(() => {}); }; setInterval(veille, 60000); setInterval(() => { if (compte.horsligne) veille(); }, 15000);
    const cat = () => { if (reglages.verifier !== false) jeux.actualiser().catch(() => {}); }; cat(); setInterval(cat, 10 * 60000); setInterval(() => jeux.diffuser(), 60000); verifierMaj(); setInterval(verifierMaj, 4 * 3600000);
  });
  app.on('before-quit', () => { quitte = true; }); app.on('window-all-closed', () => app.quit());
}

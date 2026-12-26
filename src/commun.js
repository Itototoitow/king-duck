'use strict';
const fs = require('fs'), path = require('path');
const { app } = require('electron');
const dossier = () => app.getPath('userData');
function lire(nom, defaut) { try { return JSON.parse(fs.readFileSync(path.join(dossier(), nom), 'utf8')); } catch { return structuredClone(defaut); } }
// Écriture en deux temps : une coupure de courant ne laisse jamais un fichier à moitié écrit.
function ecrire(nom, valeur) {
  const f = path.join(dossier(), nom);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f + '.tmp', JSON.stringify(valeur, null, 1)); fs.renameSync(f + '.tmp', f);
}
class ErreurKD extends Error { constructor(code, texte) { super(texte || code); this.code = code; } }
let conf = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config.json'), 'utf8'));
if (!app.isPackaged && process.env.KD_CONFIG) conf = JSON.parse(fs.readFileSync(process.env.KD_CONFIG, 'utf8'));
// Version Microsoft Store : un fichier « magasin.json » posé à côté du .exe dit quels jeux sont déjà dans le paquet.
// Dans ce mode, KING DUCK ne télécharge et n'installe jamais rien : c'est le Store qui s'en charge.
function lireMagasin() {
  const f = app.isPackaged ? path.join(path.dirname(process.execPath), 'magasin.json') : process.env.KD_MAGASIN; if (!f || !fs.existsSync(f)) return null;
  const m = JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')), l = Object.entries(m.jeux || {});
  if (m.magasin !== 'microsoft' || !l.length || !l.every(([id, j]) => /^[a-z0-9-]{2,40}$/.test(id) && typeof j.exe === 'string' && !path.isAbsolute(j.exe) && !j.exe.split(/[\\/]/).includes('..') && typeof j.version === 'string')) throw new Error('magasin.json est incorrect.');
  return { nom: m.magasin, racine: path.dirname(f), jeux: m.jeux };
}
const magasin = lireMagasin();
if (magasin && app.isPackaged) app.setPath('userData', path.join(app.getPath('appData'), 'KING DUCK Microsoft')); // séparé du launcher du site
module.exports = { lire, ecrire, ErreurKD, conf, dossier, magasin };

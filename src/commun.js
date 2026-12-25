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
module.exports = { lire, ecrire, ErreurKD, conf, dossier };

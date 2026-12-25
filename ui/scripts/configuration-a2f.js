'use strict';
/* Double authentification : le serveur vérifie tout, l'écran ne garde aucun secret après la fermeture. */
let enCours = null, codesNeufs = null;
const factorBtn = (a, body, cls = 'kd-sub', attrs = '') => `<button type="button" class="${cls}" data-factor="${a}" ${attrs}>${body}</button>`;
const factorLogo = (id) => (['microsoft', 'google'].includes(id) ? providerIcon(id) : icon(id === 'authy' ? 'mobile' : 'key', 24));
function factorModal(titre, contenu, cls = '') { modalKD(titre, contenu, 'factor-modal ' + cls); dialog.scrollTop = 0; }
const attente = (titre) => factorModal(titre, '<p><span class="spinner"></span> Un instant…</p>');
async function openFactor() {
  enCours = null; if (!state.compteTest.double) return selectApp();
  attente('Gérer l’A2F'); const r = await appelKD('a2f.reste'); if (!dialog.open) return;
  factorModal('Gérer l’A2F', `<div class="factor-state">${icon('shield', 24)}<div><strong>${esc(factorName(state.compteTest.nom))}</strong><small>${r.ok ? r.valeur + ' code(s) de secours disponible(s)' : ''}</small></div><span class="good">${icon('ok', 20)} Activée</span></div>
  <div class="menu">${factorBtn('renouveler', icon('key') + ' Nouveaux codes de secours ' + icon('next', 16), 'menu-item')}${factorBtn('remplacer', icon('mobile') + ' Changer d’application ' + icon('next', 16), 'menu-item')}${factorBtn('arreter', icon('shield') + ' Désactiver l’A2F', 'menu-item')}</div>`);
}
function selectApp() {
  factorModal('Choisis ton application', `<p>Un code temporaire sera demandé après ton mot de passe.</p><div class="factor-list">${E.a2f.applications.map(([id, nom]) => factorBtn('application', factorLogo(id) + esc(nom) + icon('next', 18), 'menu-item', 'data-app="' + id + '"')).join('')}</div><div class="form-actions">${btn('fermer', 'Annuler', 'secondary')}</div>`);
}
async function factorSetup(id) {
  const app = E.a2f.applications.find(([k]) => k === id); if (!app) return;
  if (enCours?.app !== id) { attente('Associer une application'); const r = await appelKD('a2f.preparer', app[1]); if (!dialog.open) return; if (!r.ok) return infoKD('Double authentification', r.texte); enCours = { app: id, ...r.valeur }; }
  const qr = qrcode(0, 'M'); qr.addData(enCours.uri); qr.make();
  factorModal('Associer une application', `<div class="pairing"><div role="img" aria-label="QR code de ton compte KING DUCK" class="factor-qr">${qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true })}</div>
 <div><strong class="factor-app">${factorLogo(id)} ${esc(app[1])}</strong><p>${esc(app[2])}</p><details class="manual-key"><summary>Saisir la clé manuellement</summary><p>KING DUCK · 6 chiffres · 30 s</p><div><code>${esc(enCours.cle)}</code>${factorBtn('copier-cle', icon('copy', 18), 'square', label('Copier la clé'))}</div></details></div></div>
 ${noteKD('Ne montre ce QR code à personne.', 'lock')}<div class="form-actions">${factorBtn('choix', 'Changer d’application', 'link')}${factorBtn('confirmer', 'Vérifier le code ' + icon('right', 18), 'primary')}</div>`, 'factor-wide');
}
const operations = { activer: ['Vérifie ton code', 'Activer l’A2F', 'Entre le code à six chiffres affiché dans ton application.'], arreter: ['Désactiver l’A2F ?', 'Désactiver', 'Le code ne sera plus demandé à la connexion et les codes de secours seront supprimés.'], renouveler: ['Nouveaux codes de secours', 'Renouveler', 'Les anciens codes ne fonctionneront plus.'], remplacer: ['Changer d’application', 'Continuer', 'Ton application actuelle reste active jusqu’à la validation de la nouvelle.'] };
function factorChallenge(op) {
  const [titre, cta, texte] = operations[op];
  factorModal(titre, `<p>${texte}</p><form data-kd-form="a2f" data-operation="${op}" autocomplete="off" novalidate><label>Code de l’application<input name="code" class="factor-code" inputmode="numeric" maxlength="6" type="text" required autocomplete="off" spellcheck="false" placeholder="000000" aria-describedby="erreur-a2f"></label><div id="erreur-a2f" class="kd-error" role="alert"></div><div class="form-actions">${factorBtn('retour', icon('prev', 16) + ' Retour', 'link')}<button type="submit" class="primary">${cta}</button></div></form>`);
}
function factorCodes(neuf) {
  factorModal(neuf ? 'A2F activée' : 'Codes de secours', `<p>Si tu perds ton téléphone, un de ces codes te permettra de te connecter et de couper l’A2F. Ils ne seront plus jamais affichés : garde-les maintenant, ailleurs que sur ce PC si possible.</p><div class="rescue-codes">${codesNeufs.map((c) => `<code>${esc(c)}</code>`).join('')}</div><div class="factor-tools">${factorBtn('telecharger', icon('download', 17) + ' Enregistrer')}${factorBtn('copier-codes', icon('copy', 17) + ' Copier')}</div><div class="form-actions">${btn('fermer', 'C’est noté', 'primary')}</div>`);
}
async function factorCopy(v, el) { try { await navigator.clipboard.writeText(v); el.innerHTML = icon('check', 18) + ' Copié'; } catch { notify('Sélectionne le texte et utilise Ctrl + C.'); } }
dialog.addEventListener('click', (e) => {
  const el = e.target.closest('[data-factor]'); if (!el) return; const a = el.dataset.factor;
  if (a === 'application') return factorSetup(el.dataset.app); if (a === 'choix') return selectApp(); if (a === 'confirmer') return factorChallenge('activer');
  if (a === 'retour') return el.closest('form')?.dataset.operation === 'activer' ? factorSetup(enCours.app) : openFactor();
  if (['arreter', 'remplacer', 'renouveler'].includes(a)) return factorChallenge(a);
  if (a === 'copier-cle') return factorCopy(enCours.cle, el); if (a === 'copier-codes') return factorCopy(codesNeufs.join('\n'), el);
  if (a === 'telecharger') appelKD('texte.enregistrer', 'KING_DUCK_codes_de_secours.txt', 'KING DUCK · Codes de secours\n\n' + codesNeufs.join('\n')).then((r) => r.ok && r.valeur && notify('Codes enregistrés.'));
});
dialog.addEventListener('input', (e) => { if (e.target.classList.contains('factor-code')) { e.target.value = e.target.value.replace(/\D/g, ''); const n = $('#erreur-a2f'); if (n) n.textContent = ''; } });
dialog.addEventListener('submit', async (e) => {
  const f = e.target; if (f.dataset.kdForm !== 'a2f') return; e.preventDefault(); if (f.getAttribute('aria-busy')) return; const op = f.dataset.operation, code = f.elements.code.value;
  if (code.length !== 6) { $('#erreur-a2f').textContent = 'Entre les six chiffres.'; return; } f.setAttribute('aria-busy', 'true');
  const r = op === 'activer' ? await appelKD('a2f.activer', enCours.id, code) : await appelKD('a2f.' + { arreter: 'arreter', renouveler: 'renouveler', remplacer: 'verifier' }[op], code); f.removeAttribute('aria-busy');
  if (!r.ok) { const n = $('#erreur-a2f'); if (n) { n.textContent = r.texte; f.elements.code.select(); } return; }
  if (op === 'arreter') { dialog.close(); render(); return flashSaved('A2F désactivée'); } if (op === 'remplacer') { enCours = null; return selectApp(); }
  codesNeufs = r.valeur; enCours = null; render(); factorCodes(op === 'activer');
});
dialog.addEventListener('close', () => { if (!dialog.open) { enCours = null; codesNeufs = null; } });

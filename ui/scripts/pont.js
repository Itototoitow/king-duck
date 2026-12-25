'use strict';
/* Lien entre les écrans et le moteur : état réel, événements et progression. */
const appelKD = async (m, ...a) => { try { return await window.KD.appeler(m, ...a); } catch { return { ok: false, code: 'inconnu', texte: 'Quelque chose a coincé. Réessaie.' }; } };
const go = (o) => (o >= 1e9 ? (o / 1e9).toFixed(2).replace('.', ',') + ' Go' : Math.round(o / 1e6) + ' Mo');
function composerReseau(s, r) {
  s.compteTest = { double: !!r?.a2f, nom: (r?.a2fNom || '').split(' · ')[0], email: r?.email || '', externe: r && r.fournisseur !== 'email' ? r.fournisseur : '' };
  s.social = structuredClone(E.socialVide); s.vitrine = { niveau: 1, banniere: 'baie', phrase: 0, insigne: 'couronne' }; s.confidentialite = { profil: 'prive', jeux: 'prive', temps: 'prive' }; s.badges = r?.badges || [];
  if (!r?.profil) { s.membre = s.invite ? { pseudo: E.identite, avatar: E.compte.avatar, statut: 'dispo', invite: true } : null; return s; }
  const p = r.profil; s.membre = { id: p.id, pseudo: p.pseudo, avatar: p.avatar, statut: p.statut, invite: false }; s.vitrine = { niveau: p.niveau, banniere: p.banniere, phrase: p.phrase, insigne: p.insigne }; s.confidentialite = { profil: p.profil, jeux: p.jeux, temps: p.temps };
  const gens = new Map(E.personnes.map((x) => [x.id, x]));
  for (const g of ['bloques', 'envoye', 'recu', 'amis']) for (const x of r[g]) { gens.set(x.id, { statut: 'absent', ...x }); s.social[g].push(x.id); if (x.epingle) s.social.epingles.push(x.id); }
  E.personnes = [...gens.values()]; return s;
}
const travailTexte = (t) => { if (!t) return 'Installation'; const p = t.total ? Math.min(99, Math.floor((t.fait / t.total) * 100)) : 0; return t.pause ? 'En pause · ' + p + ' %' : { telechargement: 'Téléchargement', verification: 'Vérification', extraction: 'Installation' }[t.phase] + ' ' + p + ' %'; };
const travailDetail = (t) => t.phase !== 'telechargement' ? 'Presque fini.' : t.pause ? go(t.fait) + ' sur ' + go(t.total) + ' · En pause' : go(t.fait) + ' sur ' + go(t.total) + (t.vitesse ? ' · ' + go(t.vitesse) + '/s · ' + (((t.total - t.fait) / t.vitesse) < 60 ? 'moins d’une minute' : 'environ ' + Math.ceil((t.total - t.fait) / t.vitesse / 60) + ' min') : '');
function telechargementsHTML() {
  const f = games().filter((g) => g.travail); if (!f.length) return '<p>Aucun téléchargement en cours.</p>' + (E.K.maj?.etat === 'prete' ? majHTML() : '');
  return f.map((g) => { const t = g.travail; return `<div class="kd-dl"><div class="space"><strong>${esc(g.titre)}</strong><span data-prog-texte="${g.id}">${travailTexte(t)}</span></div><progress max="1000" value="${t.total ? Math.round((t.fait / t.total) * 1000) : 0}" data-prog-barre="${g.id}" aria-label="Avancement"></progress><small data-prog-detail="${g.id}">${travailDetail(t)}</small>
  <div class="form-actions">${btn('dl-annuler', 'Annuler', 'link', gid(g))}${t.phase === 'telechargement' ? btn(t.pause ? 'dl-reprendre' : 'dl-pause', t.pause ? 'Reprendre' : 'Mettre en pause', 'secondary', gid(g)) : ''}</div></div>`; }).join('') + '<p>Tu peux fermer cette fenêtre, ça continue.</p>';
}
const majHTML = () => `<p>Une nouvelle version de KING DUCK est prête.</p><div class="form-actions">${btn('maj-installer', 'Redémarrer et installer', 'primary wide')}</div>`;
function progresser() {
  for (const g of games()) { if (!g.travail) continue; const t = g.travail; for (const n of $$('[data-prog-texte="' + g.id + '"]')) n.textContent = travailTexte(t);
    for (const n of $$('[data-prog-barre="' + g.id + '"]')) n.value = t.total ? Math.round((t.fait / t.total) * 1000) : 0; for (const n of $$('[data-prog-detail="' + g.id + '"]')) n.textContent = travailDetail(t); }
}
// Barre de téléchargement, visible en bas de toutes les pages tant que le jeu s'installe.
let barrePrete = null;
function barreTelechargement() {
  let b = $('#kd-barre'); const g = page === 'connexion' ? null : games().find((x) => x.travail) || barrePrete, t = g?.travail, cle = g ? [g.id, t?.phase, t?.pause].join() : '';
  document.body.classList.toggle('avec-barre', !!g);
  if (!g) return void b?.remove();
  if (!b) { b = document.createElement('section'); b.id = 'kd-barre'; b.setAttribute('aria-label', 'Téléchargement'); document.body.append(b); }
  if (b.dataset.cle === cle) return;
  const garde = b.contains(document.activeElement); b.dataset.cle = cle; b.classList.toggle('en-pause', !!t?.pause);
  b.innerHTML = t
    ? `<div class="kd-barre-vue">${art(g.visuel, '', '')}</div><div class="kd-barre-texte"><div><strong>${esc(g.titre)}</strong><span data-prog-texte="${g.id}">${travailTexte(t)}</span></div><progress max="1000" value="${t.total ? Math.round((t.fait / t.total) * 1000) : 0}" data-prog-barre="${g.id}" aria-label="Avancement"></progress><small data-prog-detail="${g.id}">${travailDetail(t)}</small></div>${t.phase === 'telechargement' ? btn(t.pause ? 'dl-reprendre' : 'dl-pause', icon(t.pause ? 'play' : 'pause', 20) + (t.pause ? 'Reprendre' : 'Pause'), t.pause ? 'primary' : 'secondary', gid(g)) : ''}${btn('telechargements', 'Détails', 'link')}`
    : `<div class="kd-barre-vue">${art(g.visuel, '', '')}</div><div class="kd-barre-texte"><div><strong>${esc(g.titre)} est prêt !</strong></div><small>L’installation est terminée.</small></div>${btn('barre-jouer', icon('play', 20) + 'Jouer', 'primary', gid(g))}${btn('barre-fermer', 'Fermer', 'link')}`;
  if (garde) b.querySelector('button')?.focus();
}
function redessiner() {
  if (page === 'connexion' || typeof render !== 'function') return; const a = document.activeElement, sel = a?.matches?.('input[type=search],input[type=text]') ? [a.id, a.selectionStart, a.selectionEnd] : null, y = scrollY;
  render(); window.scrollTo(0, y); if (sel?.[0] && !dialog.open) { const n = document.getElementById(sel[0]); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(sel[1], sel[2]); } catch {} } }
}
// Avertissement du staff : montré une fois, jusqu'à ce que le joueur confirme l'avoir lu.
function montrerAvis() { const a = E.K.reseau?.avis?.[0]; if (!a || page === 'connexion' || state.invite || typeof openDialog !== 'function' || dialog.open) return; openDialog('Avertissement', `<p>L’équipe de King Duck Studios t’a envoyé un avertissement${a.jeu ? ' pour ' + esc(a.jeu) : ''}.</p><p><strong>${esc(a.motif)}</strong></p><p>Si ça recommence, ton compte peut être suspendu.</p>` + btn('avis-lu', 'J’ai compris', 'primary', 'data-val="' + Number(a.id) + '"')); }
window.addEventListener('load', () => {
  let t = ''; try { t = sessionStorage.getItem('kd-suspendu') || ''; sessionStorage.removeItem('kd-suspendu'); } catch {}
  barreTelechargement();
  if (page !== 'connexion') { let j = ''; try { j = sessionStorage.getItem('kd-jouer') || ''; sessionStorage.removeItem('kd-jouer'); } catch {} if (j) setTimeout(demanderJeu, 900, j); }
  if (t && page === 'connexion') openDialog('Compte suspendu', '<p>' + esc(t) + '</p>' + btn('fermer', 'Fermer', 'secondary')); else montrerAvis();
});
// Les badges gagnés pendant une partie sont annoncés tous ensemble, une fois le jeu fermé.
const badgesGagnes = []; let minuteurBadges = 0;
function annoncerBadges() {
  if (!badgesGagnes.length || page === 'connexion' || Object.values(E.K.etats).some((x) => x === 'cours' || x === 'lancement')) return;
  if (dialog.open) return void dialog.addEventListener('close', () => setTimeout(annoncerBadges, 300), { once: true });
  const ids = [...new Set(badgesGagnes.splice(0))], l = ids.map((id) => E.vitrine.insignes.find((b) => b.id === id)).filter(Boolean); if (!l.length || !prefs.badge) return;
  openDialog(l.length > 1 ? l.length + ' badges gagnés' : 'Badge gagné', duck('error-duck', true) + '<div class="achievements">' + l.map((b) => medaille({ ...b, acquis: true })).join('') + '</div><div class="form-actions">' + btn('fermer', 'Continuer', 'primary') + '</div>');
}
const majJeux = () => { E.jeux = E.jeuxDepuis(E.K); state.etats = { ...E.K.etats }; };
window.KD.sur((type, v) => {
  const K = E.K;
  if (type === 'jeux') { const avant = JSON.stringify([K.etats, Object.values(K.suivi).map((x) => [x.travail?.phase, x.travail?.pause, x.derniere, x.erreur])]); K.etats = v.etats; K.suivi = v.suivi; majJeux(); const apres = JSON.stringify([K.etats, Object.values(K.suivi).map((x) => [x.travail?.phase, x.travail?.pause, x.derniere, x.erreur])]);
    if (avant !== apres) { redessiner(); const d = $('#kd-telechargements'); if (d) d.innerHTML = telechargementsHTML(); } else progresser(); if (games().some((g) => g.travail)) barrePrete = null; barreTelechargement(); window.proposer?.(); return; }
  if (type === 'reseau') { const meme = JSON.stringify(K.reseau) === JSON.stringify(v); K.reseau = v; if (meme || page === 'connexion') return; composerReseau(state, v); majJeux(); redessiner(); montrerAvis(); window.proposer?.(); return; }
  if (type === 'suspendu') { if (page !== 'connexion') { try { sessionStorage.setItem('kd-suspendu', v); } catch {} location.replace(href('connexion')); } return; }
  if (type === 'horsligne') { K.horsligne = v; state.horsligne = v; redessiner(); if (page === 'connexion') surConnexion?.(type, v); return; }
  if (type === 'catalogue') { K.catalogue = v; majJeux(); redessiner(); return; }
  if (type === 'deconnecte') { if (page !== 'connexion' && !state.invite) location.replace(href('connexion')); return; }
  if (type === 'fournisseurs') { K.fournisseurs = v; if (page === 'connexion') surConnexion?.(type, v); return; }
  if (type === 'erreur') { openDialog(v.titre, (page === 'connexion' ? '' : duck('error-duck', true)) + '<p>' + esc(v.texte) + '</p>' + btn('fermer', 'Fermer', 'secondary')); return; }
  if (type === 'demande-jeu') { if (page === 'connexion') { try { sessionStorage.setItem('kd-jouer', v.id); } catch {} } else demanderJeu(v.id); return; }
  if (type === 'partie-lancee') { barrePrete = null; barreTelechargement(); return; }
  if (type === 'installe') { if (!v.maj) { barrePrete = E.jeux.find((j) => j.id === v.id); barreTelechargement(); } const suivi = $('#kd-telechargements'); if (!v.maj && suivi && dialog.open && page !== 'connexion') { openDialog(v.titre + ' est prêt !', duck('error-duck', true) + '<p>L’installation est terminée. On y va ?</p><div class="form-actions">' + btn('fermer', 'Plus tard', 'secondary') + btn('etat-jeu', 'Jouer', 'primary wide', gid(E.jeux.find((j) => j.id === v.id))) + '</div>'); return; } if (page === 'accueil') $('.royal')?.classList.add('success'); if (shouldNotify('installation')) notify(v.titre + (v.maj ? ' est à jour.' : ' est installé. Tu peux jouer.')); return; }
  if (type === 'partie-finie') { if (v.premiere && !K.reseau?.profil) badgesGagnes.push('cle'); notify('Partie terminée · ' + E.duree(v.secondes)); setTimeout(annoncerBadges, 1800); return; }
  if (type === 'badge') { badgesGagnes.push(v.badge); clearTimeout(minuteurBadges); minuteurBadges = setTimeout(annoncerBadges, 1200); return; }
  if (type === 'demande') { if (shouldNotify('demandes')) notify(v.pseudo + ' t’a envoyé une demande d’ami.'); return; }
  if (type === 'maj') { K.maj = v; notify('Une mise à jour de KING DUCK est prête.'); }
});

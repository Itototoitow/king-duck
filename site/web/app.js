'use strict';
/* Ouvre le launcher installé sur le PC depuis le site, avec l'adresse kingduck://ouvrir.
   Un site ne peut pas savoir si l'app est installée : on demande une fois, puis on retient la réponse. */
(() => {
  if (!/Windows NT/.test(navigator.userAgent)) return;
  const lire = (k, s = localStorage) => { try { return s.getItem(k); } catch { return null; } }, ecrire = (k, v, s = localStorage) => { try { v === null ? s.removeItem(k) : s.setItem(k, v); } catch {} };
  const CHOIX = 'kd:ouvrir-app', ICI = 'kd:rester-ici';
  let boite = null;
  const fermer = () => { boite?.remove(); boite = null; document.documentElement.classList.remove('kd-app-ouverte'); };
  function montrer(plein, titre, texte, boutons) {
    fermer(); boite = document.createElement('section'); boite.className = 'kd-pont' + (plein ? ' plein' : ''); boite.setAttribute('role', plein ? 'alertdialog' : 'region'); boite.setAttribute('aria-label', titre);
    if (plein) document.documentElement.classList.add('kd-app-ouverte');
    const t = document.createElement('strong'), p = document.createElement('p'), d = document.createElement('div'); t.textContent = titre; p.textContent = texte;
    for (const [nom, genre, faire] of boutons) { const b = document.createElement('button'); b.type = 'button'; b.textContent = nom; if (genre) b.className = genre; b.onclick = faire; d.append(b); }
    boite.append(t, p, d); document.body.append(boite); if (plein) d.querySelector('button')?.focus();
  }
  const rester = () => { ecrire(ICI, '1', sessionStorage); fermer(); }, jamais = () => { ecrire(CHOIX, 'non'); fermer(); };
  function ouvrir() {
    ecrire(CHOIX, 'oui'); let partie = false; const vu = () => { partie = true; };
    window.addEventListener('blur', vu, { once: true });
    montrer(true, 'KING DUCK s’ouvre sur ton PC…', 'Si ton navigateur te demande, choisis « Ouvrir KING DUCK ». Coche « Toujours autoriser » pour ne plus avoir la question.', [['Rester sur le site', '', rester]]);
    location.href = 'kingduck://ouvrir';
    setTimeout(() => {
      window.removeEventListener('blur', vu); if (!boite) return;
      montrer(true, partie ? 'C’est parti !' : 'KING DUCK ne s’est pas ouvert ?', partie ? 'KING DUCK est ouvert sur ton PC. Tu peux fermer cet onglet.' : 'Vérifie qu’il est installé et à jour, puis réessaie. Tu peux aussi continuer ici.', [['Réessayer', partie ? '' : 'oui', ouvrir], ['Rester sur le site', '', rester], ['Ne plus ouvrir l’app toute seule', 'lien', jamais]]);
    }, 4000);
  }
  window.KDApp = { ouvrir };
  const style = document.createElement('link'); style.rel = 'stylesheet'; style.href = '/web/app.css'; document.head.append(style);
  document.querySelectorAll('a[href$="KING_DUCK_Installation.exe"]').forEach((a) => a.addEventListener('click', () => ecrire('kd:app-telechargee', '1')));
  const accueil = ['/', '/index.html', '/launcher/index.html', '/launcher/accueil.html'].includes(location.pathname), retour = /[?&](code|error)=/.test(location.search);
  const direct = !document.referrer || new URL(document.referrer).origin !== location.origin;
  if (!accueil || retour || !direct || lire(ICI, sessionStorage)) return;
  const choix = lire(CHOIX);
  if (choix === 'oui') { document.documentElement.classList.add('kd-app-ouverte'); if (document.readyState === 'complete') ouvrir(); else window.addEventListener('load', () => setTimeout(ouvrir, 50)); }
  else if (!choix && (lire('king-duck') || lire('kd:app-telechargee'))) montrer(false, 'KING DUCK est sur ce PC ?', 'On peut l’ouvrir directement quand tu viens sur le site.', [['Oui, ouvrir l’app', 'oui', ouvrir], ['Non', '', jamais]]);
})();

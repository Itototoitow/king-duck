'use strict';
// Réglages d'affichage du poste. La session membre est séparée de ces valeurs.
const prefKey = 'king-duck-v4-affichage';
const groupsKD = {
  compte: [
    'Compte',
    'user',
    'profil session appareil déconnecter pseudo adresse e-mail email mot de passe a2f 2fa otp google microsoft authy double authentification sécurité avatar password email name devices sign out security',
  ],
  confidentialite: [
    'Confidentialité',
    'lock',
    'privé public visibilité profil temps de jeu télécharger données exporter supprimer compte download delete visibility profile play time',
  ],
  systeme: [
    'Système',
    'sliders',
    'général système langue français english démarrage lancer windows startup language minimize réduire barre des tâches accueil',
  ],
  apparence: [
    'Apparence',
    'palette',
    'thème clair sombre automatique taille texte animations densité bibliothèque écran connexion paysage theme font color light dark wallpaper compact background décor arrière-plan fond illustration',
  ],
  jeux: [
    'Jeux',
    'gamepad',
    'disque stockage dossier raccourci drive storage shortcut bureau installation microsoft store mises à jour',
  ],
  notifications: [
    'Notifications',
    'bell',
    'demandes invitations amis actualités badges installations partie ne pas déranger alerte friends achievements requests news do not disturb',
  ],
  accessibilite: [
    'Accessibilité',
    'accessibility',
    'contraste réduire mouvements clavier raccourcis focus lecteur écran motion contrast keyboard reader text size',
  ],
  son: ['Son', 'speaker', 'volume audio muet mute sounds audio sons clic interface effets'],
  apropos: ['À propos', 'info', 'version mise à jour launcher licences charte confidentialité polices'],
};
function readPrefs() {
  let local = {};
  try {
    local = JSON.parse(localStorage.getItem(prefKey) || '{}') || {};
  } catch {}
  const fromTab = state.preferences || {};
  const result = structuredClone(E.interfaceDefaut);
  // Ne reprendre que des clés prévues dans la maquette.
  for (const k of Object.keys(result)) {
    const value = fromTab[k] ?? local[k];
    if (typeof value === typeof result[k]) result[k] = value;
  }
  if (!['accueil', 'bibliotheque', 'boutique', 'amis'].includes(result.demarrage))
    result.demarrage = 'accueil';
  if (E.K.magasin && result.demarrage === 'boutique') result.demarrage = 'accueil';
  if (!Object.hasOwn(E.decors, result.decor)) result.decor = 'baie';
  result.volume = Math.max(0, Math.min(100, result.volume));
  result.tailleTexte = Math.max(100, Math.min(125, result.tailleTexte));
  return result;
}
let prefs = readPrefs();
const desktopTheme = window.matchMedia('(prefers-color-scheme: light)');
const themeName = () =>
  prefs.theme === 'auto' ? (desktopTheme.matches ? 'clair' : 'sombre') : prefs.theme;
const privacyNames = { prive: 'Privé', amis: 'Amis uniquement', public: 'Public' };
function visibilityChoices(limit = 'public') {
  return Object.fromEntries(
    Object.entries(privacyNames).slice(0, Object.keys(privacyNames).indexOf(limit) + 1)
  );
}
function limitAudience(choices) {
  if (!Object.hasOwn(privacyNames, choices.profil)) choices.profil = 'prive';
  if (!Object.hasOwn(privacyNames, choices.jeux)) choices.jeux = 'prive';
  if (!Object.hasOwn(privacyNames, choices.temps)) choices.temps = 'prive';
  if (!Object.hasOwn(visibilityChoices(choices.profil), choices.jeux)) choices.jeux = choices.profil;
  if (!Object.hasOwn(visibilityChoices(choices.jeux), choices.temps)) choices.temps = choices.jeux;
}
const profileLabel = () =>
  ({ prive: 'Profil privé', public: 'Profil public', amis: 'Profil réservé aux amis' })[
    state.confidentialite.profil
  ];
const profileAdvice = () => profileLabel() + '. Seuls tes amis voient ta présence.';
const inGameQuiet = () => prefs.silenceJeu && games().some((g) => status(g) === 'cours');
const shouldNotify = (type) => prefs[type] && !inGameQuiet();
function storePrefs() {
  // Aucun identifiant, secret, champ de compte ou réglage de confidentialité ici.
  try {
    localStorage.setItem(prefKey, JSON.stringify(prefs));
  } catch {}
  state.preferences = prefs;
  appelKD('reglages', JSON.parse(JSON.stringify(prefs)));
  state.reduit = prefs.reduit;
  save();
  applyPreferences();
}
function reloadPreferences() {
  prefs = readPrefs();
  applyPreferences();
}
function applyPreferences() {
  const doc = document.documentElement;
  doc.lang = prefs.langue === 'en' ? 'en' : 'fr';
  doc.dataset.theme = themeName();
  doc.dataset.decor = prefs.decor;
  doc.style.setProperty('--font-scale', String(prefs.tailleTexte / 100));
  doc.classList.toggle('large-type', prefs.tailleTexte > 110);
  doc.classList.toggle('compact-grid', prefs.compact);
  doc.classList.toggle('strong-contrast', prefs.contraste);
  doc.classList.toggle('keyboard', prefs.clavier);
  document.body.classList.toggle('calme', prefs.reduit || !prefs.animations);
  state.reduit = prefs.reduit;
  const live = $('#annonce');
  live?.setAttribute('aria-live', prefs.lecteur ? 'assertive' : 'polite');
  if (prefs.lecteur) main?.setAttribute('aria-label', document.title);
  else main?.removeAttribute('aria-label');
  if (page === 'connexion') {
    const bg = $('.sky');
    if (bg) bg.dataset.scenery = prefs.decor;
  }
}
desktopTheme.addEventListener('change', applyPreferences);
applyPreferences();
if (E.K.web || E.K.magasin) delete groupsKD.jeux; // le dossier des jeux n'existe que dans le launcher
const defaultSection = Object.keys(groupsKD)[0];
function settingsURL(section = defaultSection) {
  if (page === 'parametres') return location.pathname.split('/').pop() + location.search + '#' + section;
  const source = new URLSearchParams({ de: page });
  if (page === 'profil' && params.has('id')) source.set('membre', params.get('id'));
  if (isGame) {
    source.set('jeu', current().id);
    source.set('origine', params.get('de') || 'bibliotheque');
  }
  return href('parametres') + '?' + source.toString() + '#' + section;
}
function returnURL() {
  const prev = params.get('de');
  if (prev === 'profil')
    return href('profil') + (params.has('membre') ? '?id=' + encodeURIComponent(params.get('membre')) : '');
  if (prev === 'jeu')
    return (
      href('jeu') +
      '?' +
      new URLSearchParams({ id: byId(params.get('jeu')).id, de: params.get('origine') || 'bibliotheque' })
    );
  return href(['accueil', 'amis', 'bibliotheque', 'boutique'].includes(prev) ? prev : 'accueil');
}
const cleanText = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
function findGroups(q) {
  return Object.entries(groupsKD).filter(([id, [title, ic, tags]]) => {
    const all = cleanText(
      title + ' ' + id + ' ' + tags + ' ' + (typeof kdTranslate === 'function' ? kdTranslate(title) : '')
    );
    return cleanText(q)
      .split(/\s+/)
      .every((w) => all.includes(w));
  });
}
function settingsMatches(txt) {
  if (txt.length < 2) return '';
  const found = cleanText('paramètres réglages settings').includes(txt)
    ? [[defaultSection, ['Paramètres', 'gear']]]
    : findGroups(txt).slice(0, 3);
  if (!found.length) return '';
  return (
    '<h3>Paramètres</h3>' +
    found
      .map(
        ([id, [name, ic]]) =>
          `<a href="${settingsURL(id)}" class="lookup-row menu-item">${icon(ic, 19)}<span>${name}</span>${icon('next', 16)}</a>`
      )
      .join('')
  );
}
document.addEventListener('keydown', (e) => {
  if (page === 'connexion' || dialog.open) return;
  if ((e.ctrlKey || e.metaKey) && (e.key === ',' || e.code === 'Comma')) {
    e.preventDefault();
    if (page !== 'parametres') location.href = settingsURL();
  }
});
let audioContext;
// Bref bruit de contact filtré. Aucune lecture au démarrage ni musique intégrée.
function soundCheck(isTest = false) {
  if (prefs.muet || !prefs.volume || inGameQuiet()) return false;
  try {
    audioContext ??= new AudioContext();
    const audio = audioContext;
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    const duration = isTest ? 0.14 : 0.05;
    const buf = audio.createBuffer(1, Math.floor(audio.sampleRate * duration), audio.sampleRate);
    const channel = buf.getChannelData(0);
    for (let n = 0; n < channel.length; n++)
      channel[n] = (Math.random() * 2 - 1) * Math.exp((-6 * n) / channel.length);
    const source = audio.createBufferSource(),
      filter = audio.createBiquadFilter(),
      level = audio.createGain();
    source.buffer = buf;
    filter.type = 'lowpass';
    filter.frequency.value = isTest ? 2400 : 1600;
    level.gain.value = ((isTest ? 0.5 : 0.2) * prefs.volume) / 100;
    source.connect(filter).connect(level).connect(audio.destination);
    source.start();
    return true;
  } catch {
    return false;
  }
}
document.addEventListener(
  'click',
  (e) => {
    if (
      prefs.sonsClic &&
      e.isTrusted &&
      e.target.closest('button:not(:disabled),a,input[type=checkbox],select') &&
      !e.target.closest('[data-rule=muet],[data-config=essai-son]')
    )
      soundCheck();
  },
  true
);

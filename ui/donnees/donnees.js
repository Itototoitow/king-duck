'use strict';
/* Données réelles du launcher. Tout vient du moteur (window.KD), rien n'est inventé ici. */
window.EXEMPLES = (() => {
  const K = window.KD.instantane();
  const net = (v) => (typeof v === 'string' ? v.replace(/[<>]/g, '') : Array.isArray(v) ? v.map(net) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, net(x)])) : v);
  const duree = (s) => { const m = Math.floor(s / 60); return s < 60 ? 'Moins d’une minute' : m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min'; };
  const quand = (d) => {
    const t = new Date(d), n = new Date(), j = Math.round((new Date(n.toDateString()) - new Date(t.toDateString())) / 864e5), h = t.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ');
    return j <= 0 ? 'Aujourd’hui à ' + h : j === 1 ? 'Hier à ' + h : j < 7 ? 'Il y a ' + j + ' jours' : 'Le ' + t.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  };
  const insignes = [
    { id: 'couronne', nom: 'Première couronne', detail: 'Rejoindre KING DUCK', icone: 'crown', couleur: 'or' },
    { id: 'cle', nom: 'Premier séjour', detail: 'Lancer Hôtel Minuit', icone: 'key', couleur: 'or', jeu: 'minuit' },
    { id: 'galaxie', nom: 'Explorateur', detail: 'Jouer à trois jeux', icone: 'star', couleur: 'bleu' },
  ];
  // Les badges de chaque jeu viennent du catalogue. Leur identifiant complet est « jeu:badge ».
  const tous = (k) => [...insignes, ...net(k.catalogue.jeux).flatMap((j) => (j.badges || []).map((b) => ({ icone: 'award', couleur: 'or', ...b, id: j.id + ':' + b.id, jeu: j.id })))];
  function jeux(k) {
    return net(k.catalogue.jeux).map((j) => {
      const l = k.suivi[j.id] || {}, s = k.reseau?.parties?.find((p) => p.jeu === j.id), sec = Math.max(l.secondes || 0, s?.secondes || 0), der = [l.derniere, s?.derniere].filter(Boolean).sort().pop();
      const joue = !!der, mes = tous(k).filter((b) => b.jeu === j.id), gagnes = k.reseau?.profil ? k.reseau.badges || [] : [...(joue ? ['cle'] : []), ...(l.badges || []).map((x) => j.id + ':' + x)];
      return { prix: 0, ancienPrix: null, photos: [], phrase: j.description, ...j, actus: [...net(k.reseau?.actus || []).filter((a) => a.jeu === j.id).map((a) => ({ type: 'Annonce', titre: a.titre, texte: a.texte, image: 'hotel', date: new Date(a.le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) })), ...(j.actus || [])], version: l.version || j.version, suivi: joue ? duree(sec) : '', derniere: joue ? quand(der) : '', travail: l.travail, erreur: l.erreur, dossier: l.dossier,
        badges: mes.map((b) => ({ ...b, acquis: gagnes.includes(b.id), rang: gagnes.indexOf(b.id) })) };
    });
  }
  return {
    K, duree, quand, jeuxDepuis: jeux, jeux: jeux(K),
    defaut: { ordre: [], tri: 'recent', recents: [], vue: 'grille', favoris: [], masques: [], collections: [], alertes: [], etats: {}, dernier: K.catalogue.jeux[0].id, onglet: 'tous', reduit: false, membre: null, social: null, vitrine: null, confidentialite: null, compteTest: null },
    identite: 'Invité',
    photos: { hotel: 'La façade de l’hôtel', couloir: 'Le Concierge', reception: 'La réception', hall: 'La salle de bal', ascenseur: 'Le Portier' },
    statutAmis: 'Aucun ami en ligne',
    maquettes: { hotel: 'hotel-minuit.jpg', scenes: 'interieurs.jpg', autres: 'catalogue.webp' },
    etats: { installer: 'Installer', installation: 'Installation', maj: 'Mettre à jour', jouer: 'Jouer', lancement: 'Lancement', cours: 'En cours', erreur: K.magasin ? 'Réessayer' : 'Réparer', bientot: 'Bientôt', indisponible: 'Indisponible' },
    prixGratuit: 'Gratuit',
    bientot: { id: 'projet', titre: 'Prochain jeu King Duck Studios', description: 'Il n’est pas encore annoncé.' },
    compte: {
      obligatoire: K.obligatoire, avatar: 4, minLongueur: 10, age: 15, fournisseurs: [['discord', 'Discord'], ['google', 'Google'], ['twitch', 'Twitch'], ['microsoft', 'Microsoft'], ['github', 'GitHub'], ['apple', 'Apple']],
      avatars: ['Groom', 'Astronaute', 'Archer', 'Pilote', 'DJ', 'Scaphandrier', 'Ninja', 'Mage', 'Skateur'],
      charte: ['Respecte les autres joueurs. Pas de harcèlement, de menaces, de propos haineux ni d’usurpation d’identité.', 'Ne mets aucune information personnelle dans ton pseudo : ni nom complet, ni téléphone, ni adresse.', 'Un pseudo ou un comportement signalé peut entraîner la suspension du compte.', 'Il faut avoir au moins 15 ans pour créer un compte KING DUCK.'],
      prive: ['Pour créer ton compte, KING DUCK garde ton adresse e-mail, ton mot de passe chiffré, ton pseudo et ton avatar.', 'Il garde aussi tes amis, tes réglages de profil, tes badges, ton temps de jeu et la date de ta dernière connexion.', 'Ces données servent uniquement à faire marcher ton compte. Elles ne sont ni vendues, ni utilisées pour de la publicité. Elles sont hébergées dans l’Union européenne, à Paris, par Supabase.', 'Ton profil est privé au départ. Les autres membres peuvent seulement trouver ton pseudo et ton avatar.', 'Tu peux télécharger tes données ou supprimer ton compte à tout moment dans Paramètres → Confidentialité.'],
    },
    personnes: [],
    statuts: { dispo: 'En ligne', occupe: 'Occupé', invisible: 'Invisible', jeu: 'En jeu', absent: 'Hors ligne' },
    motifs: ['Harcèlement', 'Pseudo inapproprié', 'Usurpation d’identité', 'Spam ou arnaque', 'Autre'],
    socialVide: { amis: [], recu: [], envoye: [], bloques: [], epingles: [], signales: [], panne: false },
    interfaceDefaut: { langue: 'fr', demarrage: 'accueil', windows: false, reduire: true, theme: 'sombre', decor: 'baie', tailleTexte: 100, animations: true, compact: false, contraste: false, clavier: false, lecteur: false, reduit: false, raccourci: false, verifier: true, demandes: true, actu: true, badge: true, installation: true, silenceJeu: true, muet: false, volume: 40, sonsClic: false },
    decors: { baie: 'Baie au crépuscule', aurore: 'Aurore boréale', nuages: 'Îles célestes', neons: 'Nuit électrique', espace: 'Orbite rouge' },
    systeme: { version: K.version, polices: [['DM Sans', 'dm-sans-LICENCE.txt'], ['Space Grotesk', 'space-grotesk-LICENCE.txt'], ['Cormorant Garamond', 'cormorant-garamond-LICENCE.txt']] },
    vitrine: { get insignes() { return tous(K); }, phrases: ['', 'Les jeux d’horreur, toujours dans le noir.', 'Une dernière partie, promis.', 'En quête de tous les secrets.', 'Ici pour les histoires et les beaux paysages.', 'Toujours partant pour un défi.', 'Collectionneur de badges.', 'Je joue à mon rythme.'] },
    a2f: { applications: [
      ['google', 'Google Authenticator', 'Dans Google Authenticator, touche « + » puis scanne ce QR code.'],
      ['microsoft', 'Microsoft Authenticator', 'Dans Microsoft Authenticator, touche « + », choisis « Autre compte » et scanne ce QR code.'],
      ['authy', 'Twilio Authy', 'Ajoute un compte dans Authy, puis scanne ce QR code.'],
      ['autre', 'Autre application', 'Ajoute un compte à codes temporaires et scanne ce QR code.'] ] },
  };
})();

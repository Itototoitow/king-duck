'use strict';
// Catalogue local des libellés de la démo. Le contenu éditorial des studios reste dans sa langue.
const englishUI = Object.fromEntries(
  `
Paramètres|Settings
Adresse vérifiée dans la démo|Email verified in this demo
Exemple · Une demande d’ami est en attente.|Preview · You have a pending friend request.
Exemple · Un nouvel article est disponible.|Preview · A new article is available.
Exemple · Installation terminée.|Preview · Installation complete.
Exemple · Badge gagné !|Preview · Badge earned!
Mode Ne pas déranger actif pendant la partie.|Do not disturb is on while you play.
Toutes les notifications sont désactivées.|All notifications are turned off.
Activer les animations|Enable animations
Réglages réinitialisés|Settings reset
Le pseudo ne correspond pas.|The display name does not match.
Fichier d’exemple préparé.|Your sample file is ready.
Les deux mots de passe sont différents.|The passwords do not match.
Utilise un mot de passe différent.|Choose a different password.
Choisis un mot de passe différent.|Choose a different password.
Indique le mot de passe fictif actuel.|Enter your current demo password.
Adresse indisponible.|Email address unavailable.
Adresse e-mail invalide.|Invalid email address.
Le son est indisponible.|Audio is unavailable.
Paramètres · Ctrl + ,|Settings · Ctrl + ,
Rubriques des paramètres|Settings sections
Rechercher un réglage|Find a setting
Aucun réglage trouvé.|No settings found.
Effacer la recherche|Clear search
Réinitialiser les réglages|Reset settings
Réinitialiser les réglages ?|Reset settings?
Le thème, le décor, les préférences et la confidentialité reviendront aux valeurs par défaut. Ton compte, tes amis et ta bibliothèque seront conservés.|Reset your theme, backdrop, preferences and privacy to their defaults. Your account, friends and library will stay as they are.
Réinitialiser|Reset
Fermer les paramètres|Close settings
Échap|Esc
Enregistré|Saved
Modification enregistrée|Changes saved
Général|General
Apparence|Appearance
Compte|Account
Confidentialité|Privacy
Jeux|Games
Accessibilité|Accessibility
Son|Sound
À propos|About
Démarrage|Startup
Page de démarrage|Start page
Page affichée après la connexion.|The page shown after you sign in.
Lancer avec Windows|Start with Windows
Ouvrir KING DUCK au démarrage du PC.|Open KING DUCK when you start your PC.
Réduire à la fermeture|Minimize on close
Garder le launcher dans la barre des tâches.|Keep the launcher in the taskbar.
Langue|Language
Langue du launcher|Launcher language
Les contenus des jeux restent en français.|Game content stays in French.
Les options Windows sont simulées dans cette version.|Windows options are simulated in this build.
Écran de connexion|Sign-in screen
Décor de connexion|Sign-in backdrop
Agrandir le décor|Preview backdrop
Baie au crépuscule|Sunset Bay
Aurore boréale|Northern Lights
Îles célestes|Sky Islands
Nuit électrique|Electric Night
Orbite rouge|Red Orbit
Thème|Theme
Choisis les couleurs du launcher.|Choose the launcher colors.
Sombre|Dark
Clair|Light
Système|System
Taille du texte|Text size
Ajuste la taille des textes et des menus.|Adjust the size of text and menus.
Densité de la bibliothèque|Library density
Affiche plus de jeux sur une même ligne.|Fit more games in each row.
Compacte|Compact
Animations de l’interface|Interface animations
Transitions, effets de profondeur et mascotte.|Transitions, depth effects and mascot.
Les mouvements sont réduits dans Accessibilité.|Reduced motion is on in Accessibility.
Adresse e-mail|Email address
Non modifiable|Read only
Mon profil|My profile
Voir mon profil|View my profile
Voir le profil|View profile
Modifier le profil|Edit profile
Voir en tant que|View as
Moi|Me
Ami|Friend
Visiteur|Visitor
Jeux joués|Games played
Badge favori|Favorite badge
Changer|Change
Bannière|Banner
Présentation|About me
Seuls le pseudo et l’avatar sont visibles.|Only your display name and avatar are visible.
Ton pseudo et ton avatar restent visibles. Les coordonnées et les réglages du compte restent privés.|Your display name and avatar stay visible. Your contact details and account settings stay private.
Confidentialité du profil|Profile privacy
Aucun badge exposé|No featured badge
Ne pas afficher de badge|Do not display a badge
Profil enregistré.|Profile saved.
Aucune présentation|No introduction
Jeux privés|Private games
Les jeux masqués restent privés.|Hidden games stay private.
Limité aux personnes qui voient les jeux.|Limited to people who can see your games.
Choisis une phrase sans coordonnées ni information personnelle.|Choose a line without personal or contact information.
Les jeux masqués sont exclus. Les durées suivent au maximum la visibilité des jeux.|Hidden games are excluded. Play time is only available to people who can see your games.
Pseudo public, sans coordonnées|Display name without contact details
Authentification à deux facteurs (A2F)|Two-factor authentication (2FA)
Google Authenticator, Microsoft Authenticator ou autre application.|Google Authenticator, Microsoft Authenticator or another app.
Configurer|Set up
Choisis ton application|Choose your app
Un code temporaire sera demandé après ton mot de passe.|You will be asked for a temporary code after your password.
Autre application TOTP|Other TOTP app
Essayer sans téléphone|Try without a phone
Démo locale. Ce test n’active aucune protection réelle.|Local demo. This test does not provide any real protection.
Associer une application|Pair an app
Saisir la clé manuellement|Enter the key manually
Changer d’application|Change app
Vérifie ton code|Verify your code
Activer l’A2F|Enable 2FA
Désactiver l’A2F|Disable 2FA
Désactiver l’A2F ?|Disable 2FA?
Gérer l’A2F|Manage 2FA
Code de secours|Recovery code
Codes de secours|Recovery codes
A2F activée|2FA enabled
A2F désactivée|2FA disabled
Renouveler|Regenerate
Utiliser un code de secours|Use a recovery code
Utiliser mon application|Use my app
Remplir le code de test|Fill in test code
Démo locale · Utilise uniquement les codes du test.|Local demo · Only use test codes.
Code de secours incorrect ou déjà utilisé.|Invalid or already used recovery code.
Code incorrect ou expiré. Vérifie le code KING DUCK DEMO.|Incorrect or expired code. Check your KING DUCK DEMO code.
Modifier le pseudo|Change display name
Nouveau pseudo|New display name
Modifier le mot de passe|Change password
Mot de passe actuel|Current password
Nouveau mot de passe|New password
Confirme le mot de passe|Confirm password
Modifier|Edit
Enregistrer|Save
Sécurité|Security
Mot de passe|Password
Réservé à ton compte KING DUCK.|Only for your KING DUCK account.
Mot de passe modifié dans la démo.|Password updated in demo.
Double authentification|Two-factor authentication
Un code en plus du mot de passe.|Use a code in addition to your password.
Activer|Enable
Désactiver|Disable
Activée|Enabled
Activer la double authentification|Enable two-factor authentication
Désactiver la double authentification|Disable two-factor authentication
Code de l’application|Authenticator code
Simulation locale. Utilise uniquement des données fictives.|Local simulation. Only use test data.
Code incorrect. Utilise le code d’exemple.|Incorrect code. Use the sample code.
Appareils connectés|Connected devices
Sessions d’exemple|Demo sessions
PC de jeu|Gaming PC
Cet appareil|This device
Ordinateur portable|Laptop
Téléphone|Phone
Déconnecter|Sign out
Gérer|Manage
Se déconnecter partout|Sign out everywhere
Se déconnecter partout ?|Sign out everywhere?
Fermer toutes les sessions, y compris celle-ci.|Sign out of all sessions, including this one.
La session de cet onglet sera fermée. Les autres appareils sont fictifs.|You will be signed out of this tab. The other devices are simulated.
Se déconnecter|Sign out
Visibilité|Visibility
Visibilité du profil|Profile visibility
Ton pseudo et ton avatar restent visibles.|Your display name and avatar remain visible.
Privé|Private
Public|Public
Amis uniquement|Friends only
Profil privé|Private profile
Profil public|Public profile
Profil réservé aux amis|Friends only
Temps de jeu|Play time
Ton profil privé masque aussi ton temps de jeu.|Your private profile also hides your play time.
Seules les personnes qui voient ton profil y ont accès.|Only people who can see your profile have access.
Aperçu de mon profil|Profile preview
Vérifie ce que les autres peuvent voir.|See what others can view.
Aperçu|Overview
Visiteur|Visitor
Ami|Friend
Profil visible|Visible profile
Durée masquée|Play time hidden
Aucune partie|No sessions
Mes données|My data
Télécharger mes données|Download my data
Enregistrer une copie locale de tes données d’exemple.|Save a local copy of your demo data.
Télécharger|Download
Le fichier JSON contient le profil de démonstration, les amis, les jeux et les réglages. Il ne contient aucun e-mail ou mot de passe.|The JSON file includes your demo profile, friends, games and settings. It excludes emails and passwords.
Supprimer mon compte|Delete my account
Effacer le profil de démonstration de cet onglet.|Delete the demo profile in this tab.
Supprimer|Delete
Cette action ferme la session et efface le profil, les amis et la progression de cet onglet. Aucun compte réel ne sera touché.|Sign out and delete this tab’s demo profile, friends and progress. No real account will be affected.
Stockage|Storage
Dossier d’installation par défaut|Default install folder
Pour les prochaines installations.|For future installs.
Disque par défaut|Default drive
Créer un raccourci sur le bureau|Create desktop shortcut
Après chaque nouvelle installation.|After each new install.
Vérifier les mises à jour des jeux|Check for game updates
À l’ouverture du launcher.|Whenever the launcher opens.
Gérer les mises à jour|Manage updates
Les installations passent par le Microsoft Store.|Games install through the Microsoft Store.
Disques et actions Windows simulés. Aucun fichier ne sera déplacé.|Drives and Windows actions are simulated. No files will be moved.
Mises à jour des jeux|Game updates
Aucune mise à jour en attente.|No pending updates.
En version Windows, tu pourras ouvrir le Microsoft Store depuis ici.|The Windows version will open the Microsoft Store from here.
Espace insuffisant pour Hôtel Minuit. Choisis un autre disque.|Insufficient space for Hôtel Minuit. Choose another drive.
Recevoir une notification|Notify me about
Demandes d’amis|Friend requests
Quand un membre t’ajoute.|When someone adds you.
Actualités des jeux|Game news
Annonces et notes de mise à jour.|Announcements and patch notes.
Badges gagnés|Badges earned
Afficher le badge à la fin de la partie.|Show the badge at the end of the session.
Installations terminées|Completed installs
Quand un jeu est prêt à être lancé.|When a game is ready to play.
Pendant une partie|While playing
Ne pas déranger en jeu|Do not disturb while playing
Mettre en pause les alertes et les sons de l’interface.|Pause alerts and interface sounds.
Tester une notification|Send test notification
Gérer les notifications|Manage notifications
Aucune notification.|No notifications.
Affichage|Display
Contraste renforcé|High contrast
Accentuer les textes et les contours des commandes.|Increase contrast for text and control outlines.
Réduire les mouvements|Reduce motion
Couper les transitions, la profondeur et les animations.|Turn off transitions, depth effects and animations.
Ce réglage est partagé avec Apparence.|Shared with Appearance.
Focus clavier renforcé|Enhanced keyboard focus
Entourer plus nettement la commande sélectionnée.|Show a stronger outline around focused controls.
Annonces pour lecteur d’écran|Screen reader announcements
Annoncer les changements de rubrique et de réglage.|Announce changes to sections and settings.
Raccourcis clavier|Keyboard shortcuts
Retrouve les commandes principales.|See the main keyboard commands.
Voir la liste|View list
Recherche globale|Global search
Commande suivante|Next control
Options de jeu ou d’ami|Game or friend options
Fermer ou revenir|Close or go back
Volume de l’interface|Interface volume
Le volume des jeux reste indépendant.|Game volume is separate.
Couper le son|Mute
Désactiver tous les sons du launcher.|Mute all launcher sounds.
Sons de navigation|Navigation sounds
Jouer un clic discret lors de tes actions.|Play a soft click when you interact.
Ce réglage est partagé avec Notifications.|Shared with Notifications.
Tester|Test
Son testé|Sound tested
Vérifier les mises à jour|Check for updates
Vérification…|Checking…
KING DUCK est à jour|KING DUCK is up to date
Licences|Licenses
Polices et crédits du launcher.|Launcher fonts and credits.
Consulter|View
Charte KING DUCK|KING DUCK community guidelines
Les règles de la communauté.|Community guidelines.
Lire la charte|Read guidelines
Utilisation et visibilité des données.|Data use and visibility.
Crédits et licences|Credits and licenses
Polices sous licence SIL Open Font License.|Fonts licensed under the SIL Open Font License.
Accueil|Home
Bibliothèque|Library
Boutique|Store
Actualités|News
Amis|Friends
Rechercher|Search
Téléchargements|Downloads
Exemple|Demo
Reprendre ma partie|Resume playing
À découvrir|Discover
Jouer|Play
Fiche du jeu|Game details
Installé|Installed
Installer|Install
Non installé|Not installed
Horreur|Horror
Tout voir|View all
Voir tout|View all
Mon activité|My activity
Dernier badge|Latest badge
Badge à découvrir|Next badge
Aucun ami en ligne|No friends online
Retour|Back
Précédent|Previous
Suivant|Next
Fermer|Close
Annuler|Cancel
Continuer|Continue
Filtres|Filters
Mode immersif|Focus mode
Tous les jeux|All games
Favoris|Favorites
Masqués|Hidden
Organiser|Organize
Récents|Recent
Mon ordre|My order
Nom A–Z|Name A–Z
Nom Z–A|Name Z–A
Captures du jeu|Screenshots
Agrandir|Expand
Bande-annonce|Trailer
Badges du jeu|Game badges
Détails|Details
Assistance|Support
Obtenu|Earned
Dernière partie|Last played
À l’affiche|Featured
Découvrir|Discover
Gratuit|Free
Prochainement|Coming soon
Aperçu du jeu|Game overview
Catalogue|Catalog
Me prévenir de la sortie|Notify me at launch
Annuler le rappel|Cancel reminder
Prochain jeu ITOW|Next ITOW game
Mise à jour|Update
Lancement|Launching
En cours|Running
Erreur|Error
Indisponible|Unavailable
Installation en cours|Installing
Ouvrir dans le Microsoft Store|Open in Microsoft Store
Tous les amis|All friends
Ajouter un ami|Add a friend
En ligne|Online
En jeu|Playing
Hors ligne|Offline
Demandes|Requests
Bloqués|Blocked
Demandes reçues|Incoming requests
Reçues|Incoming
Envoyées|Sent
Occupé|Busy
Accepter|Accept
Refuser|Decline
Annuler la demande|Cancel request
En attente|Pending
Demande reçue|Incoming request
Rechercher dans cette liste|Search this list
Recherche son pseudo KING DUCK.|Search by KING DUCK display name.
Pseudo du joueur|Display name
Pseudos d’exemple|Demo players
Ajouter|Add
Ton pseudo|Your display name
Mon compte|My account
Changer d’avatar|Change avatar
Ma présence|My status
En mode invisible, tes amis te voient hors ligne.|In invisible mode, you appear offline to your friends.
Se connecter|Sign in
Connexion|Sign in
Pas encore de compte ?|New to KING DUCK?
Créer un compte|Create account
Déjà membre ?|Already a member?
Mot de passe oublié ?|Forgot password?
Ton mot de passe KING DUCK|Your KING DUCK password
ou continuer avec|or continue with
Démo locale · Données fictives uniquement|Local demo · Test data only
Essayer|Try demo
Charte|Guidelines
Pseudo|Display name
Nouveau mot de passe KING DUCK|New KING DUCK password
10 caractères minimum|At least 10 characters
Ton nom dans KING DUCK|Your KING DUCK name
J’ai au moins 15 ans.|I am at least 15 years old.
J’accepte la|I agree to the
charte|community rules
Créer mon compte|Create my account
Démo · Utilise une adresse et un mot de passe fictifs.|Demo · Only use a test email and password.
Essayer la connexion|Try signing in
Remplir un exemple|Fill in sample details
Avec double authentification|With two-factor authentication
Utilise un compte fictif déjà créé. Aucune adresse réelle ni aucun mot de passe personnel ne sont nécessaires.|Use an existing sample account. You do not need a real email or password.
Choisis ton avatar|Choose your avatar
Entrer dans KING DUCK|Enter KING DUCK
Recevoir un code|Get a code
Vérifie ton e-mail|Verify your email
Code de vérification|Verification code
Vérifier le code|Verify code
Renvoyer le code|Resend code
Remplir|Fill in
Code d’exemple|Demo code
En ligne|Online
Aucun téléchargement en cours.|No downloads in progress.
Réessayer|Try again
Appliquer|Apply
Situation|Scenario
Mode exemple|Demo mode
Réduire les animations|Reduce animations
Joueur de retour|Returning player
Nouveau joueur|New player
Jeu, ami, réglage ou page…|Game, friend, setting or page…
Rechercher un jeu|Search games
Tout afficher|Show all
Tous les genres|All genres
Jeux installés uniquement|Installed games only
`
    .trim()
    .split('\n')
    .map((line) => line.split('|'))
);
function kdTranslate(value) {
  const t = value.trim();
  if (Object.hasOwn(englishUI, t)) return value.replace(t, englishUI[t]);
  return value
    .replace(/^(\d+) amis? en ligne$/, '$1 online')
    .replace(/(\d+) sessions? actives?/, 'Active sessions ($1)')
    .replace(/(\d+) Go libres sur (\d+) Go/, '$1 GB free of $2 GB')
    .replace(/^Pour confirmer, recopie ton pseudo/, 'To confirm, type your display name')
    .replace(/^Code d’exemple ·/, 'Demo code ·')
    .replace(
      /^(Jouer|Fiche du jeu|Mon compte|Installer|Déjà ami|Mise à jour) · /,
      (v, k) => (englishUI[k] || k) + ' · '
    );
}
if (prefs.langue === 'en') {
  const translateNode = (n) => {
    if (n.nodeType === 3) {
      if (
        n.parentElement?.closest(
          'style,script,input,textarea,.person-name,.profile-name,.member-title,.account-strip strong,.pf-alias h2,.collection-name'
        )
      )
        return;
      const val = kdTranslate(n.nodeValue);
      if (val !== n.nodeValue) n.nodeValue = val;
      return;
    }
    if (n.nodeType !== 1 || n.matches('style,script,textarea,svg')) return;
    for (const key of ['aria-label', 'placeholder', 'title']) {
      if (n.hasAttribute(key)) {
        const old = n.getAttribute(key),
          updated = kdTranslate(old);
        if (old !== updated) n.setAttribute(key, updated);
      }
    }
    for (const child of n.childNodes) translateNode(child);
  };
  const translateTitle = () => {
    const t = document.title.split(' · ').map(kdTranslate).join(' · ');
    if (document.title !== t) document.title = t;
  };
  const observer = new MutationObserver((changes) => {
    for (const change of changes) {
      if (change.type === 'childList') change.addedNodes.forEach(translateNode);
      else translateNode(change.target);
    }
    translateTitle();
  });
  translateNode(document.body);
  translateTitle();
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
}

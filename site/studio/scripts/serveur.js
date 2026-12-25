'use strict';
/* Lien entre la console et le serveur. Le navigateur demande, le serveur vérifie les droits et décide. */
const lireLocal = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const garder = (k, v) => { try { localStorage.setItem(k, v); } catch { /* navigation privée */ } };
const compact = () => lireLocal('kd-compact') === '1', vuLe = () => Number(lireLocal('kd-vu')) || 0;
const Serveur = (() => {
  const sb = supabase.createClient('https://ftbuxbcqbagizukgcqvl.supabase.co', 'sb_publishable_BZQ9SCtd6SwRFsbUNZWS-Q_RHTGGpxd', { auth: { detectSessionInUrl: false, storageKey: 'king-duck' } });
  const ecran = (titre, texte, lien = '/compte?suite=studio', action = 'Aller à mon compte') => { document.body.classList.add('porte'); document.querySelector('#centre').innerHTML = `<div class="empty"><strong>${titre}</strong><span>${texte}</span><a class="primary" href="${lien}">${action}</a></div>`; };
  const PORTES = {
    non_connecte: () => ecran('Connecte-toi', 'L’espace staff est réservé à l’équipe de King Duck Studios.', undefined, 'Me connecter'),
    a2f_requise: () => ecran('Double authentification', 'Entre ton code pour ouvrir l’espace staff.', undefined, 'Continuer'),
    a2f_obligatoire: () => ecran('Active la double authentification', 'Elle est obligatoire pour le staff. Dans le launcher KING DUCK, ouvre Paramètres, puis Compte, et configure l’authentification à deux facteurs. Reconnecte-toi ensuite ici.', undefined, 'Me reconnecter'),
    pas_staff: () => ecran('Accès réservé', 'Ce compte ne fait pas partie du staff.'),
    compte_suspendu: () => ecran('Compte suspendu', 'Ce compte ne peut pas ouvrir l’espace staff.'),
  };
  async function appel(nom, args) {
    const { data, error } = await sb.rpc(nom, args); if (!error) return data;
    const m = String(error.message || ''), e = new Error(m.startsWith('studio:') ? m.slice(7) : /fetch/i.test(m) ? 'Pas de connexion. Vérifie ton réseau et réessaie.' : 'Quelque chose a coincé. Réessaie dans un instant.');
    const porte = PORTES[m] ? m : ['PGRST301', 'PGRST303', '42501'].includes(error.code) ? 'non_connecte' : ''; if (porte) { e.sortie = porte; e.message = 'Ta session est terminée. Recharge la page.'; } throw e;
  }
  return {
    lire: () => appel('studio_lire'),
    agir: (op, id, d) => appel('studio_agir', { p_op: op, p_id: id || '', d }),
    async demarrer() {
      const { data } = await sb.auth.getSession(); if (!data.session) { PORTES.non_connecte(); return null; }
      try { return await appel('studio_lire'); } catch (e) { if (e.sortie === 'a2f_obligatoire') await sb.auth.signOut({ scope: 'local' }).catch(() => {}); if (e.sortie) PORTES[e.sortie](); else ecran('Espace staff indisponible', e.message, '/studio', 'Réessayer'); return null; }
    },
  };
})();

// =========================================================
// Comptes utilisateurs + synchronisation avec Supabase
// - Écran de connexion / création de compte
// - Au login : charge les données du compte, puis lance l'appli (demarrerApp, dans app.js)
// - À chaque sauvegarde : envoie les données en ligne (window.cloud.save, appelée par saveData)
// =========================================================
(function () {
  const LOCAL_KEY = 'muscu-data';   // copie locale (même clé que STORAGE_KEY dans donnees.js)
  const USER_KEY = 'muscu-user';    // à quel compte appartient la copie locale
  const DIRTY_KEY = 'muscu-dirty';  // modifs locales pas encore envoyées
  const EMAIL_KEY = 'muscu-email';  // email du compte (pour l'afficher hors ligne)

  const authEl = document.getElementById('auth');
  const form = document.getElementById('auth-form');
  const errorEl = document.getElementById('auth-error');
  const submitBtn = document.getElementById('auth-submit');
  const subEl = document.getElementById('auth-sub');
  let mode = 'login';

  function showAuth() { authEl.hidden = false; document.body.style.overflow = 'hidden'; }
  function hideAuth() { authEl.hidden = true; document.body.style.overflow = ''; }
  function setError(msg, info = false) { errorEl.textContent = msg; errorEl.classList.toggle('info', info); }

  // Vérifie que config.js a été rempli
  const url = window.SUPABASE_URL || '', key = window.SUPABASE_ANON_KEY || '';
  if (!window.supabase || !url.startsWith('https://') || url.includes('TON-PROJET') || !key || key.includes('TA-CLE')) {
    showAuth();
    setError('Base de données non configurée : remplis js/config.js avec l’URL et la clé de ton projet Supabase.');
    submitBtn.disabled = true;
    return;
  }

  // La session est gardée dans le navigateur et renouvelée toute seule : on reste connecté
  // tant qu'on n'appuie pas sur « Se déconnecter ».
  const sb = window.supabase.createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
  let user = null;
  let timer = null;

  // ---------- Indicateur de synchro (dans Profil) ----------
  function setSync(etat) {
    const el = document.getElementById('sync-status');
    if (!el) return;
    const textes = { ok: 'Synchronisé ✓', pending: 'Synchronisation…', error: 'Hors ligne : sera synchronisé plus tard' };
    el.textContent = textes[etat] || '';
    el.dataset.etat = etat;
  }

  // ---------- Envoi des données en ligne ----------
  async function push() {
    clearTimeout(timer);
    timer = null;
    if (!user) { setSync('error'); return false; } // hors ligne : envoyé au retour du réseau
    const raw = localStorage.getItem(LOCAL_KEY) || '{}';
    let data;
    try { data = JSON.parse(raw); } catch { data = {}; }
    const { error } = await sb.from('user_data').upsert({ user_id: user.id, data, updated_at: new Date().toISOString() });
    if (error) { console.warn('Synchro échouée :', error.message); setSync('error'); return false; }
    // Ne marque « à jour » que si rien n'a changé pendant l'envoi
    if (localStorage.getItem(LOCAL_KEY) === raw) localStorage.removeItem(DIRTY_KEY);
    setSync('ok');
    return true;
  }

  // Appelé par saveData (donnees.js) à chaque sauvegarde
  window.cloud = {
    save() {
      localStorage.setItem(DIRTY_KEY, '1');
      setSync('pending');
      clearTimeout(timer);
      timer = setTimeout(push, 800); // regroupe les saisies rapides
    },
  };

  // Rattrape les envois en attente
  window.addEventListener('online', () => { if (localStorage.getItem(DIRTY_KEY)) push(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && timer) push(); });

  // ---------- Démarrage après connexion ----------
  async function start(u) {
    user = u;
    const memeCompte = localStorage.getItem(USER_KEY) === u.id;
    const { data: row, error } = await sb.from('user_data').select('data').eq('user_id', u.id).maybeSingle();

    if (error) {
      // Pas de réseau : on peut continuer avec la copie locale si c'est le même compte
      if (!memeCompte) { showAuth(); setError('Impossible de charger tes données. Vérifie ta connexion.'); return; }
      setSync('error');
    } else if (memeCompte && localStorage.getItem(DIRTY_KEY)) {
      await push(); // la copie locale est plus récente
    } else if (row) {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(row.data || {}));
      localStorage.removeItem(DIRTY_KEY);
      setSync('ok');
    } else {
      // Nouveau compte : reprend les données d'avant les comptes (une seule fois sur cet appareil), sinon vide
      const anciennes = !localStorage.getItem(USER_KEY) && localStorage.getItem(LOCAL_KEY);
      if (!anciennes) localStorage.setItem(LOCAL_KEY, '{}');
      await push();
    }

    localStorage.setItem(USER_KEY, u.id);
    if (u.email) localStorage.setItem(EMAIL_KEY, u.email);
    document.getElementById('account-email').textContent = u.email || '';
    hideAuth();

    // Lance l'appli
    demarrerApp();
  }

  // ---------- Déconnexion ----------
  document.getElementById('btn-logout').addEventListener('click', async () => {
    if (!(await demander('Se déconnecter ?', { ok: 'Se déconnecter' }))) return;
    if (localStorage.getItem(DIRTY_KEY) && !(await push())) {
      if (!(await demander('Certaines modifications ne sont pas encore en ligne (pas de connexion). Elles seront perdues. Se déconnecter quand même ?', { ok: 'Se déconnecter', danger: true }))) return;
    }
    await sb.auth.signOut();
    [LOCAL_KEY, USER_KEY, DIRTY_KEY, EMAIL_KEY].forEach(k => localStorage.removeItem(k));
    location.reload();
  });

  // ---------- Formulaire connexion / création ----------
  function setMode(m) {
    mode = m;
    document.querySelectorAll('.auth-tabs button').forEach(b => b.classList.toggle('active', b.dataset.mode === m));
    submitBtn.textContent = m === 'login' ? 'Se connecter' : 'Créer mon compte';
    subEl.textContent = m === 'login' ? 'Connecte-toi !' : 'Crée ton compte !';
    form.elements.password.autocomplete = m === 'login' ? 'current-password' : 'new-password';
    setError('');
  }
  document.querySelectorAll('.auth-tabs button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));

  const traduire = msg => ({
    'Invalid login credentials': 'Email ou mot de passe faux (t con ou quoi)',
    'User already registered': 'Un compte existe déjà avec cet email tdc',
    'Email not confirmed': 'Confirme d’abord ton adresse via l’email reçu ',
    'Signups not allowed for this instance': 'La création de comptes est fermée',
  }[msg] || (/at least 6/i.test(msg) ? 'Le mot de passe doit faire au moins 6 caractères' : msg));

  form.addEventListener('submit', async e => {
    e.preventDefault();
    setError('');
    submitBtn.disabled = true;
    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;
    try {
      if (mode === 'login') {
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await start(data.user);
      } else {
        const { data, error } = await sb.auth.signUp({ email, password });
        if (error) throw error;
        if (data.session) await start(data.user);
        else { setMode('login'); setError('Compte créé ! Confirme ton adresse via l’email reçu, puis connecte-toi', true); }
      }
    } catch (err) {
      setError(traduire(err.message || 'Erreur inconnue.'));
    } finally {
      submitBtn.disabled = false;
    }
  });

  // ---------- Hors ligne : on ouvre l'app avec la copie locale ----------
  // (pas de réseau = impossible de vérifier la session, mais ce n'est pas une déconnexion)
  function startHorsLigne() {
    user = null; // pas d'envoi tant que la session n'est pas revérifiée
    document.getElementById('account-email').textContent = localStorage.getItem(EMAIL_KEY) || '';
    setSync('error');
    hideAuth();
    demarrerApp();
    // Dès que le réseau revient : on revérifie la session et on envoie les modifs
    window.addEventListener('online', async function retour() {
      const { data } = await sb.auth.getSession();
      if (!data.session) return;
      window.removeEventListener('online', retour);
      user = data.session.user;
      if (localStorage.getItem(DIRTY_KEY)) push(); else setSync('ok');
    });
  }
  const dejaConnecte = () => !!localStorage.getItem(USER_KEY) && localStorage.getItem(LOCAL_KEY) !== null;

  // Déjà connecté ? (session gardée par le navigateur)
  sb.auth.getSession().then(({ data, error }) => {
    if (data.session) start(data.session.user);
    // Hors ligne seulement si c'est le réseau qui manque (pas si le compte a été supprimé)
    else if (dejaConnecte() && (!navigator.onLine || (error && error.name === 'AuthRetryableFetchError'))) startHorsLigne();
    else showAuth();
  }).catch(() => (dejaConnecte() ? startHorsLigne() : showAuth()));
})();

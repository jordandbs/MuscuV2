// =========================================================
// ONGLET PROFIL — nom / taille, poids, calendrier, import / export
// + fenêtre de première visite
// =========================================================

// ---------- Nom / taille ----------
const CHAMPS_PROFIL = ['nom', 'taille'];

// Remplit les cases avec les données enregistrées
function loadProfil() {
  const profil = getData().profil || {};
  CHAMPS_PROFIL.forEach(c => { $(c).value = profil[c] ?? ''; });
}

// Enregistre à chaque frappe
CHAMPS_PROFIL.forEach(c => {
  $(c).addEventListener('input', () => {
    const data = getData();
    data.profil = data.profil || {};
    const v = $(c).value;
    data.profil[c] = c === 'nom' ? v : (v === '' ? null : Number(v));
    saveData(data);
    renderRecap(); // nom dans le bandeau, IMC
  });
});

// ---------- Poids ----------
let poidsEdit = null; // id de la pesée en cours de modification

function renderPoids() {
  const h = poidsTries(getData());
  $('poids-actuel').textContent = h.length ? nombre(h[h.length - 1].kg) + ' kg' : '';
  $('poids-list').innerHTML = h.length
    ? h.slice(-1).map(w => w.id === poidsEdit // seulement la dernière pesée
      ? `<div class="poids-row edit" data-id="${esc(w.id)}">
          <input class="field" type="number" inputmode="decimal" step="0.1" value="${esc(w.kg)}" data-pe="kg" aria-label="Poids (kg)">
          <input class="field" type="date" value="${esc(w.date)}" max="${aujourdhui()}" data-pe="date" aria-label="Date">
          <button class="ib ok" data-pact="save" aria-label="Enregistrer">✓</button>
          <button class="ib" data-pact="cancel" aria-label="Annuler">×</button>
        </div>`
      : `<div class="poids-row" data-id="${esc(w.id)}">
          <div class="grow"><b>${nombre(w.kg)} kg</b><span class="sub">${fmtLong(w.date)}</span></div>
          <button class="ib" data-pact="edit" aria-label="Modifier">✎</button>
        </div>`).join('')
    : '<div class="empty">Pèse toi gros tas</div>';
}

// Bouton « Ajouter » : fenêtre pour saisir le poids du jour
$('btn-poids').addEventListener('click', () => {
  if (reprendreSeance()) return;
  const h = poidsTries(getData());
  ouvrirFenetre(`
    ${BOUTON_FERMER}
    <form id="poids-modal" class="form petite" novalidate>
      <span class="eyebrow-sm">Aujourd'hui</span>
      <h2>Ajouter mon poids</h2>
      <label>Poids (kg)
        <input class="field" name="kg" type="number" inputmode="decimal" step="0.1" min="${POIDS_MIN}" max="${POIDS_MAX}" placeholder="${h.length ? esc(h[h.length - 1].kg) : '70'}">
      </label>
      <p class="erreur" id="poids-modal-error"></p>
      <button class="btn big" type="submit">Enregistrer</button>
    </form>`);
  overlayCard.querySelector('[name="kg"]').focus();
});

// La pesée prend toujours la date d'aujourd'hui
FORMULAIRES['poids-modal'] = form => {
  const kg = arrondi1(form.elements.kg.value);
  if (!poidsValide(kg, aujourdhui(), 'poids-modal-error')) return;
  const data = getData();
  ajouterPoids(data, kg);
  saveData(data);
  fermerFenetre();
  rafraichir();
};

// Modifier une pesée (✎ → champs → ✓ ou ×)
$('poids-list').addEventListener('click', e => {
  const btn = e.target.closest('[data-pact]');
  if (!btn) return;
  const row = btn.closest('.poids-row');
  const data = getData();
  const w = tableau(data.poidsHist).find(x => x.id === row.dataset.id);
  if (!w) return;
  erreur('poids-error');
  switch (btn.dataset.pact) {
    case 'edit': poidsEdit = w.id; renderPoids(); break;
    case 'cancel': poidsEdit = null; renderPoids(); break;
    case 'save': {
      const kg = arrondi1(row.querySelector('[data-pe="kg"]').value);
      const date = row.querySelector('[data-pe="date"]').value;
      if (!poidsValide(kg, date, 'poids-error')) return;
      w.kg = kg; w.date = date; poidsEdit = null;
      majPoidsActuel(data);
      saveData(data);
      rafraichir();
      break;
    }
  }
});

// ---------- Calendrier mensuel (jours avec séance entourés) ----------
const calMois = new Date();
calMois.setDate(1);

function renderCalendar() {
  const y = calMois.getFullYear(), m = calMois.getMonth();
  const today = new Date().toDateString();
  $('cal-title').textContent = calMois.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

  // Jour → noms des séances faites ce jour-là
  const parJour = {};
  lesSeances().forEach(s => {
    const k = new Date(s.date).toDateString();
    (parJour[k] = parJour[k] || []).push(s.nom || 'Séance');
  });

  const decalage = (new Date(y, m, 1).getDay() + 6) % 7; // lundi = 0
  let html = '';
  for (let i = 0; i < 42; i++) {
    const d = new Date(y, m, 1 - decalage + i);
    const faites = parJour[d.toDateString()];
    const cls = ['cal-day'];
    if (d.getMonth() !== m) cls.push('other');
    if (d.toDateString() === today) cls.push('today');
    if (faites) cls.push('done');
    html += `<span class="${cls.join(' ')}"${faites ? ` title="${esc(faites.join(', '))}"` : ''}>${d.getDate()}</span>`;
  }
  $('cal-grid').innerHTML = html;
}

$('cal-prev').addEventListener('click', () => { calMois.setMonth(calMois.getMonth() - 1); renderCalendar(); });
$('cal-next').addEventListener('click', () => { calMois.setMonth(calMois.getMonth() + 1); renderCalendar(); });

// ---------- Import / Export ----------
function showStatus(msg, isError = false) {
  $('status').textContent = msg;
  $('status').classList.toggle('error', isError);
}

// Exporter : télécharge toutes les données dans un fichier .json
$('btn-export').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(getData(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `muscu-${aujourdhui()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  showStatus('Fichier exporté.');
});

// Importer : un fichier exporté par cette app (remplace tout) ou par l'ancienne app sploke (ajoute)
$('btn-import').addEventListener('click', () => $('file-import').click());

$('file-import').addEventListener('change', () => {
  const input = $('file-import');
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    input.value = '';
    let data;
    try { data = JSON.parse(reader.result); } catch { return showStatus('Ce fichier n’est pas un JSON valide.', true); }

    // Ancienne app : on ajoute (rien n'est effacé)
    if (estSploke(data)) {
      const r = depuisSploke(data, JSON.parse(JSON.stringify(getData()))); // copie : rien ne change si ça plante
      saveData(r.data);
      loadProfil();
      rafraichir();
      return showStatus(`Save de l'ancienne app : ${r.seances} séance(s) et ${r.poids} mesure(s) de poids ajoutées.`);
    }

    // Sauvegarde de cette app : on vérifie le format, puis on demande avant de tout remplacer
    if (!estSauvegarde(data)) return showStatus('Pas le bon fichier zincos', true);
    const nb = tableau(data.seances).length, nbP = tableau(data.poidsHist).length;
    const ok = await demander(`Remplacer toutes tes données par « ${file.name} » (${nb} séance(s), ${nbP} pesée(s)) ? Tout seras delete`, { ok: 'Remplacer', danger: true });
    if (!ok) return showStatus('Import annulé');
    saveData(data);
    loadProfil();
    rafraichir();
    showStatus(`« ${file.name} » importé`);
  };
  reader.readAsText(file);
});

// ---------- Import depuis l'ancienne app (sploke, clé « musculog.v1 ») ----------
// Format : { profile, weights: [{ kg, date }], exercises: [{ id, name }],
//            logs: [{ name, start, duration, ex: [{ exId, name, sets: [{ kg, reps }] }] }] }
const estSploke = d => d && typeof d === 'object' && Array.isArray(d.logs) && Array.isArray(d.weights);

// Sauvegarde exportée par cette app (format décrit en haut de donnees.js)
function estSauvegarde(d) {
  return !!d && typeof d === 'object' && !Array.isArray(d)
    && ['profil', 'seances', 'poidsHist', 'groupesPerso'].some(k => k in d)
    && (d.seances === undefined || Array.isArray(d.seances))
    && (d.poidsHist === undefined || Array.isArray(d.poidsHist))
    && (d.profil === undefined || (typeof d.profil === 'object' && !Array.isArray(d.profil)));
}

// Nom de l'ancienne app → nom de cette app (NOMS_IMPORT dans reglages.js)
function nomImporte(nom) {
  const cle = Object.keys(NOMS_IMPORT).find(k => memeExo(k, nom));
  return cle ? NOMS_IMPORT[cle] : nom;
}

// Ajoute l'historique et le poids de sploke aux données actuelles (sans doublons)
function depuisSploke(sp, data) {
  const noms = {};
  tableau(sp.exercises).forEach(x => { if (x && x.id) noms[x.id] = x.name; });

  // Séances faites
  data.seances = tableau(data.seances);
  const dejaS = new Set(data.seances.map(s => s.date + '|' + s.nom));
  let nbS = 0;
  sp.logs.forEach(l => {
    if (!l || !l.start) return;
    const s = {
      date: new Date(l.start).toISOString(),
      nom: l.name || 'Séance',
      duree: Math.round(Number(l.duration) || 0),
      exercices: tableau(l.ex)
        .map(e => ({ nom: nomImporte(noms[e.exId] || e.name || 'Exercice'), series: seriesPropres(e.sets) }))
        .filter(e => e.series.length),
    };
    const k = s.date + '|' + s.nom;
    if (!s.exercices.length || dejaS.has(k)) return;
    dejaS.add(k);
    data.seances.push(s);
    nbS++;
  });

  // Pesées
  data.poidsHist = tableau(data.poidsHist);
  const dejaP = new Set(data.poidsHist.map(w => w.date + '|' + w.kg));
  let nbP = 0;
  sp.weights.forEach(w => {
    const kg = Number(w && w.kg);
    const date = w && (w.date || (w.ts && isoDay(w.ts)));
    if (!(kg > 0) || !date || dejaP.has(date + '|' + kg)) return;
    dejaP.add(date + '|' + kg);
    data.poidsHist.push({ id: uid(), date, kg });
    nbP++;
  });

  // Profil : complète seulement ce qui est vide
  const p = sp.profile || {};
  data.profil = data.profil || {};
  if (!data.profil.nom && p.name) data.profil.nom = p.name;
  if (!data.profil.taille && p.height) data.profil.taille = Number(p.height);
  majPoidsActuel(data);

  return { data, seances: nbS, poids: nbP };
}

// ---------- Première visite : nom / taille / poids ----------
const onboardingForm = $('onboarding-form');

function checkOnboarding() {
  const p = getData().profil || {};
  if (p.nom && p.taille && p.poids) return;
  onboardingForm.elements.nom.value = p.nom || '';
  onboardingForm.elements.taille.value = p.taille ?? '';
  onboardingForm.elements.poids.value = p.poids ?? '';
  $('onboarding').hidden = false;
  document.body.style.overflow = 'hidden';
  onboardingForm.elements.nom.focus();
}

onboardingForm.addEventListener('submit', e => {
  e.preventDefault();
  const data = getData();
  const kg = Number(onboardingForm.elements.poids.value);
  data.profil = { ...(data.profil || {}), nom: onboardingForm.elements.nom.value.trim(), taille: Number(onboardingForm.elements.taille.value) };
  // Première pesée (sauf si déjà la même aujourd'hui)
  if (!tableau(data.poidsHist).some(w => w.date === aujourdhui() && Number(w.kg) === kg)) ajouterPoids(data, kg);
  data.profil.poids = kg;
  saveData(data);
  loadProfil();
  rafraichir();
  $('onboarding').hidden = true;
  document.body.style.overflow = '';
});

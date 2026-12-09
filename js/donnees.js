// =========================================================
// DONNÉES — lecture / sauvegarde et calculs
//
// Tout est rangé dans un seul objet (copie locale dans localStorage, envoyée en ligne par auth.js) :
// {
//   profil:       { nom, taille, poids },               poids = dernière pesée
//   poidsHist:    [{ id, date: 'AAAA-MM-JJ', kg }],
//   seances:      [{ date, nom, duree (s), exercices: [{ nom, series: [{ kg, reps }] }] }],
//   groupesPerso: { 'Nom de case': [{ nom, series, reps }] },   cases créées ou modifiées
//   enCours:      { groupe, debut, exercices: [...] }          séance en cours
// }
// =========================================================

const STORAGE_KEY = 'muscu-data';

// Les données sont gardées en mémoire : on ne relit le JSON que s'il a changé
// (ex. auth.js qui écrit les données du compte au démarrage).
// ⚠ Ce que renvoie getData() est l'objet en mémoire : après l'avoir modifié, appelle toujours saveData().
let memoire = { raw: undefined, data: {} };

function getData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw !== memoire.raw) {
    let data;
    try { data = JSON.parse(raw) || {}; } catch { data = {}; }
    memoire = { raw, data };
  }
  return memoire.data;
}

// Sauvegarde locale + envoi en ligne
function saveData(data) {
  const raw = JSON.stringify(data);
  localStorage.setItem(STORAGE_KEY, raw);
  memoire = { raw, data };
  if (window.cloud) window.cloud.save();
}

const tableau = v => (Array.isArray(v) ? v : []);

// ---------- Noms d'exercices ----------
// Deux noms désignent le même exercice sans tenir compte des majuscules ni des accents (« squat » = « Squat »)
const sansAccent = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
function memeExo(a, b) { return sansAccent(a) === sansAccent(b); }

// « 32,5 kg × 10 · 30 kg × 8 »
function fmtSeries(series) { return tableau(series).map(x => `${nombre(x.kg, 2)} kg × ${esc(x.reps)}`).join(' · '); }

// ---------- Séances ----------
// Séances faites, de la plus ancienne à la plus récente
function lesSeances(data = getData()) {
  return tableau(data.seances)
    .filter(s => s && s.date)
    .sort((a, b) => new Date(a.date) - new Date(b.date));
}

// Séries de la dernière fois qu'on a fait cet exercice (avant une date si précisée)
function lastSeries(nom, avant = Infinity) {
  const triees = lesSeances().reverse();
  for (const s of triees) {
    if (new Date(s.date).getTime() >= avant) continue;
    const e = tableau(s.exercices).find(x => memeExo(x.nom, nom));
    if (e && tableau(e.series).length) return e.series;
  }
  return null;
}

// Séries propres : nombres, sans série vide
const seriesPropres = series => tableau(series)
  .map(x => ({ kg: Number(x.kg) || 0, reps: Number(x.reps) || 0 }))
  .filter(x => x.reps > 0);

// Meilleure série : la plus lourde, puis le plus de reps
const meilleure = series => series.reduce((a, b) => (b.kg > a.kg || (b.kg === a.kg && b.reps > a.reps) ? b : a));

// Volume d'une séance = somme de kg × reps
const volume = s => tableau(s.exercices).reduce((t, e) => t + seriesPropres(e.series).reduce((u, x) => u + x.kg * x.reps, 0), 0);

// ---------- Cases de l'onglet Séance ----------
// Un exercice de case : { nom, series, reps } (les anciennes cases ne contiennent que le nom)
function exo(e) {
  if (typeof e === 'string') return { nom: e, series: NB_SERIES, reps: REPS_DEFAUT };
  return {
    nom: String((e && e.nom) || ''),
    series: Math.min(12, Math.max(1, Math.round(Number(e && e.series)) || NB_SERIES)),
    reps: Math.min(100, Math.max(1, Math.round(Number(e && e.reps)) || REPS_DEFAUT)),
  };
}

// Cases de base (reglages.js) + cases créées ou modifiées dans l'app
function groupes() {
  const tout = { ...GROUPES, ...(getData().groupesPerso || {}) };
  const res = {};
  Object.entries(tout).forEach(([g, l]) => { res[g] = tableau(l).map(exo).filter(e => e.nom); });
  return res;
}
const estPerso = g => !(g in GROUPES);

// Photo de l'exercice (PHOTOS_EXOS, sans tenir compte des majuscules ni des accents),
// sinon son numéro (i = 0, 1…) ou un texte (i = 'A')
function vignette(nom, i) {
  const cle = Object.keys(PHOTOS_EXOS).find(k => memeExo(k, nom));
  return cle
    ? `<img class="exo-photo" src="${esc(PHOTOS_EXOS[cle])}" alt="" loading="lazy">`
    : `<span class="idx">${typeof i === 'number' ? i + 1 : esc(i)}</span>`;
}

// Meilleure série jamais faite sur cet exercice (séances terminées), ou null
function recordDe(nom) {
  const series = lesSeances().flatMap(s => tableau(s.exercices)
    .filter(e => memeExo(e.nom, nom))
    .flatMap(e => seriesPropres(e.series)));
  return series.length ? meilleure(series) : null;
}
// Une série bat le record : plus lourd, ou même poids avec plus de reps
const batRecord = (x, rec) => !!rec && (x.kg > rec.kg || (x.kg === rec.kg && x.reps > rec.reps));

// Tous les exercices connus (cases, photos, historique), sans doublon
function exercicesConnus() {
  const vus = new Set(), noms = [];
  const ajoute = n => { const c = sansAccent(n); if (n && !vus.has(c)) { vus.add(c); noms.push(n); } };
  Object.values(groupes()).forEach(l => l.forEach(e => ajoute(e.nom)));
  lesSeances().reverse().forEach(s => tableau(s.exercices).forEach(e => ajoute(e.nom)));
  return noms;
}

// ---------- Poids ----------
function poidsTries(data) {
  return tableau(data.poidsHist)
    .filter(w => w && w.date && Number(w.kg) > 0)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

// Le poids du profil (Récap, IMC) = dernière pesée
function majPoidsActuel(data) {
  const h = poidsTries(data);
  data.profil = data.profil || {};
  if (h.length) data.profil.poids = Number(h[h.length - 1].kg);
}

function ajouterPoids(data, kg, date = aujourdhui()) {
  data.poidsHist = tableau(data.poidsHist);
  data.poidsHist.push({ id: uid(), date, kg });
  majPoidsActuel(data);
}

// Vérifie un poids saisi ; affiche l'erreur dans #errId
function poidsValide(kg, date, errId) {
  if (!(kg >= POIDS_MIN && kg <= POIDS_MAX)) { erreur(errId, `Entre un poids entre ${POIDS_MIN} et ${POIDS_MAX} kg.`); return false; }
  if (!date || date > aujourdhui()) { erreur(errId, 'Choisis une date valide.'); return false; }
  erreur(errId);
  return true;
}
const arrondi1 = v => Math.round(Number(v) * 10) / 10;

// Ancien format : un seul poids → devient la première pesée de l'historique
function migrerPoids() {
  const data = getData();
  if (!Array.isArray(data.poidsHist) && data.profil && Number(data.profil.poids) > 0) {
    data.poidsHist = [{ id: uid(), date: aujourdhui(), kg: Number(data.profil.poids) }];
    saveData(data);
  }
}

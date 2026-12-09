// =========================================================
// OUTILS — petites fonctions utilisées partout
// (raccourcis, formats de date/nombre, fenêtre en grand, graphique)
// =========================================================

const $ = id => document.getElementById(id);

// Échappe le texte avant de l'insérer dans la page (évite de casser le HTML)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Affiche un message d'erreur dans l'élément #id (vide = efface)
function erreur(id, msg = '') { const el = $(id); if (el) el.textContent = msg; }

// ---------- Nombres ----------
const nombre = (n, dec = 1) => (Number(n) || 0).toLocaleString('fr-FR', { maximumFractionDigits: dec });

// ---------- Dates ----------
// Jour au format 'AAAA-MM-JJ' (heure locale)
const isoDay = d => { d = new Date(d); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const aujourdhui = () => isoDay(Date.now());
const dateDe = d => new Date(/^\d{4}-\d{2}-\d{2}$/.test(d) ? d + 'T12:00' : d); // un jour seul = midi (pas de décalage)
const fmtCourt = d => dateDe(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }).replace('.', '');
const fmtLong = d => dateDe(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtJour = d => dateDe(d).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const fmtComplet = d => dateDe(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

// 3725 s → « 1 h 02 » ; 600 s → « 10 min »
function fmtDuree(sec) {
  const m = Math.max(1, Math.round((Number(sec) || 0) / 60));
  return m >= 60 ? Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') : m + ' min';
}
// Chrono : « 05:09 » ou « 1:05:09 »
function fmtChrono(sec) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const p = n => String(n).padStart(2, '0');
  return (h ? h + ':' + p(m) : p(m)) + ':' + p(s);
}

// =========================================================
// Fenêtre en grand (aperçu d'une case, séance en cours, détail, ajout de poids…)
// Chaque fichier ajoute ses boutons dans ACTIONS et ses formulaires dans FORMULAIRES :
//   <button data-act="nom">  → ACTIONS.nom(bouton)
//   <form id="mon-form">     → FORMULAIRES['mon-form'](formulaire)
// =========================================================
const overlay = $('overlay');
const overlayCard = $('overlay-card');
const ACTIONS = {};
const FORMULAIRES = {};

function ouvrirFenetre(html) {
  overlayCard.innerHTML = html;
  overlay.hidden = false;
  document.body.style.overflow = 'hidden';
}
function fermerFenetre() {
  overlay.hidden = true;
  document.body.style.overflow = '';
}
const BOUTON_FERMER = '<button class="close" type="button" data-act="close" aria-label="Fermer">×</button>';
ACTIONS.close = fermerFenetre;

overlay.addEventListener('click', e => {
  // Clic à côté de la fenêtre = fermer (sauf pendant une séance)
  if (e.target === overlay && !getData().enCours) return fermerFenetre();
  const btn = e.target.closest('[data-act]');
  if (btn && ACTIONS[btn.dataset.act]) ACTIONS[btn.dataset.act](btn);
});

overlay.addEventListener('submit', e => {
  const f = FORMULAIRES[e.target.id];
  if (!f) return;
  e.preventDefault();
  f(e.target);
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('dialogue').hidden && !overlay.hidden && !getData().enCours) fermerFenetre();
});

// =========================================================
// Petite question à la place de confirm() / prompt() du navigateur
//   if (!(await demander('Supprimer ?', { ok: 'Supprimer', danger: true }))) return;
//   const nom = await demander('Nom :', { champ: true });   → texte, ou null si annulé
//
// Pour une question sur mesure : ouvrirQuestion(html, { annule, valeur })
//   annule = réponse si on ferme ; valeur() = réponse quand on valide le formulaire
//   un bouton data-choix="X" dans le html répond directement X
// =========================================================
const dialogue = $('dialogue');
const dialogueCard = $('dialogue-card');
let question = null; // { resolve, annule, valeur } de la question affichée

function repondre(val) {
  if (!question) return;
  const q = question;
  question = null;
  dialogue.hidden = true;
  dialogue.classList.remove('large');
  q.resolve(val);
}

function ouvrirQuestion(html, { annule = null, valeur = () => true, large = false } = {}) {
  if (question) repondre(question.annule); // une seule question à la fois
  dialogueCard.innerHTML = html;
  dialogue.classList.toggle('large', large);
  dialogue.hidden = false;
  return new Promise(resolve => { question = { resolve, annule, valeur }; });
}

function demander(message, { ok = 'OK', danger = false, champ = false, placeholder = '' } = {}) {
  const p = ouvrirQuestion(`
    <p class="dialogue-msg">${esc(message)}</p>
    ${champ ? `<input class="field" name="texte" maxlength="60" placeholder="${esc(placeholder)}" autocomplete="off">` : ''}
    <div class="dialogue-btns">
      <button class="btn-ghost" type="button" data-rep="non">Annuler</button>
      <button class="btn${danger ? ' btn-danger' : ''}" type="submit">${esc(ok)}</button>
    </div>`, {
    annule: champ ? null : false,
    valeur: () => (champ ? dialogueCard.elements.texte.value.trim() || null : true),
  });
  (dialogueCard.elements.texte || dialogueCard.querySelector('[type="submit"]')).focus();
  return p;
}

dialogueCard.addEventListener('submit', e => {
  e.preventDefault();
  if (question) repondre(question.valeur());
});
dialogue.addEventListener('click', e => {
  if (!question) return;
  const choix = e.target.closest('[data-choix]');
  if (choix) return repondre(choix.dataset.choix);
  // « Annuler » ou clic à côté = non
  if (e.target === dialogue || e.target.closest('[data-rep="non"]')) repondre(question.annule);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && question) repondre(question.annule);
});

// =========================================================
// Graphique en courbe (SVG)
// pts = [{ date, v, label }] ; unit = 'kg' ou 'reps'
// =========================================================
let chartId = 0;
function lineChart(pts, unit) {
  const W = 600, H = 200, pl = 40, pr = 16, pt = 14, pb = 28, iw = W - pl - pr, ih = H - pt - pb;
  let lo = Math.min(...pts.map(p => p.v)), hi = Math.max(...pts.map(p => p.v));
  const pad = (hi - lo) * 0.2 || Math.max(1, hi * 0.1);
  lo = Math.max(0, lo - pad);
  hi += pad;
  const X = i => (pts.length === 1 ? pl + iw / 2 : pl + (iw * i) / (pts.length - 1));
  const Y = v => pt + ih - ((v - lo) / (hi - lo)) * ih;
  const id = 'grad' + (++chartId);

  let svg = `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1">
    <stop offset="0" stop-color="var(--accent)" stop-opacity=".35"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/>
  </linearGradient></defs>`;

  // Lignes de repère
  for (let i = 0; i <= 3; i++) {
    const v = lo + ((hi - lo) * i) / 3, y = Y(v);
    svg += `<line class="c-grid" x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}"/>`;
    svg += `<text class="c-axis" x="${pl - 8}" y="${y + 4}" text-anchor="end">${nombre(v)}</text>`;
  }

  // Courbe + zone colorée
  if (pts.length > 1) {
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join('');
    svg += `<path d="${d}L${X(pts.length - 1)},${pt + ih}L${X(0)},${pt + ih}Z" fill="url(#${id})"/>`;
    svg += `<path class="c-line" d="${d}"/>`;
  }

  // Points (survol = détail)
  pts.forEach((p, i) => {
    const t = `<title>${fmtCourt(p.date)} : ${esc(p.label)}</title>`;
    const last = i === pts.length - 1;
    svg += `<g class="c-pt${last ? ' last' : ''}"><circle class="c-hit" cx="${X(i)}" cy="${Y(p.v)}" r="14">${t}</circle><circle class="c-dot" cx="${X(i)}" cy="${Y(p.v)}" r="${last ? 6 : 4.5}">${t}</circle></g>`;
  });

  // Dates : première et dernière
  const lbl = (i, anchor) => `<text class="c-axis" x="${X(i)}" y="${H - 8}" text-anchor="${anchor}">${fmtCourt(pts[i].date)}</text>`;
  svg += pts.length === 1 ? lbl(0, 'middle') : lbl(0, 'start') + lbl(pts.length - 1, 'end');

  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Progression en ${unit}">${svg}</svg>`;
}

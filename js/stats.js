// =========================================================
// ONGLET STATS — progression d'un exercice + poids corporel
// =========================================================

// Mesures possibles pour un exercice (une valeur par séance, à partir des séries)
const e1rm = (kg, reps) => kg * (1 + reps / 30); // 1RM estimé (formule d'Epley)
const MESURES = {
  kg: { label: 'Charge max', unit: 'kg', f: s => Math.max(...s.map(x => x.kg)) },
  e1: { label: '1RM estimé', unit: 'kg', f: s => Math.max(...s.map(x => e1rm(x.kg, x.reps))) },
  vol: { label: 'Volume', unit: 'kg', f: s => s.reduce((a, x) => a + x.kg * x.reps, 0) },
  reps: { label: 'Reps max', unit: 'reps', f: s => Math.max(...s.map(x => x.reps)) },
};
const setTxt = x => (x.kg ? nombre(x.kg) + ' kg' : 'PDC') + ' × ' + x.reps;

// Choix en cours dans l'onglet (exercice + mesure)
const statsUI = { ex: null, m: 'kg' };

// Historique d'un exercice : [{ date, sets }], de la plus ancienne à la plus récente séance
function exHistorique(nom, seances) {
  return seances
    .map(s => {
      const e = tableau(s.exercices).find(x => memeExo(x.nom, nom));
      const sets = e ? seriesPropres(e.series) : [];
      return sets.length ? { date: s.date, sets } : null;
    })
    .filter(Boolean);
}

function renderStats() {
  const data = getData();
  const seances = lesSeances(data);

  // Exercices déjà faits, du plus récent au plus ancien (« squat » et « Squat » = un seul)
  const noms = [];
  [...seances].reverse().forEach(s => tableau(s.exercices).forEach(e => { if (e.nom && !noms.some(n => memeExo(n, e.nom))) noms.push(e.nom); }));
  if (!noms.includes(statsUI.ex)) statsUI.ex = noms[0] || null;

  $('view-stats').innerHTML = `
    <section class="st-card">
      <h2>Progression en musculation</h2>
      ${noms.length ? blocExercice(noms, seances) : '<div class="empty">Importe</div>'}
    </section>
    <section class="st-card">
      <h2>Évolution du poids corporel</h2>
      ${blocPoids(data)}
    </section>`;
}

// Choix de l'exercice et de la mesure, courbe, chiffres, tableau des dernières séances
function blocExercice(noms, seances) {
  const hist = exHistorique(statsUI.ex, seances);
  if (statsUI.m === 'kg' && hist.every(h => h.sets.every(x => !x.kg))) statsUI.m = 'reps'; // poids du corps
  const M = MESURES[statsUI.m];
  const pts = hist.map(h => {
    const v = M.f(h.sets);
    return { date: h.date, v, label: `${nombre(v)} ${M.unit} (${h.sets.map(setTxt).join(', ')})` };
  });
  const first = pts[0], last = pts[pts.length - 1];
  const ch = pts.length > 1 && first.v ? ((last.v - first.v) / first.v) * 100 : null;

  return `
    <select class="field" id="st-ex" aria-label="Exercice">${noms.map(n => `<option value="${esc(n)}" ${n === statsUI.ex ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
    <div class="seg">${Object.entries(MESURES).map(([k, m]) => `<button class="${statsUI.m === k ? 'on' : ''}" data-stm="${k}">${m.label}</button>`).join('')}</div>
    ${pts.length ? lineChart(pts, M.unit) : ''}
    <div class="tiles3">
      <div><span>Séances</span><b>${hist.length}</b></div>
      <div><span>Record</span><b>${pts.length ? nombre(Math.max(...pts.map(p => p.v))) : '–'} <small>${M.unit}</small></b></div>
      <div><span>Évolution</span><b class="${ch > 0 ? 'up' : ch < 0 ? 'down' : ''}">${ch == null ? '–' : (ch > 0 ? '+' : '') + Math.round(ch) + ' %'}</b></div>
    </div>
    <table class="st-table">
      <tr><th>Date</th><th>Séries (kg × reps)</th></tr>
      ${[...hist].reverse().slice(0, 8).map(h => `<tr><td>${esc(fmtLong(h.date))}</td><td>${h.sets.map(x => esc(setTxt(x))).join(' · ')}</td></tr>`).join('')}
    </table>`;
}

// Courbe du poids, Début / Actuel / Écart
function blocPoids(data) {
  const ws = poidsTries(data);
  const d = ws.length > 1 ? ws[ws.length - 1].kg - ws[0].kg : null;
  return `
    ${ws.length ? lineChart(ws.map(w => ({ date: w.date, v: Number(w.kg), label: `${nombre(w.kg)} kg` })), 'kg') : '<div class="empty">Ajoute ton poids pour suivre ton évolution.</div>'}
    ${ws.length ? `<div class="tiles3">
      <div><span>Début</span><b>${nombre(ws[0].kg)} <small>kg</small></b></div>
      <div><span>Actuel</span><b>${nombre(ws[ws.length - 1].kg)} <small>kg</small></b></div>
      <div><span>Écart</span><b class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d == null ? '–' : (d > 0 ? '+' : '') + nombre(d)} <small>kg</small></b></div>
    </div>` : ''}`;
}

// ---------- Interactions ----------
const viewStats = $('view-stats');
viewStats.addEventListener('change', e => {
  if (e.target.id === 'st-ex') { statsUI.ex = e.target.value; statsUI.m = 'kg'; renderStats(); }
});
viewStats.addEventListener('click', e => {
  const b = e.target.closest('[data-stm]');
  if (b) { statsUI.m = b.dataset.stm; renderStats(); }
});

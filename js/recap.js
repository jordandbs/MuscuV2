// =========================================================
// ONGLET RÉCAP — bandeau d'accueil, chiffres clés, dernières séances, perfs
// + fenêtre de détail d'une séance passée
// =========================================================

function renderRecap() {
  const data = getData();
  const p = data.profil || {};
  const seances = lesSeances(data);
  const recentes = [...seances].reverse();

  // Séances depuis lundi 00:00
  const lundi = new Date();
  lundi.setHours(0, 0, 0, 0);
  lundi.setDate(lundi.getDate() - ((lundi.getDay() + 6) % 7));
  const semaine = seances.filter(s => new Date(s.date) >= lundi).length;

  // Chiffres clés
  const imc = p.poids && p.taille ? p.poids / Math.pow(p.taille / 100, 2) : null;
  $('r-poids').innerHTML = p.poids ? `${nombre(p.poids)} <small>kg</small>` : '—';
  $('r-imc').textContent = imc ? nombre(imc) : '—';
  $('r-semaine').textContent = semaine || MSG_AUCUNE_SEANCE;
  $('r-semaine').classList.toggle('insulte', !semaine);
  $('r-total').textContent = seances.length;

  renderHero(p, recentes[0], semaine);

  // 5 dernières séances (cliquables)
  $('r-seances').innerHTML = recentes.length
    ? recentes.slice(0, 5).map(s => {
        const ex = tableau(s.exercices);
        const nbSeries = ex.reduce((t, e) => t + tableau(e.series).length, 0);
        return `<button class="list-item click" data-seance="${esc(s.date)}">
          <div><b>${esc(s.nom || 'Séance')}</b><div class="sub">${fmtJour(s.date)}</div></div>
          <span class="right">${ex.length} exo · ${nbSeries} séries <span class="chev">›</span></span>
        </button>`;
      }).join('')
    : `<div class="empty">${MSG_AUCUNE_SEANCE}</div>`;

  // Perfs : meilleure série de chaque exercice, des séances les plus récentes
  const perfs = [];
  recentes.forEach(s => tableau(s.exercices).forEach(e => {
    const series = seriesPropres(e.series);
    if (series.length) perfs.push({ nom: e.nom, date: s.date, ...meilleure(series) });
  }));
  $('r-perfs').innerHTML = perfs.length
    ? perfs.slice(0, 5).map(x => `<div class="list-item">
        <div><b>${esc(x.nom || 'Exercice')}</b><div class="sub">${fmtJour(x.date)}</div></div>
        <span class="right">${nombre(x.kg)} kg × ${x.reps}</span>
      </div>`).join('')
    : `<div class="empty">${MSG_AUCUNE_SEANCE}</div>`;
}

// Bandeau « Bonjour + nom » avec un message selon la dernière séance
function renderHero(p, derniere, semaine) {
  const now = new Date();
  const h = now.getHours();
  const salut = h < 5 ? 'Bonne nuit bebew' : h < 18 ? 'Bonjour' : 'Bonsoir';
  const nom = (p.nom || '').trim();

  let message;
  if (!derniere) {
    message = 'Au boulot maintenant ou tu vas finir comme un gros tas';
  } else {
    const jour = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
    const jours = Math.round((jour(now) - jour(derniere.date)) / 864e5);
    const nomSeance = esc(derniere.nom || 'séance');
    if (jours <= 0) { message = `Séance ${nomSeance} faite aujourd'hui gg wp !`; }
    else if (jours === 1) { message = `Hier : ${nomSeance} et aujourd'hui ?`; }
    else if (jours <= 3) { message = `Dernière séance il y a ${jours} jours... Arrête les tacos`; }
    else { message = `Ça fait ${jours} jours sans séance… T'es gros maintenant`; }
  }

  const pct = Math.min(100, Math.round((semaine / OBJECTIF_SEMAINE) * 100));
  $('r-hero').innerHTML = `
    <div class="hero-top">
      <div class="hero-avatar">${esc(nom ? nom[0].toUpperCase() : '?')}</div>
      <div class="hero-text">
        <span class="hero-date">${now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        <h1>${salut}${nom ? `, <span class="hero-name">${esc(nom)}</span>` : ''}</h1>
      </div>
    </div>
    <p class="hero-msg">${message}</p>
    <div class="hero-goal">
      <div class="hero-goal-label"><span>Objectif de la semaine</span><b>${semaine} / ${OBJECTIF_SEMAINE} séances</b></div>
      <div class="hero-bar"><i style="width:${pct}%"></i></div>
    </div>`;
}

// ---------- Détail d'une séance passée ----------
$('r-seances').addEventListener('click', e => {
  const btn = e.target.closest('[data-seance]');
  if (btn) openSeance(btn.dataset.seance);
});

function openSeance(date) {
  if (reprendreSeance()) return;
  const seances = lesSeances();
  const s = seances.find(x => x.date === date);
  if (!s) return;
  const t = new Date(s.date).getTime();
  const exos = tableau(s.exercices);
  const nbSeries = exos.reduce((n, e) => n + tableau(e.series).length, 0);

  // Volume comparé à la séance précédente du même nom
  const vol = volume(s);
  const prev = seances.filter(x => x.nom === s.nom && new Date(x.date).getTime() < t).pop();
  const dv = prev && volume(prev) ? ((vol - volume(prev)) / volume(prev)) * 100 : null;

  ouvrirFenetre(`
    ${BOUTON_FERMER}
    <span class="eyebrow-sm">${esc(fmtComplet(s.date))}</span>
    <h2>${esc(s.nom || 'Séance')}</h2>
    <div class="tiles3">
      <div><span>Durée</span><b>${s.duree ? fmtDuree(s.duree) : '—'}</b></div>
      <div><span>Séries</span><b>${nbSeries}</b></div>
      <div><span>Volume</span><b>${nombre(Math.round(vol), 0)} <small>kg</small></b></div>
    </div>
    ${dv != null ? `<p class="detail-vs ${dv > 0 ? 'up' : dv < 0 ? 'down' : ''}">${dv > 0 ? '+' : ''}${Math.round(dv)} % de volume par rapport à la séance précédente</p>` : ''}
    <div class="preview-list">
      ${exos.map((e, i) => {
        const series = seriesPropres(e.series);
        if (!series.length) return '';
        return `<div class="preview-item">
          ${vignette(e.nom, i)}
          <div class="grow"><b>${esc(e.nom || 'Exercice')}</b><small>${series.map(x => `${nombre(x.kg, 2)} kg × ${x.reps}`).join(' · ')}</small></div>
          ${badgeProgres(meilleure(series), lastSeries(e.nom, t))}
        </div>`;
      }).join('')}
    </div>
    <button class="btn-ghost danger btn-large" data-act="del-seance" data-date="${esc(s.date)}">Supprimer cette séance</button>`);
}

// Pastille « +2,5 kg », « +1 rep », « Nouveau »… par rapport à la fois d'avant
function badgeProgres(b, avant) {
  if (!avant) return '<span class="badge">Nouveau</span>';
  const pb = meilleure(seriesPropres(avant).concat({ kg: 0, reps: 0 }));
  const dk = b.kg - pb.kg, dr = b.reps - pb.reps;
  if (dk > 0) return `<span class="badge up">+${nombre(dk, 2)} kg</span>`;
  if (dk < 0) return `<span class="badge down">${nombre(dk, 2)} kg</span>`;
  if (dr > 0) return `<span class="badge up">+${dr} rep${dr > 1 ? 's' : ''}</span>`;
  if (dr < 0) return `<span class="badge down">${dr} rep${dr < -1 ? 's' : ''}</span>`;
  return '';
}

ACTIONS['del-seance'] = async btn => {
  if (!(await demander('Supprimer cette séance ?', { ok: 'Supprimer', danger: true }))) return;
  const data = getData();
  const i = tableau(data.seances).findIndex(s => s.date === btn.dataset.date);
  if (i >= 0) data.seances.splice(i, 1);
  saveData(data);
  fermerFenetre();
  rafraichir();
};

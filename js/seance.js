// =========================================================
// ONGLET SÉANCE — cases, création / modification d'une case, séance en cours
// =========================================================

const ICON_CHECK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

// Si une séance est en cours, on la réaffiche à la place (renvoie true)
function reprendreSeance() {
  if (!getData().enCours) return false;
  renderSession();
  return true;
}

// ---------- Les cases ----------
function renderMuscles() {
  $('muscles').innerHTML = Object.entries(groupes()).map(([g, exos]) => `
    <button class="muscle" data-groupe="${esc(g)}">
      ${PHOTOS[g]
        ? `<img class="muscle-photo" src="${PHOTOS[g]}" alt="${esc(g)}" loading="lazy">`
        : '<span class="muscle-photo muscle-photo-empty"></span>'}
      <span class="muscle-body"><b>${esc(g)}</b><span>${exos.length} exercices · ${exos.map(e => esc(e.nom)).join(', ')}</span></span>
      <span class="muscle-arrow">›</span>
    </button>`).join('');
}

$('muscles').addEventListener('click', e => {
  const btn = e.target.closest('[data-groupe]');
  if (btn) openGroupe(btn.dataset.groupe);
});
$('btn-rajouter').addEventListener('click', () => openEditeur(null));

// Aperçu d'une case : exercices, dernière fois, bouton Démarrer
function openGroupe(groupe) {
  if (reprendreSeance()) return;
  const exos = groupes()[groupe];
  if (!exos) return;
  ouvrirFenetre(`
    ${BOUTON_FERMER}
    <span class="eyebrow-sm">${exos.length} exercices</span>
    <h2>${esc(groupe)}</h2>
    <div class="preview-list">
      ${exos.map((e, i) => {
        const last = lastSeries(e.nom);
        return `<div class="preview-item">
          ${vignette(e.nom, i)}
          <div class="grow"><b>${esc(e.nom)}</b><small>${last ? 'Dernière fois : ' + fmtSeries(last) : 'Jamais fait'}</small></div>
          <span class="objectif">${e.series} × ${e.reps}</span>
        </div>`;
      }).join('')}
    </div>
    <button class="btn big" data-act="start" data-groupe="${esc(groupe)}">Démarrer</button>
    <button class="btn-ghost btn-large" data-act="edit-case" data-groupe="${esc(groupe)}">Modifier la séance</button>
    ${estPerso(groupe) ? `<button class="btn-ghost danger btn-large" data-act="del-case" data-groupe="${esc(groupe)}">Supprimer cette case</button>` : ''}`);
}

// ---------- Créer / modifier une case ----------
// Une ligne du formulaire : nom, séries, reps, boutons ↑ ↓ ×
function champExo(e = { nom: '', series: NB_SERIES, reps: REPS_DEFAUT }) {
  return `<div class="edit-row">
    <input class="field case-exo" maxlength="60" placeholder="Nom de l'exercice" value="${esc(e.nom)}" aria-label="Exercice">
    <label class="mini">Séries<input class="field case-series" type="number" inputmode="numeric" min="1" max="12" value="${esc(e.series)}"></label>
    <label class="mini">Reps<input class="field case-reps" type="number" inputmode="numeric" min="1" max="100" value="${esc(e.reps)}"></label>
    <div class="edit-btns">
      <button type="button" class="ib" data-act="mv-exo" data-d="-1" aria-label="Monter">↑</button>
      <button type="button" class="ib" data-act="mv-exo" data-d="1" aria-label="Descendre">↓</button>
      <button type="button" class="ib danger" data-act="rm-exo" aria-label="Retirer">×</button>
    </div>
  </div>`;
}

// groupe = null → nouvelle case
function openEditeur(groupe) {
  if (reprendreSeance()) return;
  const lignes = groupe ? groupes()[groupe] || [] : [undefined, undefined, undefined, undefined];
  const nomFixe = groupe && !estPerso(groupe); // les cases de base gardent leur nom (photo)
  ouvrirFenetre(`
    ${BOUTON_FERMER}
    <form id="case-form" class="form" data-groupe="${esc(groupe || '')}" novalidate>
      <span class="eyebrow-sm">${groupe ? 'Modifier' : 'Nouvelle case'}</span>
      <h2>${groupe ? esc(groupe) : 'Rajouter une séance'}</h2>
      ${nomFixe ? '' : `<label>Nom de la case
        <input class="field" name="nom" maxlength="30" placeholder="Ex. : Les fesses hmmm..." autocomplete="off" value="${esc(groupe || '')}">
      </label>`}
      <label>Exercices</label>
      <div class="case-exos" id="case-exos">${lignes.map(e => champExo(e)).join('')}</div>
      <button class="btn-ghost" type="button" data-act="add-exo">+ Ajouter un exercice</button>
      <p class="erreur" id="case-error"></p>
      <button class="btn big" type="submit">${groupe ? 'Enregistrer' : 'Créer la case'}</button>
    </form>`);
  if (!groupe) overlayCard.querySelector('[name="nom"]').focus();
}

FORMULAIRES['case-form'] = form => {
  const ancien = form.dataset.groupe || null;
  const champNom = form.elements.nom;
  const nom = champNom ? champNom.value.trim() : ancien;

  // Exercices remplis, sans doublon
  const vus = new Set();
  const exos = [...form.querySelectorAll('.edit-row')]
    .map(r => exo({
      nom: r.querySelector('.case-exo').value.trim(),
      series: r.querySelector('.case-series').value,
      reps: r.querySelector('.case-reps').value,
    }))
    .filter(x => x.nom && !vus.has(x.nom.toLowerCase()) && vus.add(x.nom.toLowerCase()));

  if (!nom) return erreur('case-error', 'Donne un nom à la case.');
  if (Object.keys(groupes()).some(g => g !== ancien && g.toLowerCase() === nom.toLowerCase())) return erreur('case-error', 'Une case porte déjà ce nom.');
  if (!exos.length) return erreur('case-error', 'Ajoute au moins un exercice.');

  const data = getData();
  const perso = data.groupesPerso || {};
  data.groupesPerso = ancien && ancien !== nom
    ? Object.fromEntries(Object.entries(perso).map(([g, l]) => (g === ancien ? [nom, exos] : [g, l]))) // renommage : même place
    : { ...perso, [nom]: exos };
  saveData(data);
  fermerFenetre();
  rafraichir();
};

Object.assign(ACTIONS, {
  'edit-case': btn => openEditeur(btn.dataset.groupe),
  'add-exo': () => {
    const box = $('case-exos');
    box.insertAdjacentHTML('beforeend', champExo());
    box.lastElementChild.querySelector('.case-exo').focus();
  },
  'mv-exo': btn => {
    const row = btn.closest('.edit-row');
    const monter = +btn.dataset.d < 0;
    const cible = monter ? row.previousElementSibling : row.nextElementSibling;
    if (cible) row.parentNode.insertBefore(row, monter ? cible : cible.nextSibling);
  },
  'rm-exo': btn => btn.closest('.edit-row').remove(),
  'del-case': async btn => {
    const g = btn.dataset.groupe;
    if (!(await demander('Supprimer la case « ' + g + ' » ? Ton historique de séances est conservé.', { ok: 'Supprimer', danger: true }))) return;
    const data = getData();
    if (data.groupesPerso) delete data.groupesPerso[g];
    saveData(data);
    fermerFenetre();
    rafraichir();
  },
});

// ---------- Séance en cours ----------
// Exercice de séance : séries pré-remplies avec la dernière fois
function nouvelExo(nom, nbSeries = NB_SERIES, reps = REPS_DEFAUT) {
  const last = lastSeries(nom) || [];
  return {
    nom,
    obj: reps, // reps visées (affichées en gris)
    series: Array.from({ length: nbSeries }, (_, i) => {
      const ref = last[i] || last[last.length - 1] || {};
      return { kg: ref.kg ?? '', reps: ref.reps ?? reps, ok: false }; // jamais fait : reps visées (12 par défaut)
    }),
  };
}

function renderSession() {
  const s = getData().enCours;
  if (!s) return fermerFenetre();
  ouvrirFenetre(`
    <div class="session-top">
      <div class="session-row">
        <div><span class="eyebrow-sm">Séance en cours</span><h2>${esc(s.groupe)}</h2></div>
        <div class="timer" id="timer">${fmtChrono((Date.now() - s.debut) / 1000)}</div>
      </div>
      <div class="progress"><i id="progress-bar"></i></div>
      <div class="progress-text"><span id="progress-text"></span><span id="progress-pct"></span></div>
      <div class="repos" id="repos" hidden>
        <span>Repos</span><b id="repos-temps"></b>
        <button class="btn-ghost" data-act="repos-stop">Passer</button>
      </div>
    </div>

    <div class="exos">
      ${s.exercices.map((e, ei) => `
        <div class="exo" id="exo-${ei}">
          <div class="exo-head">
            ${vignette(e.nom, ei)}
            <h3>${esc(e.nom)}</h3>
            <span class="badge record" id="rec-${ei}" hidden>Record !</span>
            <span class="exo-count" id="count-${ei}"></span>
            <button class="ib danger" data-act="del-exo" data-ei="${ei}" aria-label="Retirer l'exercice">×</button>
          </div>
          ${e.series.map((x, si) => `
            <div class="serie ${x.ok ? 'ok' : ''}">
              <span class="n">S${si + 1}</span>
              <label class="input-unit"><input type="number" inputmode="decimal" step="0.5" min="0" placeholder="0" value="${esc(x.kg)}" data-ei="${ei}" data-si="${si}" data-k="kg" aria-label="Charge"><span>kg</span></label>
              <label class="input-unit"><input type="number" inputmode="numeric" step="1" min="0" placeholder="${esc(e.obj || 0)}" value="${esc(x.reps)}" data-ei="${ei}" data-si="${si}" data-k="reps" aria-label="Répétitions"><span>reps</span></label>
              <button class="check" data-act="check" data-ei="${ei}" data-si="${si}" aria-label="Valider la série">${ICON_CHECK}</button>
            </div>`).join('')}
          <div class="exo-foot">
            <button class="btn-ghost" data-act="add-serie" data-ei="${ei}">+ Série</button>
            <button class="btn-ghost" data-act="del-serie" data-ei="${ei}" ${e.series.length < 2 ? 'disabled' : ''}>− Série</button>
          </div>
        </div>`).join('')}
      <button class="btn-ghost" data-act="sess-add-exo">+ Ajouter un exercice</button>
    </div>

    <div class="session-actions">
      <button class="btn-ghost danger" data-act="cancel">Annuler</button>
      <button class="btn" data-act="finish">Terminer la séance</button>
    </div>`);
  updateProgress(s);
  majRepos();
}

// ---------- Chrono de repos (REPOS_SECONDES, lancé à chaque série validée) ----------
let finRepos = null; // heure de fin du repos (ms), null = pas de repos
// Web Audio + session « ambient » au lieu d'un <audio> : le son se mélange à Spotify au lieu de le mettre en pause
if (navigator.audioSession) navigator.audioSession.type = 'ambient';
const ctxAudio = new (window.AudioContext || window.webkitAudioContext)();
let bufferRepos = null;
fetch(SON_REPOS).then(r => r.arrayBuffer()).then(b => ctxAudio.decodeAudioData(b)).then(buf => { bufferRepos = buf; }).catch(() => {});

function jouerSonRepos() {
  if (!bufferRepos) return;
  const src = ctxAudio.createBufferSource();
  src.buffer = bufferRepos;
  src.connect(ctxAudio.destination);
  src.start();
}

function lancerRepos() {
  finRepos = Date.now() + REPOS_SECONDES * 1000;
  // iPhone : le son doit être « débloqué » pendant un clic pour pouvoir sonner plus tard
  if (ctxAudio.state !== 'running') ctxAudio.resume().catch(() => {});
  majRepos();
}

function arreterRepos() {
  finRepos = null;
  majRepos();
}

// Affiche le temps restant ; à 0 : son + vibration
function majRepos() {
  const box = $('repos');
  if (finRepos && Date.now() >= finRepos) {
    finRepos = null;
    jouerSonRepos();
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }
  if (!box) return;
  box.hidden = !finRepos;
  if (finRepos) $('repos-temps').textContent = fmtChrono(Math.ceil((finRepos - Date.now()) / 1000));
}

// Barre de progression + compteur par exercice + records battus
function updateProgress(s) {
  majRecords(s);
  const all = s.exercices.flatMap(e => e.series);
  const done = all.filter(x => x.ok).length;
  const pct = all.length ? Math.round((done / all.length) * 100) : 0;
  $('progress-bar').style.width = pct + '%';
  $('progress-text').textContent = `${done} / ${all.length} séries validées`;
  $('progress-pct').textContent = pct + ' %';
  s.exercices.forEach((e, ei) => {
    const ok = e.series.filter(x => x.ok).length;
    $('count-' + ei).textContent = ok === e.series.length ? 'Terminé ✓' : `${ok} / ${e.series.length}`;
    $('exo-' + ei).classList.toggle('done', ok === e.series.length);
  });
}

// Séries validées qui battent le record d'avant : ligne en doré + badge « Record ! »
// (pas de record la toute première fois qu'on fait un exercice)
function majRecords(s) {
  s.exercices.forEach((e, ei) => {
    const rec = recordDe(e.nom);
    const lignes = document.querySelectorAll(`#exo-${ei} .serie`);
    let battu = false;
    e.series.forEach((x, si) => {
      const ok = x.ok && batRecord({ kg: Number(x.kg) || 0, reps: Number(x.reps) || 0 }, rec);
      if (lignes[si]) lignes[si].classList.toggle('record', ok);
      battu = battu || ok;
    });
    const badge = $('rec-' + ei);
    if (badge) badge.hidden = !battu;
  });
}

// Modifie la séance en cours puis réaffiche (en gardant la position de défilement)
function modifSession(fn) {
  const data = getData();
  if (!data.enCours) return;
  fn(data.enCours);
  saveData(data);
  const y = overlayCard.scrollTop;
  renderSession();
  overlayCard.scrollTop = y;
}

// Enregistre la séance dans l'historique (seulement les séries validées)
async function finishSession() {
  const data = getData();
  const s = data.enCours;
  if (!s) return;
  const exercices = s.exercices
    .map(e => ({
      nom: e.nom,
      series: e.series.filter(x => x.ok && Number(x.reps) > 0).map(x => ({ kg: Number(x.kg) || 0, reps: Number(x.reps) })),
    }))
    .filter(e => e.series.length);

  if (!exercices.length) {
    if (!(await demander('Aucune série validée. Abandonner la séance ?', { ok: 'Abandonner', danger: true }))) return;
  } else {
    data.seances = tableau(data.seances);
    data.seances.push({
      date: new Date(s.debut).toISOString(),
      nom: s.groupe,
      duree: Math.round((Date.now() - s.debut) / 1000),
      exercices,
    });
  }
  delete data.enCours;
  saveData(data);
  finRepos = null;
  fermerFenetre();
  rafraichir();
}

// Fenêtre « Ajouter un exercice » : recherche + liste des exercices connus avec photo.
// Renvoie le nom choisi (ou tapé), ou null si on ferme.
function choisirExo() {
  const deja = new Set(tableau(getData().enCours && getData().enCours.exercices).map(e => sansAccent(e.nom)));
  const noms = exercicesConnus().filter(n => !deja.has(sansAccent(n)));
  const p = ouvrirQuestion(`
    <div class="choix-head">
      <p class="dialogue-msg">Ajouter un exercice</p>
      <button class="close" type="button" data-rep="non" aria-label="Fermer">×</button>
    </div>
    <input class="field" name="texte" maxlength="60" placeholder="Chercher ou taper un nouveau nom" autocomplete="off">
    <div class="choix-liste">
      <button type="button" class="choix-exo choix-nouveau" data-choix="" hidden></button>
      ${noms.map(n => {
        const last = lastSeries(n);
        return `<button type="button" class="choix-exo" data-choix="${esc(n)}" data-cle="${esc(sansAccent(n))}">
          ${vignette(n, n[0].toUpperCase())}
          <span class="grow"><b>${esc(n)}</b><small>${last ? 'Dernière fois : ' + fmtSeries(last) : 'Jamais fait'}</small></span>
        </button>`;
      }).join('')}
      <p class="empty choix-vide" ${noms.length ? 'hidden' : ''}>Tape le nom d'un exercice.</p>
    </div>`, {
    large: true,
    // Entrée : le nom tapé (en reprenant l'écriture d'un exercice connu s'il existe),
    // rien si l'exercice est déjà dans la séance
    valeur: () => {
      const t = dialogueCard.elements.texte.value.trim().slice(0, 60);
      if (!t || deja.has(sansAccent(t))) return null;
      return noms.find(n => memeExo(n, t)) || t;
    },
  });
  const champ = dialogueCard.elements.texte;
  champ.addEventListener('input', () => {
    const t = champ.value.trim(), c = sansAccent(t);
    let visibles = 0;
    dialogueCard.querySelectorAll('.choix-exo[data-cle]').forEach(b => {
      b.hidden = !b.dataset.cle.includes(c);
      if (!b.hidden) visibles++;
    });
    // « + Créer … » si le nom tapé n'existe pas encore
    const nouveau = dialogueCard.querySelector('.choix-nouveau');
    nouveau.hidden = !t || noms.some(n => memeExo(n, t)) || deja.has(c);
    nouveau.dataset.choix = t.slice(0, 60);
    nouveau.innerHTML = `<span class="idx">+</span><span class="grow"><b>Créer « ${esc(t)} »</b><small>Nouvel exercice</small></span>`;
    dialogueCard.querySelector('.choix-vide').hidden = visibles > 0 || !nouveau.hidden;
  });
  // Pas de focus automatique : sur téléphone le clavier cacherait la liste
  return p;
}

Object.assign(ACTIONS, {
  start: btn => {
    const data = getData();
    data.enCours = {
      groupe: btn.dataset.groupe,
      debut: Date.now(),
      exercices: (groupes()[btn.dataset.groupe] || []).map(e => nouvelExo(e.nom, e.series, e.reps)),
    };
    saveData(data);
    renderSession();
  },
  check: btn => {
    const data = getData();
    const exo = data.enCours.exercices[+btn.dataset.ei];
    const serie = exo.series[+btn.dataset.si];
    serie.ok = !serie.ok;
    // Reps laissées vides : on compte les reps visées (sinon la série serait perdue à la fin)
    if (serie.ok && !(Number(serie.reps) > 0)) {
      serie.reps = exo.obj || REPS_DEFAUT;
      btn.closest('.serie').querySelector('[data-k="reps"]').value = serie.reps;
    }
    saveData(data);
    btn.closest('.serie').classList.toggle('ok', serie.ok);
    updateProgress(data.enCours);
    if (serie.ok) lancerRepos(); // série finie → chrono de repos
  },
  'repos-stop': arreterRepos,
  'add-serie': btn => modifSession(s => {
    const l = s.exercices[+btn.dataset.ei].series;
    const d = l[l.length - 1] || {};
    l.push({ kg: d.kg ?? '', reps: d.reps ?? '', ok: false });
  }),
  'del-serie': btn => modifSession(s => {
    const l = s.exercices[+btn.dataset.ei].series;
    if (l.length > 1) l.pop();
  }),
  'del-exo': async btn => {
    const ei = +btn.dataset.ei;
    const e = getData().enCours.exercices[ei];
    if (e.series.some(x => x.ok) && !(await demander('Retirer « ' + e.nom + ' » ? Les séries validées seront perdues.', { ok: 'Retirer', danger: true }))) return;
    modifSession(s => s.exercices.splice(ei, 1));
  },
  'sess-add-exo': async () => {
    const nom = await choisirExo();
    if (!nom) return;
    modifSession(s => s.exercices.push(nouvelExo(nom)));
    overlayCard.scrollTop = overlayCard.scrollHeight;
  },
  cancel: async () => {
    if (!(await demander('Annuler la séance ? Rien ne sera enregistré.', { ok: 'Annuler la séance', danger: true }))) return;
    const data = getData();
    delete data.enCours;
    saveData(data);
    finRepos = null;
    fermerFenetre();
  },
  finish: finishSession,
});

// Saisie charge / reps : sauvegarde immédiate
overlay.addEventListener('input', e => {
  const t = e.target;
  if (!t.dataset.k) return;
  const data = getData();
  if (!data.enCours) return;
  data.enCours.exercices[+t.dataset.ei].series[+t.dataset.si][t.dataset.k] = t.value === '' ? '' : Number(t.value);
  saveData(data);
  majRecords(data.enCours); // un poids changé sur une série validée peut battre (ou plus) le record
});

// Chrono de la séance + chrono de repos
setInterval(() => {
  const el = $('timer');
  const s = el && getData().enCours;
  if (s) el.textContent = fmtChrono((Date.now() - s.debut) / 1000);
  if (finRepos) majRepos();
}, 500);

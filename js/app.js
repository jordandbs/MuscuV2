// =========================================================
// APP — navigation entre onglets et démarrage
// (demarrerApp est appelée par auth.js une fois connecté)
// =========================================================

// Onglets : bouton data-view="x" → section #view-x
document.querySelectorAll('.nav button').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav button').forEach(b => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + btn.dataset.view));
  });
});

// Réaffiche tous les onglets (à appeler après chaque changement de données)
function rafraichir() {
  renderRecap();
  renderMuscles();
  renderStats();
  renderPoids();
  renderCalendar();
}

function demarrerApp() {
  migrerPoids();
  loadProfil();
  rafraichir();
  if (getData().enCours) renderSession(); // séance en cours (page rechargée) : on la rouvre
  checkOnboarding();
}

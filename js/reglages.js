// =========================================================
// RÉGLAGES — ce que tu modifieras le plus souvent
// =========================================================

// Cases de l'onglet Séance et leurs exercices.
// (Si tu modifies une case depuis l'app, ta version est enregistrée dans ton compte et remplace celle-ci.)
const GROUPES = {
  'Bras': ['Curl marteau', 'Curl barre', 'Triceps à la poulie', 'Triceps à l\'haltère', 'Traction'],
  'Épaules': ['Oiseau', 'Élévation frontale', 'Développé militaire', 'Shrugs'],
  'Pecs / Dos': ['Développé couché', 'Peck machine', 'Tirage vertical', 'Rowing barre', 'Pompes'],
  'Jambes': ['Leg curl', 'Mollets', 'Squat', 'Soulevé de terre jambes tendues'],
  'Abdos': ['Crunch', 'Relevé de jambes', 'Gainage', 'Crunch bicyclette'],
};

// Photo de chaque exercice (dossier images/exos/). Sans photo, le numéro de l'exercice s'affiche.
// Photos : docteur-fitness.com (droits réservés, usage perso uniquement)
const PHOTOS_EXOS = {
  'Curl marteau': 'images/exos/curl-marteau.jpg',
  'Curl barre': 'images/exos/curl-barre.jpg',
  'Triceps à la poulie': 'images/exos/triceps-poulie.jpg',
  'Extension triceps à la poulie': 'images/exos/triceps-poulie.jpg', // ancien nom (séances déjà faites)
  'Triceps à l\'haltère': 'images/exos/triceps-haltere.jpg',
  'Traction': 'images/exos/traction.jpg',
  'Oiseau': 'images/exos/oiseau.jpg',
  'Élévation frontale': 'images/exos/elevation-frontale.jpg',
  'Développé militaire': 'images/exos/developpe-militaire.jpg',
  'Shrugs': 'images/exos/shrugs.jpg',
  'Développé couché': 'images/exos/developpe-couche.jpg',
  'Peck machine': 'images/exos/peck-machine.jpg',
  'Tirage vertical': 'images/exos/tirage-vertical.jpg',
  'Rowing barre': 'images/exos/rowing-barre.jpg',
  'Pompes': 'images/exos/pompes.jpg',
  'Leg curl': 'images/jambes.jpg', // même photo que la case Jambes
  'Mollets': 'images/exos/mollets.jpg',
  'Squat': 'images/exos/squat.jpg',
  'Soulevé de terre jambes tendues': 'images/exos/souleve-jambes-tendues.jpg',
  'Crunch': 'images/exos/crunch.jpg',
  'Relevé de jambes': 'images/exos/releve-jambes.jpg',
  'Gainage': 'images/exos/gainage.jpg',
  'Crunch bicyclette': 'images/exos/crunch-bicyclette.jpg',
};

// Photo de chaque case (dossier images/). Une case sans photo affiche un carré vide.
// Photos : docteur-fitness.com (droits réservés, usage perso uniquement)
const PHOTOS = {
  'Bras': 'images/bras.jpg',
  'Épaules': 'images/epaules.jpg',
  'Pecs / Dos': 'images/pecs-dos.jpg',
  'Jambes': 'images/jambes.jpg',
  'Abdos': 'images/abdos.jpg',
};

const NB_SERIES = 4;          // séries par exercice, par défaut
const REPS_DEFAUT = 12;      // reps visées par exercice, par défaut
const REPOS_SECONDES = 90;    // chrono de repos lancé à chaque série validée
const SON_REPOS = 'sons/repos-fin.mp3'; // son joué à la fin du repos
const OBJECTIF_SEMAINE = 5;  // séances visées par semaine (bandeau du Récap)
const POIDS_MIN = 20;         // poids accepté (kg)
const POIDS_MAX = 400;

// Import de l'ancienne app : nom dans l'ancienne app → nom dans cette app
// (pour que l'historique et les stats se rattachent aux exercices des cases)
const NOMS_IMPORT = {
  'Développé couché à la barre': 'Développé couché',
  'Pec deck (machine à écartés)': 'Peck machine',
  'Tirage vertical à la machine': 'Tirage vertical',
  'Tractions': 'Traction',
  'Élévations frontales': 'Élévation frontale',
  'Élévations latérales': 'Oiseau',
  'Extension triceps à la poulie': 'Triceps à la poulie',
  'Rowing haltère': 'Rowing barre',
};

// Message affiché quand il n'y a aucune séance
const MSG_AUCUNE_SEANCE = 'VA A LA SALLE CONNARD';

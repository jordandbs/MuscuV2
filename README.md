# Muscu

App de suivi de musculation : HTML, CSS et JavaScript, sans framework et sans rien à installer.
Les comptes et les données sont gérés par Supabase (gratuit).

## Les fichiers

```
index.html          la page (les 4 onglets + les fenêtres)
css/style.css       le style ; couleurs et arrondis tout en haut (:root)
images/             photos des cases de l'onglet Séance
supabase.sql        à exécuter une fois dans Supabase (crée la table + la sécurité)
js/
  config.js         adresse et clé de ton projet Supabase
  reglages.js       ← cases et exercices par défaut, séries/reps, objectif par semaine, messages
  outils.js         petites fonctions (dates, nombres, fenêtre en grand, graphique)
  donnees.js        lecture / sauvegarde des données et calculs (décrit le format des données)
  recap.js          onglet Récap (+ détail d'une séance passée)
  seance.js         onglet Séance (cases, création / modification, séance en cours)
  stats.js          onglet Stats
  profil.js         onglet Profil (nom, taille, poids, calendrier, import / export, première visite)
  app.js            navigation entre onglets + démarrage
  auth.js           connexion / création de compte + synchronisation en ligne
```

L'ordre des `<script>` en bas d'`index.html` compte : chaque fichier utilise ceux chargés avant lui.

## Modifier quelque chose

| Je veux changer…                                  | Fichier                         |
|---------------------------------------------------|---------------------------------|
| les exercices par défaut, l'objectif par semaine  | `js/reglages.js`                |
| les couleurs                                      | `css/style.css` (haut du fichier) |
| un texte ou un bloc d'un onglet                   | `index.html` ou le fichier de l'onglet dans `js/` |
| une photo de case                                 | `images/` + `PHOTOS` dans `js/reglages.js` |

Pour tester en local : ouvre le dossier dans VS Code et lance l'extension **Live Server** (clic droit sur
`index.html` → *Open with Live Server*), ou `python -m http.server 8000` puis http://localhost:8000.

## Mettre en ligne sur GitHub Pages (gratuit)

1. Crée un dépôt sur GitHub (nom court sans espace, ex. `muscu`) et envoie-y tout le contenu de ce dossier.
2. Dans le dépôt : **Settings → Pages → Branch `main`, dossier `/ (root)` → Save**.
3. Le site est en ligne quelques minutes plus tard sur `https://TON-PSEUDO.github.io/muscu/`.
4. Dans Supabase : **Authentication → URL Configuration → Site URL** = cette adresse
   (sinon le lien de confirmation par e-mail renvoie au mauvais endroit).
5. Sur iPhone : ouvre le site dans Safari → Partager → **Sur l'écran d'accueil**.

**À chaque nouvelle version** : augmente le `?v=1` (→ `?v=2`…) sur tous les liens de fichiers en bas d'`index.html`
et sur le CSS en haut, sinon les téléphones peuvent garder l'ancienne version en cache.

> Les photos actuelles viennent de docteur-fitness.com (droits réservés). Sur un site public, remplace-les
> par tes propres images ou des images libres de droits.

## Supabase (base de données)

1. Crée un projet sur supabase.com.
2. **SQL Editor** → colle `supabase.sql` → Run.
3. **Project Settings → API** : copie « Project URL » et la clé `anon` / `publishable` dans `js/config.js`.
   Cette clé est faite pour être publique : la sécurité vient des règles de `supabase.sql`
   (chacun ne voit que ses données). Ne mets jamais la clé `service_role` dans le site.

## Les données

- Elles sont gardées sur l'appareil (copie locale) et envoyées en ligne moins d'une seconde après chaque modification.
- **Profil → Exporter** télécharge une sauvegarde `.json` ; **Importer** la recharge (remplace tout).
- **Importer** accepte aussi une sauvegarde de l'ancienne app (sploke) : ses séances et pesées sont **ajoutées**.

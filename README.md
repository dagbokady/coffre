# Finanza

Une app personnelle pour gérer ton argent poche par poche. C'est une PWA : elle s'installe sur le téléphone depuis le navigateur, sans passer par un store.

- **Poches** : les endroits réels où se trouve ton argent (cash, Orange Money, compte bancaire, investissement).
- **Coffres** : des objectifs (maison, voiture…). Une partie de l'argent d'une poche y est *fléchée*, sans être déplacée.
- La **réalité** te dit où est l'argent. La **projection** te dit à quoi il sert.

Stack : React + Vite (PWA) · FastAPI · PostgreSQL (SQLite si aucune base n'est configurée).

## Écrans

| Onglet | Contenu |
|---|---|
| Accueil | Patrimoine total, répartition par type, poches (solde et part libre), alertes budget, résumé du mois comparé au mois précédent, accès aux projections |
| Transactions | Graphique des dépenses par catégorie (semaine / mois / tout), filtres par poche et catégorie, liste groupée par jour. Touche une ligne pour la modifier |
| Coffres | Progression, statut (en avance / dans les temps / en retard), date estimée. Le détail permet d'alimenter un coffre (flécher ou libérer), montre l'historique et les projections |
| Budget | Enveloppes du mois avec jauges vert → orange → rouge, rythme de dépense, reprise du budget du mois précédent |
| Projections | Trois scénarios (actuel, −10 %, −20 %) à 1, 3 et 6 mois, et l'impact sur chaque coffre |
| Profil (⚙︎) | Récaps mensuels avec score de santé, gestion des poches et des catégories, export CSV / JSON |

Le bouton **+** ouvre la saisie rapide : type → montant → catégorie → poche → Enregistrer. La dernière poche et la dernière catégorie utilisées sont présélectionnées. Les montants acceptent `15000`, `15k` ou `1,5m`.

## Lancer en local (dev)

Prérequis : [uv](https://docs.astral.sh/uv/) et Node 20 ou plus.

```bash
cd backend && uv sync && uv run uvicorn app.main:app --reload --port 8000
```

```bash
cd frontend && npm install && npm run dev
```

Ouvre http://localhost:5173. Sans `DATABASE_URL`, l'API utilise un fichier `backend/coffre.db` (SQLite).

Pour utiliser PostgreSQL en dev :

```bash
DATABASE_URL=postgresql://coffre:coffre@localhost:5432/coffre uv run uvicorn app.main:app --reload
```

Données de démo (environ 3 mois d'utilisation fictive, API lancée et base vide) :

```bash
cd backend && uv run python scripts/demo_seed.py
```

Le script refuse de tourner si la base contient déjà des poches. Pour repartir de zéro, arrête l'API, supprime `backend/coffre.db`, puis relance l'API.

Tests :

```bash
cd backend && uv run pytest
```

## Mise en ligne (Docker)

Pour l'héberger gratuitement (Render + Neon) et l'installer sur ton téléphone, suis [DEPLOIEMENT.md](DEPLOIEMENT.md).

```bash
COFFRE_TOKEN=un-code-secret docker compose up -d --build
```

L'app est alors servie sur le port 8000. FastAPI sert à la fois l'API et la PWA construite. **Mets-la derrière HTTPS** (Caddy, Traefik, un tunnel Cloudflare…) : c'est obligatoire pour installer la PWA et pour le service worker.

`COFFRE_TOKEN` protège l'API. Au premier lancement, l'app demande ce code, puis le garde sur le téléphone. Sans cette variable, l'accès est libre : c'est acceptable en local, pas en ligne.

Pour installer l'app :

- **Android (Chrome)** : menu ⋮ → *Installer l'application*.
- **iPhone (Safari)** : Partager → *Sur l'écran d'accueil*.

## Règles de calcul

- **Solde d'une poche** = solde initial + entrées − dépenses ± transferts. Un transfert (ex. retrait Orange Money → cash) ne compte ni en revenu ni en dépense.
- **Libre** = solde − montant fléché vers les coffres. Si une dépense dépasse le libre d'une poche, la saisie te prévient que tu entames un coffre.
- **Ajuster un solde** : dans Profil → Poches, saisis le solde réel. L'app crée une transaction d'ajustement, et l'historique reste juste.
- **Statut d'un coffre** : on compare le montant fléché à ce qui était prévu (plan mensuel × mois écoulés depuis le début), avec une tolérance d'un quart de mensualité. La date estimée utilise le rythme réel des 3 derniers mois, ou à défaut le plan mensuel.
- **Projections** : moyenne des 3 derniers mois complets. S'il n'y a pas encore de mois complet, le mois en cours est extrapolé. L'épargne de chaque scénario est répartie entre les coffres au prorata de leur plan mensuel.
- **Score de santé (sur 100)** : 60 pts pour le taux d'épargne (score plein à 30 %), 20 pts pour les enveloppes respectées, 20 pts pour les coffres dans les temps. Vert : au moins 10 % de tes revenus épargnés. Orange : entre 0 et 10 %. Rouge : tu as dépensé plus que tu n'as gagné.
- **Snapshots** : le récap d'un mois terminé est calculé automatiquement à l'ouverture du Profil.

Tous les montants sont des entiers en FCFA.

## Structure

```
backend/app/
  models.py   entités : Poche, Transaction, Catégorie, Coffre, Affectation, Budget, Snapshot
  logic.py    calculs : soldes, coffres, budget, projections, score, snapshots
  routes.py   API REST (/api/...)
  main.py     app FastAPI, jeton d'accès, service de la PWA
frontend/src/
  pages/      Home, Transactions, Vaults, VaultDetail, Budget, Projections, Profile
  components/ TransactionForm (saisie rapide), ui (sheet, jauges, donut…)
```

Le schéma est créé au démarrage (`create_all`). Avant de faire évoluer le modèle une fois qu'il contient de vraies données, il faudra ajouter Alembic pour les migrations.

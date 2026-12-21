# Mettre Finanza en ligne gratuitement

Finanza tourne en un seul service : l'API sert aussi l'interface. Il faut donc deux choses :

| Quoi | Où | Coût |
| --- | --- | --- |
| La base de données PostgreSQL | [Neon](https://neon.tech) | Gratuit, sans date d'expiration (0,5 Go, bien assez pour des années d'opérations) |
| L'app (API + interface) | [Render](https://render.com) | Gratuit, avec mise en veille |

**La contrepartie du gratuit :** Render endort l'app après environ 15 minutes sans visite. La première ouverture qui suit prend 30 secondes à une minute ; l'écran de démarrage Finanza reste affiché pendant ce temps. Ensuite, tout est rapide.

On n'utilise pas la base PostgreSQL de Render : son offre gratuite expire après quelques semaines, et tes données disparaîtraient.

Avant de t'inscrire, lis les conditions de l'offre gratuite de chaque service (elles changent parfois), et vérifie si une carte bancaire est demandée. Reste sur les offres « Free » : rien ne sera prélevé.

---

## 1. Créer la base chez Neon (5 minutes)

1. Inscris-toi sur neon.tech (avec ton compte GitHub, c'est le plus simple).
2. Crée un projet : nom `finanza`, région **Europe (Frankfurt)**, la plus proche de Render Frankfurt.
3. Sur le tableau de bord, bouton **Connect** : copie l'adresse de connexion. Elle ressemble à :
   `postgresql://utilisateur:motdepasse@ep-xxxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`
4. Garde-la pour l'étape 2. **Ne la partage pas** : elle donne accès à toutes tes données.

## 2. Déployer l'app chez Render (10 minutes)

1. Inscris-toi sur render.com avec ton compte GitHub.
2. **New → Blueprint**, puis choisis le dépôt `coffre`. Render lit le fichier `render.yaml` et prépare le service `finanza`.
3. Il te demande deux valeurs :
   - `DATABASE_URL` : colle l'adresse Neon de l'étape 1.
   - `COFFRE_TOKEN` : invente un **code d'accès** long (au moins 20 caractères, par exemple trois mots et des chiffres). C'est lui qui protège ton argent : sans ce code, personne ne peut lire ni modifier tes comptes.
4. Valide. Le premier déploiement prend 5 à 10 minutes.
5. Render te donne une adresse du type `https://finanza-xxxx.onrender.com`. Ouvre-la : l'écran de démarrage apparaît, puis l'app demande ton code d'accès.

Chaque fois que du code est envoyé sur la branche `main` de GitHub, Render redéploie tout seul. Tes données, elles, restent chez Neon.

## 3. Installer l'app sur ton téléphone

- **iPhone (Safari)** : ouvre l'adresse Render, bouton Partager, puis **Sur l'écran d'accueil**.
- **Android (Chrome)** : ouvre l'adresse Render, menu ⋮, puis **Installer l'application** (ou **Ajouter à l'écran d'accueil**).

L'icône Finanza apparaît avec tes autres apps et s'ouvre en plein écran, sans barre de navigateur.

---

## Bon à savoir

- **Sauvegardes** : Neon garde un historique de quelques heures sur l'offre gratuite. Pour une vraie sauvegarde, télécharge régulièrement la sauvegarde complète depuis **Profil → Export** dans l’app (fichier `.json`, plus un `.csv` des opérations lisible dans Excel).
- **Changer le code d'accès** : Render → service `finanza` → **Environment** → modifie `COFFRE_TOKEN`. L'app redémarre, puis redemande le code sur chaque téléphone.
- **Données de démo** : ne lance pas `scripts/demo_seed.py` sur la base en ligne, il y mettrait de fausses opérations.

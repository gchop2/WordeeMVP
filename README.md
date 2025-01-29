Wordee

Wordee est une plateforme éducative destinée aux enfants de 6 à 11 ans (CP à CM2) qui leur permet d'apprendre l'anglais et le français de manière ludique grâce à la méthode du code-switching. Les familles peuvent inscrire leurs enfants pour lire des histoires interactives en bilingue, suivre leur progression et tester leur compréhension avec des quiz.

🚀 Fonctionnalités principales

📚 Histoires interactives : Lecture d'histoires bilingues alternant entre français et anglais.

🎮 Jeux éducatifs et quiz : Vérification de la compréhension après chaque lecture.

📊 Suivi des progrès : Historique des histoires lues et scores obtenus.

👨‍👩‍👧‍👦 Gestion des comptes famille : Création d'un compte parent avec plusieurs profils enfants.

🛠 Espace administrateur : Gestion des utilisateurs, des histoires et des statistiques d'utilisation.

📂 Structure du projet

Le projet est divisé en trois grandes parties :

1️⃣ Frontend (interface utilisateur)

📌 Localisation : Wordee/frontend/

Développé avec React.js / Vue.js (choix à définir)

Pages principales : Accueil, Inscription, Histoires, Quiz, Profil, Admin

Gestion de l'état avec Redux / Context API

Communication avec le backend via API REST

2️⃣ Backend (gestion des utilisateurs et données)

📌 Localisation : Wordee/backend/

API REST avec Node.js (Express) / Django / Flask

Authentification JWT pour sécuriser les accès

Gestion des utilisateurs, enfants, histoires et progression

Stockage des statistiques (histoires lues, temps passé, scores)

3️⃣ Serveur & API (communication entre front et back)

📌 Localisation : Wordee/server/

Gestion des requêtes API

Sécurisation des endpoints

Proxy entre frontend et backend

📊 Base de données

📌 Localisation : Wordee/database/

Tables principales :

users : Stocke les comptes parents et administrateurs.

children : Profils des enfants liés aux comptes parents.

stories : Histoires bilingues disponibles sur le site.

progress : Suivi de la progression des enfants.

stats : Données générales sur l'utilisation du site.

🛠 Technologies utilisées

Technologie

Usage

HTML5, CSS3, JavaScript

Frontend

React.js / Vue.js

Interface utilisateur

TailwindCSS / Bootstrap

Style et design

Node.js / Django / Flask

Backend

MongoDB / PostgreSQL

Base de données

JWT

Authentification

📦 Installation et mise en place

1️⃣ Cloner le projet

git clone https://github.com/tonrepo/wordee.git
cd wordee

2️⃣ Installation des dépendances

📌 Frontend

cd frontend
npm install  # ou yarn install

📌 Backend

cd backend
npm install  # ou pip install -r requirements.txt si Python

3️⃣ Configuration des variables d'environnement

Créer un fichier .env dans chaque dossier (backend et frontend) et ajouter les variables nécessaires.

Exemple pour le backend :

PORT=5000
DB_URL=mongodb://localhost:27017/wordee
JWT_SECRET=supersecretkey

4️⃣ Lancer le projet

📌 Lancer le backend

cd backend
npm start  # ou python manage.py runserver

📌 Lancer le frontend

cd frontend
npm run dev  # ou yarn dev

🔥 Contribution

Les contributions sont les bienvenues !

Forker le dépôt

Créer une branche (git checkout -b feature-nouvelle-fonctionnalite)

Commiter les modifications (git commit -m 'Ajout d'une nouvelle fonctionnalité')

Pousser sur votre dépôt (git push origin feature-nouvelle-fonctionnalite)

Créer une pull request

📄 Licence

Ce projet est sous licence MIT. Vous êtes libre de le modifier et de le redistribuer sous les conditions de cette licence.

📧 Contact

📩 Email : contact@wordee.com
🌐 Site Web : wordee.com
🐦 Twitter : @WordeeApp
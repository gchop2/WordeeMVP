# 🦜 Wordee — Brief technique V1 pour Claude Code

## Vision produit
Application mobile d'histoires pour enfants qui enseigne l'anglais via le **codeswitching** (mélange naturel français/anglais dans les textes). Fortement gamifiée avec XP, niveaux, badges et streaks. Les histoires sont rangées par thèmes et difficultés, se débloquent progressivement. Certaines collections sont réservées aux abonnés premium.

---

## Stack technique

| Couche | Technologie |
|---|---|
| Mobile | Expo (React Native) |
| Auth | Better Auth |
| Base de données | Supabase (PostgreSQL) |
| Storage | Supabase Storage (illustrations) |
| ORM | Drizzle ORM |
| State management | Zustand |
| Paiement | RevenueCat (In-App Purchase iOS) |
| Backend (phase 2) | Vercel (API routes IA) |
| Test sur device | Expo Go (iPhone) |

---

## Schéma de base de données Supabase

### `users`
```sql
id            uuid PRIMARY KEY
email         text UNIQUE
role          enum('child', 'parent', 'admin')
is_premium    boolean DEFAULT false
premium_since timestamp
premium_until timestamp
created_at    timestamp
```

### `child_profiles`
```sql
id            uuid PRIMARY KEY
user_id       uuid REFERENCES users(id)        -- si compte enfant indépendant
parent_id     uuid REFERENCES users(id)        -- si profil créé par un parent
username      text
avatar_id     uuid REFERENCES avatars(id)
age           int
level         int DEFAULT 1
xp            int DEFAULT 0
streak        int DEFAULT 0
last_activity date
created_at    timestamp
```

### `themes`
```sql
id            uuid PRIMARY KEY
name          text                             -- ex: "Animaux", "École", "Aventure"
cover_image   text
order_index   int                              -- ordre d'affichage
```

### `collections`
```sql
id            uuid PRIMARY KEY
theme_id      uuid REFERENCES themes(id)
name          text
description   text
cover_image   text
is_premium    boolean DEFAULT false            -- collection bloquée sans abonnement
order_index   int
```

### `stories`
```sql
id             uuid PRIMARY KEY
collection_id  uuid REFERENCES collections(id)
title          text
content        jsonb    -- paragraphes avec mots EN balisés
difficulty     int      -- 1 à 5
cover_image    text
xp_reward      int      -- XP gagné en lisant
order_index    int      -- ordre dans la collection
unlock_after   uuid REFERENCES stories(id)    -- histoire précédente requise (nullable)
min_quiz_score int DEFAULT 70                 -- score minimum pour débloquer la suivante
created_at     timestamp
```

### `story_progress`
```sql
id              uuid PRIMARY KEY
child_id        uuid REFERENCES child_profiles(id)
story_id        uuid REFERENCES stories(id)
status          enum('locked', 'available', 'in_progress', 'completed')
quiz_score      int                           -- meilleur score au quizz
xp_earned       int
completed_at    timestamp
```

### `quizzes`
```sql
id            uuid PRIMARY KEY
story_id      uuid REFERENCES stories(id)
questions     jsonb    -- tableau de questions (voir format ci-dessous)
xp_reward     int
```

### `quiz_results`
```sql
id            uuid PRIMARY KEY
child_id      uuid REFERENCES child_profiles(id)
quiz_id       uuid REFERENCES quizzes(id)
score         int      -- score en pourcentage (0-100)
xp_earned     int
unlocked_next boolean  -- est-ce que ce résultat a débloqué l'histoire suivante
played_at     timestamp
```

### `minigames`
```sql
id            uuid PRIMARY KEY
story_id      uuid REFERENCES stories(id)    -- nullable = mini-jeu indépendant
type          enum('drag_drop', 'qcm', 'word_order')
content       jsonb
difficulty    int
xp_reward     int
is_free       boolean DEFAULT true           -- mini-jeux toujours accessibles
```

### `minigame_results`
```sql
id            uuid PRIMARY KEY
child_id      uuid REFERENCES child_profiles(id)
minigame_id   uuid REFERENCES minigames(id)
score         int
xp_earned     int
played_at     timestamp
```

### `badges`
```sql
id            uuid PRIMARY KEY
name          text
description   text
icon          text
condition     jsonb    -- ex: { type: 'streak', value: 7 }
```

### `child_badges`
```sql
id            uuid PRIMARY KEY
child_id      uuid REFERENCES child_profiles(id)
badge_id      uuid REFERENCES badges(id)
earned_at     timestamp
```

### `avatars`
```sql
id            uuid PRIMARY KEY
name          text
image_url     text
unlock_level  int      -- niveau requis pour débloquer
```

### `logs`
```sql
id            uuid PRIMARY KEY
user_id       uuid REFERENCES users(id)
action        text     -- 'story_completed', 'quiz_passed', 'minigame_played', 'level_up', 'premium_subscribed'
metadata      jsonb
created_at    timestamp
```

---

## Logique de déblocage des histoires

```
Histoire 1 (toujours disponible)
    ↓ lue + quizz ≥ 70%
Histoire 2 débloquée
    ↓ lue + quizz ≥ 70%
Histoire 3 débloquée
    ...
Collection premium → bloquée si pas abonné (cadenas affiché)
```

- Une histoire est `locked` jusqu'à ce que la précédente soit complétée ET le quizz passé avec le score minimum
- La première histoire de chaque collection est toujours `available`
- Les collections premium affichent un cadenas et une CTA d'abonnement

---

## Système de quizz

Lié à chaque histoire, le quizz vérifie la compréhension :

```json
{
  "questions": [
    {
      "type": "qcm",
      "question": "Où va Léo au début de l'histoire ?",
      "options": ["À l'école", "Au parc", "Chez sa grand-mère", "Au supermarché"],
      "answer": "À l'école"
    },
    {
      "type": "qcm",
      "question": "Que veut dire 'lunchbox' ?",
      "options": ["Cartable", "Boîte à repas", "Trousse", "Cahier"],
      "answer": "Boîte à repas"
    }
  ]
}
```

- Score calculé en % de bonnes réponses
- Score ≥ 70% → histoire suivante débloquée + XP accordé
- Score < 70% → encouragement + possibilité de relire puis retenter

---

## Onglet Jeu (entraînement libre)

Deux modes accessibles sans relire une histoire :

**1. Vocabulaire des histoires lues**
Mini-jeux générés à partir des mots EN des histoires déjà complétées par l'enfant.

**2. Mini-jeux indépendants**
Exercices standalone non liés aux histoires (vocabulaire thématique général).

Les mini-jeux sont **toujours accessibles gratuitement** — même sans abonnement premium. C'est un point d'entrée pour convertir les utilisateurs gratuits.

---

## Abonnement Premium

Géré via **RevenueCat** (gestion des In-App Purchases iOS/Android) :

| Plan | Prix suggéré |
|---|---|
| Mensuel | ~4,99€/mois |
| Annuel | ~29,99€/an |

**Ce qui est premium :**
- Collections d'histoires marquées `is_premium = true`
- Histoires individuelles dans ces collections

**Ce qui est toujours gratuit :**
- Collections de base (1 ou 2 thèmes)
- Tous les mini-jeux de l'onglet Jeu
- Le système XP / niveaux / badges

---

## Système XP & Niveaux

| Action | XP |
|---|---|
| Lire une histoire | selon `stories.xp_reward` (ex: 50 XP) |
| Réussir le quizz (≥70%) | selon `quizzes.xp_reward` (ex: 100 XP) |
| Quizz parfait (100%) | bonus +50 XP |
| Mini-jeu complété | selon `minigames.xp_reward` (ex: 20 XP) |
| Streak maintenu | +10 XP/jour |

**Formule de niveau :** `level = floor(sqrt(xp / 100)) + 1`

---

## Système de Streak

- Streak +1 si activité le jour J après activité J-1
- Streak remis à 0 après 24h d'inactivité
- Badges streak : 3j, 7j, 14j, 30j

---

## Format des histoires (codeswitching)

```json
{
  "paragraphs": [
    {
      "text": "Léo ouvre sa [lunchbox] et trouve un [sandwich] au [cheese].",
      "en_words": [
        { "word": "lunchbox", "translation": "boîte à repas" },
        { "word": "sandwich", "translation": "sandwich" },
        { "word": "cheese", "translation": "fromage" }
      ]
    }
  ]
}
```

Les mots EN sont affichés avec un style visuel distinctif. Un tap sur un mot EN affiche sa traduction en français.

---

## Authentification (Better Auth)

- Email/password pour parents et enfants
- Un parent peut créer un profil enfant sans email (géré depuis son compte)
- Un enfant peut avoir son propre compte indépendant
- Rôles : `child`, `parent`, `admin`
- Le statut premium est lié au compte `user` et partagé avec les profils enfants rattachés

---

## Navigation V1 (onglets principaux)

```
├── 🏠 Accueil       → Thèmes → Collections → Histoires
├── 🎮 Jeu           → Mini-jeux libres + vocabulaire des histoires lues
├── 🏆 Profil        → Niveau, XP, streak, badges, avatar
└── ⚙️  Paramètres   → Compte, abonnement, déconnexion
```

---

## Écrans V1

1. **Onboarding** — choix parent / enfant
2. **Auth** — inscription / connexion
3. **Accueil** — grille de thèmes
4. **Collection** — liste d'histoires avec statut (locked / available / completed) + cadenas premium
5. **Lecteur d'histoire** — texte codeswitché, tap sur mot EN = traduction, bouton Quizz
6. **Quizz** — questions QCM sur l'histoire
7. **Résultat quizz** — score, XP gagné, histoire suivante débloquée ou non
8. **Onglet Jeu** — sélection mini-jeu libre ou par vocabulaire
9. **Mini-jeu** — drag_drop / qcm / word_order
10. **Profil enfant** — niveau, XP, streak, badges, avatar
11. **Paywall** — présentation premium + bouton abonnement (mensuel / annuel)

---

## Design & UX

- **Cible** : enfants 6-10 ans
- **Langue UI** : français
- **Style** : coloré, joyeux, grandes polices, fort contraste, illustrations rondes et douces
- **Animations** : célébrations XP / level up / badge / quizz réussi
- **Accessibilité** : police minimum 16px, boutons minimum 48px de hauteur

---

## Hors V1 (phase 2)

- Dashboard parent (suivi, blocage d'histoires)
- Génération d'histoires par IA (Anthropic API via Vercel)
- Classement entre amis
- Notifications push (streak en danger, nouvelle histoire)
- Autres langues (ES, DE, IT)
- Android (Expo Go fonctionne mais publication Play Store)

---

## Instructions pour Claude Code

1. Initialiser projet **Expo** avec TypeScript + structure de dossiers claire (`/screens`, `/components`, `/store`, `/db`, `/lib`)
2. Configurer **Better Auth** avec Supabase comme adaptateur DB
3. Créer le schéma complet avec **Drizzle ORM** + migrations Supabase
4. Activer **Row Level Security** sur toutes les tables
5. Intégrer **RevenueCat** pour la gestion premium (commencer par le mode sandbox)
6. Scaffolder les écrans dans l'ordre : Auth → Accueil → Collection → Lecteur → Quizz → Résultat → Jeu → Profil → Paywall
7. Utiliser **Zustand** pour le state global (user, child_profile, xp, streak, premium)
8. Tester sur **Expo Go** via QR code à chaque étape majeure

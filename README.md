# Le Shoto

Site et espace métier du Shoto Manga Café : boutique, panier, commandes, fidélité, administration et comptabilité.

## Architecture

- **Next.js 16 / React 19 / TypeScript** avec App Router et Turbopack ; styles Tailwind CSS 4.
- **Prisma 7** avec adaptateur MariaDB/MySQL pour les clients, paniers, commandes et points de fidélité.
- Routes API dans `src/app/api`, interfaces dans `src/app` et `src/components`, logique partagée dans `src/lib`.
- Sessions sécurisées avec `iron-session`, courriels avec Nodemailer.
- Image Docker standalone Node 22, runtime non root, healthcheck et pipeline GitHub Actions.

## Prérequis et installation

- Node.js **22** (22.12 ou supérieur) et npm ;
- une base MariaDB/MySQL accessible ;
- Docker avec le plugin Compose, uniquement pour l’exécution conteneurisée.

```bash
npm ci
# macOS / Linux
cp .env.example .env
# Windows PowerShell
Copy-Item .env.example .env
```

Adapter ensuite `.env` à l’environnement local. Ne jamais committer ce fichier.

## Variables d’environnement

Les valeurs sont à renseigner localement ou dans le coffre de secrets de la plateforme. Les exemples du dépôt sont des placeholders.

| Variable | Rôle |
| --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Connexion MariaDB/MySQL utilisée par l’application |
| `DATABASE_URL` | URL de connexion utilisée par les commandes Prisma |
| `SESSION_SECRET` | Chiffrement des sessions ; chaîne aléatoire d’au moins 32 caractères |
| `ADMIN_CODE`, `COMPTA_CODE` | Codes de référence des comptes privilégiés |
| `MAIL_USER`, `MAIL_PASS` | Authentification du service d’envoi de courriels |
| `LIEN_PAIEMENT` | Lien de paiement transmis avec une commande |
| `NEXT_PUBLIC_URL` | URL publique canonique et liens absolus |

Sous Docker, `127.0.0.1` désigne le conteneur : utiliser un hôte de base joignable depuis celui-ci. Les variables `NEXT_PUBLIC_*` sont incorporées au bundle lors du build ; modifier leurs valeurs impose un nouveau build si elles sont utilisées côté navigateur.

## Prisma et migrations

Les commandes Prisma lisent `DATABASE_URL`, mais `validate` et `generate` ne nécessitent pas de connexion active.

```bash
npx prisma validate   # valider le schéma
npx prisma generate   # générer le client après npm ci ou un changement de schéma
npx prisma migrate deploy
```

La migration `20261202000000_normalize_business_types` convertit les anciens points et montants texte en entiers : les prix et totaux deviennent des **centimes**, les points/bons/achats des entiers. Elle ajoute aussi l’idempotence des commandes et les contraintes de statut. Vérifier les valeurs converties sur une copie des données avant l’exécution réelle.

> **Avant `migrate deploy` : sauvegarder la base et vérifier l’environnement ciblé.** Cette commande applique les migrations versionnées et peut modifier des données. Créer et tester les migrations en développement, les committer, puis exécuter `migrate deploy` depuis un environnement d’administration sécurisé. Ne pas utiliser `migrate dev` en production.

## Développement et vérifications

```bash
npm run dev         # http://localhost:3103
npm run lint
npm run typecheck
npm run test
npm run build
npm run start       # sert le build sur le port 3103
```

Le healthcheck HTTP interroge la page d’accueil sur le port **3103**.

## Docker

Créer `.env` à partir de `.env.example`, renseigner les valeurs locales, puis :

```bash
docker compose up --build -d
docker compose ps
docker compose logs -f leshoto
docker compose down
```

Compose injecte `.env` au conteneur sans intégrer les secrets à l’image. Le build utilise les devDependencies et Prisma Generate ; le runtime ne contient que le serveur standalone Next.js, les assets et les artefacts Prisma nécessaires. Appliquer les migrations séparément, avant le déploiement applicatif.

## Sécurité et production

- Ne jamais committer `.env`, journaliser les secrets ou les passer en arguments de build. Les fichiers d’environnement sont exclus du contexte Docker.
- Après une exposition, révoquer puis remplacer immédiatement les identifiants DB et SMTP, `SESSION_SECRET` et les codes privilégiés ; mettre à jour le coffre de secrets et redémarrer les services. La rotation de `SESSION_SECRET` invalide les sessions existantes.
- La CI utilise uniquement des valeurs factices. Les éventuels secrets de déploiement doivent être stockés dans les secrets GitHub/environnements protégés, jamais dans le workflow.
- Pour `leshoto-mangacafe.fr` et ses sous-domaines, faire pointer le DNS vers l’hébergeur, terminer HTTPS sur un reverse proxy et rediriger vers le port interne `3103`. Mettre à jour `NEXT_PUBLIC_URL` avec l’URL canonique de l’environnement, reconstruire si nécessaire, puis redéployer.

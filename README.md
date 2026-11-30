# Boutique informatique

[![CI](https://github.com/montassarzouaoui-oss/ecommerce-fullstack-stripe/actions/workflows/ci.yml/badge.svg)](https://github.com/montassarzouaoui-oss/ecommerce-fullstack-stripe/actions/workflows/ci.yml)

Application e-commerce de produits informatiques : React, Node.js, MongoDB et Stripe (mode test).

- Site : <https://ecommerce-fullstack-stripe.vercel.app>
- API : <https://ecommerce-fullstack-stripe-api.onrender.com/api/health> (hébergement gratuit : le premier appel peut prendre une minute)

> La documentation complète (architecture, déploiement, variables) arrive en fin de projet.

Fonctionnalités : catalogue, panier, paiement Stripe, décrément du stock après paiement, suivi des commandes, comptes (e-mail ou Google) avec achat possible en tant qu'invité. Voir [docs/AUTH.md](docs/AUTH.md).

## Démarrage rapide

Prérequis : Node.js 22, Docker, et les fichiers `backend/.env` et `frontend/.env` copiés depuis les fichiers `.env.example`.

Avec Node.js (MongoDB dans Docker) :

```bash
npm run install:all
docker compose up -d mongo
npm run seed
npm run dev
```

Tout dans Docker :

```bash
npm run docker:up
docker compose exec backend node src/utils/seed.js
```

L'application est servie sur <http://localhost:5173> et l'API sur <http://localhost:5000/api>.
Pour recevoir les webhooks Stripe en local : `npm run stripe:listen` (voir [docs/STRIPE.md](docs/STRIPE.md)).

## Tests et qualité

```bash
npm test
npm run lint
```

Le pipeline d'intégration et de déploiement est décrit dans [docs/CI.md](docs/CI.md).

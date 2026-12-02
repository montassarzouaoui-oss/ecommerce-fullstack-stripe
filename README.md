# Boutique informatique

[![CI](https://github.com/montassarzouaoui-oss/ecommerce-fullstack-stripe/actions/workflows/ci.yml/badge.svg)](https://github.com/montassarzouaoui-oss/ecommerce-fullstack-stripe/actions/workflows/ci.yml)

Boutique en ligne de produits informatiques : catalogue, panier, paiement Stripe (mode test), comptes et suivi des commandes.

- **Site** : <https://ecommerce-fullstack-stripe.vercel.app>
- **API** : <https://ecommerce-fullstack-stripe-api.onrender.com/api/health>
- Hébergement gratuit : le premier chargement peut prendre environ une minute.

**Technologies** : React + TypeScript (Vercel), Node.js + Express (Render), MongoDB Atlas, Stripe, Jest, Docker, GitHub Actions.

## Tester un paiement

Carte `4242 4242 4242 4242`, date future, CVC et code postal au choix. Mode test : aucune somme n'est débitée.

## Lancer en local

Copier `backend/.env.example` et `frontend/.env.example` en `.env` (clés Stripe de test), puis :

```bash
npm run install:all
docker compose up -d mongo
npm run seed
npm run dev
```

Site sur <http://localhost:5173>, API sur <http://localhost:5000/api>. Tests : `npm test`.

Détails : [CI/CD](docs/CI.md), [Stripe](docs/STRIPE.md), [déploiement](docs/DEPLOYMENT.md), [choix techniques](docs/DECISIONS.md).

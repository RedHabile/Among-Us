# Star Traitors

Jeu de déduction sociale dans l'espace, inspiré des jeux de type *Among Us*. Le projet utilise Next.js, React, TypeScript et Drizzle ORM avec PostgreSQL.

## Démarrage

```bash
npm install
npm run dev
```

L'application solo peut être lancée avec Next.js. Les salons multijoueurs utilisent PostgreSQL : configurez `DATABASE_URL` dans l'environnement avant de démarrer les routes API et appliquez le schéma Drizzle.

## Commandes

- `npm run dev` : serveur de développement
- `npm run build` : compilation de production
- `npm run typecheck` : vérification TypeScript
- `npm run lint` : ESLint

## Organisation

- `app/` : routes et styles globaux Next.js
- `app/api/` : routes API
- `src/components/` : interface et écrans React
- `src/game/` : moteur, cartes, physique, rendu et contrôleurs
- `src/db/` : connexion PostgreSQL et schéma Drizzle
- fichiers racine : configuration et scripts du projet

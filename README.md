# BDO Grind Timer

Une application de minuterie pour Black Desert Online avec tracking des sessions de grind.

## Fonctionnalités

- ⏰ Minuterie avec alertes toutes les 10 minutes
- 🔔 Pause automatique de 5 minutes toutes les heures
- 📊 Suivi des sessions de grind avec loot tracker
- 💾 Historique persistant des sessions
- 🎵 Notifications sonores différenciées
- 📱 Interface responsive

## Architecture

### Monorepo TypeScript
- **Frontend** : React + TypeScript + Vite
- **Backend** : Express.js + SQLite + TypeScript
- **Shared** : Types et schémas de validation partagés

### Déploiement
- **Docker** : Conteneurisation complète
- **nginx** : Reverse proxy pour le frontend
- **SQLite** : Base de données avec volume persistant

## Développement local

### Prérequis
- Node.js 18+
- npm

### Installation
```bash
# Cloner le projet
git clone <votre-repo>
cd BDOGrindTimer

# Installer les dépendances
npm install

# Démarrer en mode développement
npm run dev
```

### Scripts disponibles
```bash
# Développement
npm run dev              # Démarre frontend + backend
npm run dev:frontend     # Frontend uniquement
npm run dev:backend      # Backend uniquement

# Build
npm run build            # Build complet
npm run build:frontend   # Build frontend
npm run build:backend    # Build backend
```

## Déploiement

### Docker (Recommandé)
```bash
# Déploiement rapide
./deploy-vps.sh

# Ou manuellement
docker-compose up -d --build
```

Voir [DOCKER-DEPLOYMENT.md](./DOCKER-DEPLOYMENT.md) pour plus de détails.

### Configuration
1. Copier `.env.production` vers `.env`
2. Modifier les variables d'environnement :
   - `FRONTEND_URL` : URL de votre domaine
   - `VITE_API_URL` : URL de l'API backend

## Structure du projet

```
├── apps/
│   ├── frontend/        # Application React
│   └── backend/         # API Express.js
├── packages/
│   └── shared/          # Types partagés
├── docker-compose.yml   # Configuration production
└── DOCKER-DEPLOYMENT.md # Guide de déploiement
```

## Technologies utilisées

- **Frontend** : React 19, TypeScript, Vite, CSS Grid/Flexbox
- **Backend** : Express.js, SQLite, Zod validation
- **DevOps** : Docker, nginx, Docker Compose
- **Audio** : Web Audio API pour les notifications

## Contribution

1. Fork le projet
2. Créer une branche feature (`git checkout -b feature/ma-feature`)
3. Commit les changements (`git commit -am 'Ajout de ma feature'`)
4. Push la branche (`git push origin feature/ma-feature`)
5. Créer une Pull Request
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

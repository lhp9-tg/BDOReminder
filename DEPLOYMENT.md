# Guide de Déploiement Vercel

## 📋 Prérequis

- Compte Vercel
- Repository GitHub/GitLab connecté à Vercel
- Node.js 18+ installé localement

## 🚀 Étapes de Déploiement

### 1. Préparation du Repository

1. **Commitez tous les fichiers de configuration :**
   ```bash
   git add .
   git commit -m "feat: Configuration Vercel pour déploiement"
   git push
   ```

### 2. Configuration Vercel

1. **Connectez votre repository à Vercel :**
   - Allez sur [vercel.com](https://vercel.com)
   - Cliquez sur "New Project"
   - Importez votre repository GitHub

2. **Configuration du projet :**
   - **Framework Preset :** Other
   - **Root Directory :** `./` (racine)
   - **Build Command :** `npm run build`
   - **Output Directory :** `apps/frontend/dist`
   - **Install Command :** `npm install`

### 3. Variables d'Environnement

Dans l'interface Vercel, ajoutez ces variables d'environnement :

```
NODE_ENV=production
```

### 4. Configuration du Domaine

Après le déploiement, mettez à jour le fichier `apps/backend/src/server.ts` :

```typescript
const corsOptions = {
    origin: process.env.NODE_ENV === 'production' 
        ? ['https://votre-domain.vercel.app'] // Remplacez par votre vrai domaine
        : ['http://localhost:5173', 'http://localhost:3000'],
    credentials: true
};
```

## 🔧 Structure du Projet

```
BDOGrindTimer/
├── vercel.json                 # Configuration Vercel
├── apps/
│   ├── frontend/              # App React (Vite)
│   │   ├── dist/             # Build de production
│   │   └── src/
│   └── backend/              # API Express
│       └── src/
│           └── server.ts     # Serveur optimisé pour Vercel
└── packages/
    └── shared/               # Types partagés
```

## 🔄 Fonctionnalités

### Frontend (React + Vite)
- ✅ Timer avec sons personnalisés
- ✅ Suivi des loots avec pagination
- ✅ Gestion des sessions
- ✅ Interface moderne et responsive

### Backend (Express + SQLite)
- ✅ API RESTful pour sessions
- ✅ Gestion des loot items
- ✅ États des buffs (Agris)
- ✅ Base de données SQLite temporaire

## 🛠️ Débogage

### Logs Vercel
1. Allez dans votre projet Vercel
2. Onglet "Functions" pour voir les logs du backend
3. Onglet "Deployments" pour voir les logs de build

### Tests locaux
```bash
# Test du build complet
npm run build

# Test du frontend
cd apps/frontend && npm run preview

# Test du backend
cd apps/backend && npm run build && npm run start
```

## 📱 URLs de Production

- **Frontend :** `https://votre-domain.vercel.app/`
- **API :** `https://votre-domain.vercel.app/api/`
- **Health Check :** `https://votre-domain.vercel.app/api/health`

## ⚠️ Limitations

1. **Base de données :** SQLite en mémoire temporaire (données perdues à chaque redéploiement)
2. **Fichiers audio :** Servis depuis le frontend (dans `/public/audio/`)
3. **CORS :** Configuré pour votre domaine spécifique

## 🔄 Mises à jour

Pour mettre à jour l'application :

1. Modifiez votre code
2. Commitez les changements
3. Poussez vers GitHub
4. Vercel redéploie automatiquement

## 🎯 Prochaines Améliorations

- [ ] Base de données persistante (Vercel Postgres/Supabase)
- [ ] Authentification utilisateur
- [ ] Analytics et métriques
- [ ] PWA pour utilisation mobile

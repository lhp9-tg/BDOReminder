# Déploiement Docker - BDO Grind Timer

## Architecture

Le projet est maintenant dockerisé avec une architecture multi-conteneurs :

- **Frontend** : Application React/TypeScript servie par nginx
- **Backend** : API Express.js avec base de données SQLite
- **Volume persistant** : Pour la base de données SQLite

## Prérequis

- Docker Engine 20.10+
- Docker Compose 2.0+
- VPS avec au moins 1GB RAM

## Déploiement rapide

```bash
# Cloner le projet
git clone <votre-repo>
cd BDOGrindTimer

# Configurer l'environnement de production
cp .env.production .env
# Modifier FRONTEND_URL et VITE_API_URL avec votre domaine

# Déployer
./deploy-vps.sh
```

## Configuration manuelle

### 1. Variables d'environnement

Modifier `.env.production` avec vos paramètres :

```env
NODE_ENV=production
PORT=3001
DATABASE_PATH=/app/data/database.db
FRONTEND_URL=https://votre-domaine.com
VITE_API_URL=https://votre-domaine.com/api
```

### 2. Déploiement

```bash
# Construction et démarrage
docker-compose up -d --build

# Vérifier les logs
docker-compose logs -f

# Arrêter
docker-compose down
```

## Configuration nginx (Reverse proxy)

Pour utiliser un nom de domaine, configurer nginx sur votre VPS :

```nginx
server {
    listen 80;
    server_name votre-domaine.com;

    location / {
        proxy_pass http://localhost:80;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /api {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## Maintenance

### Logs

```bash
# Tous les services
docker-compose logs -f

# Service spécifique
docker-compose logs -f backend
docker-compose logs -f frontend
```

### Mise à jour

```bash
git pull
docker-compose down
docker-compose up -d --build
```

### Sauvegarde de la base de données

```bash
# Exporter
docker-compose exec backend sqlite3 /app/data/database.db .dump > backup.sql

# Restaurer
docker-compose exec -T backend sqlite3 /app/data/database.db < backup.sql
```

## Monitoring

Les services incluent des health checks :

- Frontend : `http://votre-domaine.com`
- Backend : `http://votre-domaine.com:3001/health`

## Dépannage

### Conteneur qui ne démarre pas
```bash
docker-compose logs [service-name]
```

### Base de données corrompue
```bash
docker-compose down
docker volume rm bdogrindtimer_backend_data
docker-compose up -d
```

### Espace disque
```bash
docker system prune -a
```

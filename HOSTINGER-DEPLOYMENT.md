# Guide de déploiement sur VPS Hostinger

## 📋 Étapes de déploiement

### 1. Push sur GitHub
```bash
# Depuis votre machine locale
git add .
git commit -m "Docker setup complet pour VPS"
git push origin main
```

### 2. Connexion au VPS Hostinger
```bash
ssh root@votre-ip-vps
# ou
ssh utilisateur@votre-domaine.com
```

### 3. Installation des prérequis sur le VPS

#### Mise à jour du système
```bash
apt update && apt upgrade -y
```

#### Installation Docker
```bash
# Installer Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Installer Docker Compose
curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
chmod +x /usr/local/bin/docker-compose

# Vérifier l'installation
docker --version
docker-compose --version
```

#### Installation nginx (pour reverse proxy)
```bash
apt install nginx -y
systemctl enable nginx
systemctl start nginx
```

#### Installation Git
```bash
apt install git -y
```

### 4. Clonage et configuration du projet

#### Cloner le repository
```bash
cd /var/www
git clone https://github.com/votre-username/BDOGrindTimer.git
cd BDOGrindTimer
```

#### Configuration des variables d'environnement
```bash
# Copier le template
cp .env.production .env

# Éditer avec votre domaine
nano .env
```

Modifier dans `.env` :
```env
NODE_ENV=production
PORT=3001
DATABASE_PATH=/app/data/database.db
FRONTEND_URL=https://votre-domaine.com
VITE_API_URL=https://votre-domaine.com/api
```

### 5. Configuration nginx

#### Copier la configuration
```bash
cp nginx-vps.conf /etc/nginx/sites-available/bdogrindtimer
```

#### Éditer la configuration
```bash
nano /etc/nginx/sites-available/bdogrindtimer
```

Remplacer `votre-domaine.com` par votre vrai domaine.

#### Activer le site
```bash
ln -s /etc/nginx/sites-available/bdogrindtimer /etc/nginx/sites-enabled/
rm /etc/nginx/sites-enabled/default  # Supprimer le site par défaut
nginx -t  # Tester la configuration
systemctl reload nginx
```

### 6. Déploiement Docker

#### Lancer l'application
```bash
chmod +x deploy-vps.sh
./deploy-vps.sh
```

Ou manuellement :
```bash
docker-compose up -d --build
```

#### Vérifier les logs
```bash
docker-compose logs -f
```

### 7. Configuration SSL (optionnel mais recommandé)

#### Installer Certbot
```bash
apt install certbot python3-certbot-nginx -y
```

#### Obtenir un certificat SSL
```bash
certbot --nginx -d votre-domaine.com -d www.votre-domaine.com
```

#### Configuration automatique du renouvellement
```bash
crontab -e
# Ajouter cette ligne :
0 12 * * * /usr/bin/certbot renew --quiet
```

### 8. Vérification du déploiement

#### Tests de santé
```bash
# Test backend
curl http://localhost:3001/health

# Test frontend
curl http://localhost

# Test depuis l'extérieur
curl https://votre-domaine.com
curl https://votre-domaine.com/api/sessions
```

### 9. Maintenance et monitoring

#### Logs des conteneurs
```bash
docker-compose logs -f backend
docker-compose logs -f frontend
```

#### Redémarrer les services
```bash
docker-compose restart
```

#### Mise à jour du code
```bash
cd /var/www/BDOGrindTimer
git pull origin main
docker-compose down
docker-compose up -d --build
```

#### Sauvegarde de la base de données
```bash
# Créer un backup
docker-compose exec backend sqlite3 /app/data/database.db .dump > /backups/db_$(date +%Y%m%d_%H%M%S).sql

# Automatiser les backups (crontab)
0 2 * * * cd /var/www/BDOGrindTimer && docker-compose exec backend sqlite3 /app/data/database.db .dump > /backups/db_$(date +\%Y\%m\%d_\%H\%M\%S).sql
```

## 🔧 Dépannage

### Problèmes courants

#### Conteneur qui ne démarre pas
```bash
docker-compose logs [service-name]
docker system prune -f
```

#### Problème de permissions
```bash
chown -R www-data:www-data /var/www/BDOGrindTimer
```

#### Nginx ne redémarre pas
```bash
nginx -t  # Vérifier la syntaxe
systemctl status nginx
journalctl -u nginx
```

#### Base de données corrompue
```bash
docker-compose down
docker volume rm bdogrindtimer_backend_data
docker-compose up -d
```

## 📊 Monitoring

### Statut des services
```bash
# Docker
docker-compose ps

# Nginx
systemctl status nginx

# Espace disque
df -h

# Mémoire
free -h

# Processus Docker
docker stats
```

### URLs de vérification
- Frontend : `https://votre-domaine.com`
- API Health : `https://votre-domaine.com/api/health`
- API Sessions : `https://votre-domaine.com/api/sessions`

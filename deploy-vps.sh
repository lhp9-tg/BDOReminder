#!/bin/bash

# Script de déploiement pour VPS
set -e

echo "🚀 Déploiement BDO Grind Timer sur VPS"

# Vérifier que Docker est installé
if ! command -v docker &> /dev/null; then
    echo "❌ Docker n'est pas installé"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose n'est pas installé"
    exit 1
fi

# Arrêter les conteneurs existants
echo "⏹️ Arrêt des conteneurs existants..."
docker-compose down 2>/dev/null || true

# Nettoyer les images obsolètes
echo "🧹 Nettoyage des images obsolètes..."
docker system prune -f

# Construire les nouvelles images
echo "🔨 Construction des images Docker..."
docker-compose build --no-cache

# Démarrer les services
echo "▶️ Démarrage des services..."
docker-compose up -d

# Attendre que les services soient prêts
echo "⏳ Vérification de l'état des services..."
sleep 10

# Vérifier l'état des conteneurs
if docker-compose ps | grep -q "Up"; then
    echo "✅ Déploiement réussi!"
    echo ""
    echo "🌐 Application disponible sur:"
    echo "   Frontend: http://localhost"
    echo "   Backend:  http://localhost:3001"
    echo ""
    echo "📋 Pour voir les logs:"
    echo "   docker-compose logs -f"
    echo ""
    echo "🔧 Pour arrêter:"
    echo "   docker-compose down"
else
    echo "❌ Erreur lors du déploiement"
    echo "Logs des conteneurs:"
    docker-compose logs
    exit 1
fi

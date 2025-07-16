#!/bin/bash

echo "🚀 Déploiement avec Vercel CLI..."

# Installer Vercel CLI si pas déjà fait
if ! command -v vercel &> /dev/null; then
    echo "📦 Installation de Vercel CLI..."
    npm install -g vercel
fi

# Build local pour vérifier
echo "🔧 Test du build local..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Erreur: Le build a échoué. Corrigez les erreurs avant de déployer."
    exit 1
fi

echo "✅ Build réussi!"

# Déploiement avec Vercel CLI
echo "🚀 Déploiement sur Vercel..."
vercel --prod

echo "🎉 Déploiement terminé!"

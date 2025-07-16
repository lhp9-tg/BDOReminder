#!/bin/bash

echo "🚀 Préparation du déploiement Vercel..."

# Vérifier que nous sommes dans le bon répertoire
if [ ! -f "package.json" ]; then
    echo "❌ Erreur: package.json non trouvé. Exécutez ce script depuis la racine du projet."
    exit 1
fi

# Build local pour vérifier
echo "🔧 Test du build local..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Erreur: Le build a échoué. Corrigez les erreurs avant de déployer."
    exit 1
fi

echo "✅ Build réussi!"

# Commit et push
echo "📝 Ajout des fichiers pour déploiement..."
git add .

# Demander le message de commit
read -p "💬 Message de commit (ou Entrée pour message par défaut): " commit_message
if [ -z "$commit_message" ]; then
    commit_message="feat: Mise à jour pour déploiement Vercel"
fi

git commit -m "$commit_message"

echo "📤 Push vers GitHub..."
git push

echo "🎉 Prêt pour le déploiement!"
echo ""
echo "Prochaines étapes:"
echo "1. Allez sur https://vercel.com"
echo "2. Connectez votre repository GitHub"
echo "3. Utilisez ces paramètres:"
echo "   - Build Command: npm run build"
echo "   - Output Directory: apps/frontend/dist"
echo "   - Install Command: npm install"
echo ""
echo "Votre app sera disponible sur: https://votre-project.vercel.app"

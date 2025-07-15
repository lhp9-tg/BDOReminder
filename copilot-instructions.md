# BDO Grind Timer

## Description
Application de timer pour les sessions de farm dans Black Desert Online. 

## Fonctionnalités
- Timer de 10 minutes avec son de notification (snap.mp3)
- Pause automatique de 5 minutes toutes les heures (après 6 sessions de 10 minutes) avec son (end.mp3)
- Son de reprise après pause (start.mp3)
- **Timer continue en arrière-plan** : Le timer fonctionne même quand l'onglet n'est pas actif
- Correction automatique du temps écoulé lors du retour sur l'onglet
- Fichiers audio dans le dossier `/audio/`
- Interface moderne et responsive
- Suivi des statistiques (sessions complétées, temps total)

## Technologies
- React 19 avec TypeScript
- Vite pour le build et dev server
- CSS moderne avec gradients et animations
- Fichiers audio MP3 pour les notifications

## Architecture
- `useGrindTimer`: Hook personnalisé pour la logique du timer
- `App.tsx`: Composant principal avec l'interface utilisateur
- Fichiers audio : `snap.mp3` (10 minutes) et `bell.mp3` (1 heure) dans `/audio/`

## Utilisation
1. Cliquer sur "Démarrer" pour lancer le timer
2. Le timer compte 10 minutes, puis joue un son et redémarre
3. Après 6 sessions (1 heure), une pause de 5 minutes est automatiquement déclenchée
4. Possibilité de mettre en pause ou reset à tout moment

## Development
- `npm run dev`: Lance le serveur de développement
- `npm run build`: Build de production
- `npm run preview`: Prévisualise le build de production

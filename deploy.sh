#!/bin/bash

# Deploy BDO Grind Timer Frontend to VPS
echo "🚀 Deploying BDO Grind Timer Frontend to VPS..."

# Configuration
VPS_USER="root"
VPS_HOST="95.111.235.139"
PROJECT_NAME="bdo-grind-timer"
REMOTE_PATH="/opt/$PROJECT_NAME"

# Build locally first
echo "📦 Building project locally..."
npm run build

# Upload files to VPS
echo "📤 Uploading files to VPS..."
rsync -avz --delete \
  --exclude '.git' \
  --exclude 'node_modules' \
  --exclude '.env' \
  . $VPS_USER@$VPS_HOST:$REMOTE_PATH/

# Deploy on VPS
echo "🏗️ Deploying on VPS..."
ssh $VPS_USER@$VPS_HOST << EOF
  cd $REMOTE_PATH
  
  # Stop existing container
  docker-compose down 2>/dev/null || true
  
  # Build and start new container
  docker-compose build --no-cache
  docker-compose up -d
  
  # Clean up unused images
  docker image prune -f
  
  echo "✅ Deployment completed!"
  echo "📊 Container status:"
  docker-compose ps
EOF

echo "🌐 Application should be available at: https://bdo-tracker.thomas-gouel.fr"

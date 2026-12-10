#!/usr/bin/env bash
# Deploy backend S-BIT ke 192.168.169.4
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

REMOTE_HOST="${REMOTE_HOST:-192.168.169.4}"
REMOTE_USER="${REMOTE_USER:-ham}"
REMOTE_DIR="${REMOTE_DIR:-/home/ham/backend}"
PM2_NAME="${PM2_NAME:-backend}"

echo "🚀 Memulai Deployment backend ke ${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_DIR}"

if [ -z "${SSHPASS:-}" ]; then
  read -s -p "🔑 Masukkan password SSH untuk ${REMOTE_USER}@${REMOTE_HOST}: " SSHPASS
  echo ""
  export SSHPASS
fi

if ! command -v sshpass >/dev/null 2>&1; then
  echo "❌ sshpass belum terpasang. Install dulu lalu coba lagi."
  exit 1
fi

echo "📦 1. Mentransfer source ke server..."
sshpass -e rsync -azP --delete \
  --exclude '.git/' \
  --exclude 'node_modules/' \
  --exclude 'uploads/' \
  --exclude 'exports/' \
  --exclude '.env' \
  --exclude '.env.*' \
  --exclude 'deploy_backend.sh' \
  -e "ssh -o StrictHostKeyChecking=no" \
  "$SCRIPT_DIR"/ \
  "${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_DIR}/"

echo "⚙️ 2. Install dependency & restart PM2 di server..."
sshpass -e ssh -T -o StrictHostKeyChecking=no "${REMOTE_USER}@${REMOTE_HOST}" <<EOF
set -euo pipefail

export NVM_DIR="\$HOME/.nvm"
[ -s "\$NVM_DIR/nvm.sh" ] && . "\$NVM_DIR/nvm.sh"

cd "${REMOTE_DIR}"
mkdir -p uploads exports

if command -v pnpm >/dev/null 2>&1; then
  pnpm install
else
  npm install --legacy-peer-deps
fi

if pm2 describe "${PM2_NAME}" >/dev/null 2>&1; then
  pm2 restart "${PM2_NAME}" --update-env
else
  pm2 start index.js --name "${PM2_NAME}" --cwd "${REMOTE_DIR}" --update-env
fi

pm2 save
pm2 status "${PM2_NAME}"
pm2 logs "${PM2_NAME}" --lines 30 --nostream
EOF

echo "✅ Deployment backend selesai!"

#!/usr/bin/env bash
# Deploy frontend S-BIT ke 192.168.169.4
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

REMOTE_HOST="${REMOTE_HOST:-192.168.169.4}"
REMOTE_USER="${REMOTE_USER:-ham}"
REMOTE_WEB_ROOT="${REMOTE_WEB_ROOT:-/var/www/html}"

echo "🚀 Memulai Deployment frontend ke ${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_WEB_ROOT}"

if [ -z "${SSHPASS:-}" ]; then
  read -s -p "🔑 Masukkan password SSH untuk ${REMOTE_USER}@${REMOTE_HOST}: " SSHPASS
  echo ""
  export SSHPASS
fi

if ! command -v sshpass >/dev/null 2>&1; then
  echo "❌ sshpass belum terpasang. Install dulu lalu coba lagi."
  exit 1
fi

cd "$SCRIPT_DIR"

echo "📦 1. Membangun frontend..."
if command -v pnpm >/dev/null 2>&1; then
  pnpm run build
else
  npm run build
fi

if [ ! -f "$SCRIPT_DIR/dist/index.html" ]; then
  echo "❌ Build gagal: dist/index.html tidak ditemukan"
  exit 1
fi

echo "🎨 2. Mentransfer dist ke server..."
sshpass -e rsync -rlz --no-owner --no-group --progress --delete \
  -e "ssh -o StrictHostKeyChecking=no" \
  "$SCRIPT_DIR/dist/" \
  "${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_WEB_ROOT}/"

echo "✅ Deployment frontend selesai!"

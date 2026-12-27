#!/usr/bin/env bash
# Установка GTA «Жизнь Таджикистан» на чистый VPS одной командой (от root):
#
#   curl -fsSL https://raw.githubusercontent.com/habibulloergasev0-blip/telegram-bot/arena/50c5a5cf-telegram-bot/install-on-vps.sh | sudo bash
#
# Что делает: ставит git/curl (Ubuntu/Debian), клонирует репозиторий в /opt/telegram-bot,
# запускает deploy-vps.sh (ставит Docker при отсутствии и поднимает игру на порту 8000).
# Другие параметры: PORT=8080 BRANCH=main bash install-on-vps.sh
set -e

BRANCH="${BRANCH:-arena/50c5a5cf-telegram-bot}"
REPO_URL="https://github.com/habibulloergasev0-blip/telegram-bot.git"
TARGET_DIR="${TARGET_DIR:-/opt/telegram-bot}"
export PORT="${PORT:-8000}"

if [ "$(id -u)" -ne 0 ]; then
  echo "❌ Нужен root. Запустите так:  curl -fsSL <url этого файла> | sudo bash"
  exit 1
fi

if command -v apt-get >/dev/null 2>&1; then
  echo "📦 Устанавливаю git и curl..."
  apt-get update -y >/dev/null || true
  DEBIAN_FRONTEND=noninteractive apt-get install -y git curl >/dev/null || true
fi

if [ -d "$TARGET_DIR/.git" ]; then
  echo "🔄 Репозиторий уже есть в $TARGET_DIR — обновляю..."
  cd "$TARGET_DIR"
  git fetch origin "$BRANCH"
  git checkout "$BRANCH"
  git pull --ff-only origin "$BRANCH"
else
  echo "⬇️ Клонирую игру в $TARGET_DIR..."
  git clone --branch "$BRANCH" "$REPO_URL" "$TARGET_DIR"
  cd "$TARGET_DIR"
fi

echo "🚀 Запускаю деплой (deploy-vps.sh)..."
bash deploy-vps.sh

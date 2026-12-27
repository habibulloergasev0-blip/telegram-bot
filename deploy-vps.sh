#!/usr/bin/env bash
# Деплой GTA «Жизнь Таджикистан» на VPS одной командой.
# Запуск на сервере из папки репозитория:  bash deploy-vps.sh
# Нестандартный порт:                      PORT=8080 bash deploy-vps.sh
set -e
cd "$(dirname "$0")"
PORT="${PORT:-8000}"

if ! command -v docker >/dev/null 2>&1; then
  echo "🐳 Docker не найден — устанавливаю..."
  curl -fsSL https://get.docker.com | sh
fi

echo "🔨 Собираю и запускаю контейнер (порт ${PORT})..."
PORT="$PORT" docker compose up -d --build

IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
echo ""
echo "✅ GTA «Жизнь Таджикистан» запущена!"
echo "   Игра:      http://${IP:-SERVER_IP}:${PORT}"
echo "   Логи:      docker compose logs -f"
echo "   Остановить: docker compose down"
echo ""
echo "⚠️  Не забудьте открыть порт ${PORT} в фаерволе VPS / панели хостера (ufw allow ${PORT}/tcp)."

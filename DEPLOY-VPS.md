# 🖥️ Деплой игры на VPS

Игра — статичный сайт (`index.html` + `style.css` + `game.js`, Three.js грузится с CDN),
поэтому на VPS она работает в одном nginx-контейнере и не требует базы данных.

## ⚡ Самый быстрый способ — одна команда (от root)

```bash
curl -fsSL https://raw.githubusercontent.com/habibulloergasev0-blip/telegram-bot/arena/50c5a5cf-telegram-bot/install-on-vps.sh | sudo bash
```

Скрипт поставит git/curl, склонирует игру в `/opt/telegram-bot` и запустит Docker-контейнер на порту 8000.

## Вариант 1 — Docker вручную

На вашем VPS (Ubuntu/Debian):

```bash
sudo apt update && sudo apt install -y git curl

# Пока PR #1 не смержен — клонируем рабочую ветку.
# После мержа ветку -b можно убрать (игра будет в main).
git clone -b arena/50c5a5cf-telegram-bot https://github.com/habibulloergasev0-blip/telegram-bot.git
cd telegram-bot

bash deploy-vps.sh
```

Скрипт сам поставит Docker (если его нет), соберёт образ и запустит контейнер.
Игра будет доступна на **`http://IP_вашего_VPS:8000`**.

> ⚠️ Откройте порт **8000** в панели хостера и/или фаерволе:
> `sudo ufw allow 8000/tcp && sudo ufw enable`
> Другой порт: `PORT=8080 bash deploy-vps.sh`

Управление:

```bash
docker compose logs -f     # логи
docker compose down        # остановить
docker compose restart     # перезапустить
```

Обновление игры после новых коммитов:

```bash
cd telegram-bot && git pull && docker compose up -d --build
```

Контейнер настроен с `restart: unless-stopped` — игра сама поднимется после перезагрузки VPS.

## Вариант 2 — systemd + Python (без Docker)

```bash
sudo apt update && sudo apt install -y git python3
git clone -b arena/50c5a5cf-telegram-bot https://github.com/habibulloergasev0-blip/telegram-bot.git /opt/telegram-bot
sudo cp /opt/telegram-bot/gta-tajikistan.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now gta-tajikistan
sudo systemctl status gta-tajikistan
```

Игра: `http://IP_вашего_VPS:8000` (порт и папку можно поменять в файле службы:
`WorkingDirectory` и `--bind ... 8000`, затем `sudo systemctl daemon-reload && sudo systemctl restart gta-tajikistan`).

## Домен и HTTPS (по желанию)

Привязать домен и бесплатный HTTPS можно reverse-proxy на том же VPS, например Caddy:

```bash
# Caddyfile:  downtown.example.com { reverse_proxy 127.0.0.1:8000 }
```

или nginx + certbot. Самой игре это не требуется — она открывается и по IP.

## Если не открывается

```bash
docker compose ps                       # контейнер запущен?
docker compose logs --tail=30           # ошибки?
ss -ltnp | grep 8000                    # порт слушается?
sudo ufw status                         # фаервол
curl -I http://localhost:8000           # отвечает ли сам сервер (внутри VPS)
```

## Локальный запуск (для проверки без VPS)

```bash
python3 -m http.server 8000 --bind 0.0.0.0
# http://localhost:8000
```

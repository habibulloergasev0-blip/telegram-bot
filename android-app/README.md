# 📱 Android APK — GTA «Жизнь Таджикистан»

Приложение-обёртка (WebView) над веб-игрой из корня репозитория.
Игра и three.js лежат **внутри APK** (`assets/www`), поэтому работают офлайн;
отдельный сервер/VPS приложению не нужен.

- applicationId: `tj.gta.tajikistan`
- Иконка: флаг Таджикистана + золотая корона + силуэт машины
- Мин. Android: 5.0 (API 21), сборка: JDK 17 + Android SDK 34 + Gradle 8.7 / AGP 8.5

## Как получить APK

**Готовый файл:** релиз `gta-tajikistan-v1.0` на GitHub (скачать `.apk` и установить на телефон,
разрешив установку из браузера/файлов).

**Сборка через GitHub Actions:** push в ветку → workflow **Build Android APK** →
артефакт `gta-tajikistan-apk` (вкладка Actions → нужный запуск → Artifacts).

**Локально:**

```bash
bash android-app/build-apk-local.sh
# APK: android-app/app/build/outputs/apk/debug/app-debug.apk
```

## Как это работает

`MainActivity` открывает `https://game.tajik.local/index.html`, а `WebViewClient`
перехватывает запросы и отдаёт файлы из `assets/www`. Запрос `three.module.js`
с CDN подменяется встроенной копией `assets/www/vendor/three.module.min.js`.

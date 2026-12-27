#!/usr/bin/env bash
# Локальная сборка APK (нужны JDK 17 и Android SDK):  bash android-app/build-apk-local.sh
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WWW="$ROOT/android-app/app/src/main/assets/www"
mkdir -p "$WWW/vendor"
cp "$ROOT/index.html" "$ROOT/style.css" "$ROOT/game.js" "$WWW/"
cd "$ROOT/android-app"
if [ ! -x gradlew ]; then
  gradle wrapper --gradle-version 8.7 --distribution-type bin
fi
chmod +x gradlew
./gradlew assembleDebug
echo "✅ APK: android-app/app/build/outputs/apk/debug/app-debug.apk"

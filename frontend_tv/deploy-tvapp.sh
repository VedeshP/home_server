#!/usr/bin/env bash
# -------------------------------------------------
# simple-deploy.sh – Minimal deployment for Android TV app (Git Bash)
# -------------------------------------------------
# Usage: ./simple-deploy.sh <TV_IP>
#   TV_IP – IP address of the Android TV (e.g. 10.142.190.100)
# -------------------------------------------------
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 <TV_IP>"
  exit 1
fi

TV_IP="$1"
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ANDROID_ROOT="$PROJECT_ROOT/android"
APK_PATH="$ANDROID_ROOT/app/build/outputs/apk/debug/app-debug.apk"

# -------------------------------------------------
# 1️⃣ Build web assets (npm run build)
# -------------------------------------------------
echo "🏗️  Running npm run build …"
pushd "$PROJECT_ROOT" > /dev/null
npm run build
popd > /dev/null

# -------------------------------------------------
# 2️⃣ Copy assets to Capacitor Android project (npx cap copy)
# -------------------------------------------------
if [[ -d "$ANDROID_ROOT/app/src/main/res" ]]; then
  echo "🧹 Removing any ic_launcher.png files to avoid duplicate resources..."
  find "$ANDROID_ROOT/app/src/main/res" -type f -name "ic_launcher.png" -exec rm -f {} +
fi
pushd "$PROJECT_ROOT" > /dev/null
npx cap copy
npx cap sync android
popd > /dev/null

# -------------------------------------------------
# 3️⃣ Build Android debug APK (gradlew)
# -------------------------------------------------
echo "🏗️  Running Gradle clean assembleDebug …"
pushd "$ANDROID_ROOT" > /dev/null
./gradlew clean assembleDebug
popd > /dev/null

# -------------------------------------------------
# 4️⃣ Install APK on TV via ADB
# -------------------------------------------------
if [[ ! -f "$APK_PATH" ]]; then
  echo "❌ APK not found at $APK_PATH"
  exit 1
fi

echo "🚀 Installing APK on TV ($TV_IP)…"
adb connect "$TV_IP:5555" >/dev/null 2>&1 || true
adb -s "$TV_IP:5555" install -r -t -d "$APK_PATH"
# adb uninstall com.vedesh.tvplayer

echo "✅ Installation succeeded!"

# -------------------------------------------------
# 5️⃣ Launch the app automatically (optional)
# -------------------------------------------------
echo "📺 Launching the app on the TV…"
adb -s "$TV_IP:5555" shell am start -n "com.vedesh.tvplayer/.MainActivity"

echo "✅ Done. The TV Player should now appear on the Home screen."

@echo off
echo =========================================
echo 📺 Building TV App (Kotlin Compose)
echo =========================================
call gradlew.bat assembleDebug

if %ERRORLEVEL% neq 0 (
    echo ❌ Build failed! Please check the errors above.
    exit /b %ERRORLEVEL%
)

echo.
echo ✅ Build successful.
echo.
echo =========================================
echo 📡 Installing APK to TV via ADB
echo =========================================
adb install -r app\build\outputs\apk\debug\app-debug.apk

if %ERRORLEVEL% neq 0 (
    echo ❌ Install failed! Check if your TV is connected via ADB (e.g. adb connect IP:PORT).
    exit /b %ERRORLEVEL%
)

echo.
echo 🚀 Starting TV App...
adb shell am start -n "com.vedesh.tvplayer/com.vedesh.tvplayer.MainActivity" -a android.intent.action.MAIN -c android.intent.category.LEANBACK_LAUNCHER

echo.
echo 🎉 Done! Enjoy the show!
pause

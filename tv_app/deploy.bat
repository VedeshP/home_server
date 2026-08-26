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
FOR /F "tokens=1 skip=1" %%A IN ('adb devices') DO (
    SET DEVICE_ID=%%A
    GOTO :do_install
)

:do_install
if "%DEVICE_ID%"=="" (
    echo ❌ Install failed! No devices found.
    exit /b 1
)

echo Using device: %DEVICE_ID%
adb -s %DEVICE_ID% install -r app\build\outputs\apk\debug\app-debug.apk

if %ERRORLEVEL% neq 0 (
    echo ❌ Install failed! Check if your TV is connected via ADB.
    exit /b %ERRORLEVEL%
)

echo.
echo 🚀 Starting TV App...
adb -s %DEVICE_ID% shell am start -n "com.vedesh.tvplayer/com.vedesh.tvplayer.MainActivity" -a android.intent.action.MAIN -c android.intent.category.LEANBACK_LAUNCHER

echo.
echo 🎉 Done! Enjoy the show!
pause

<#
.SYNOPSIS
  Deploy TV Player to Android TV: build assets, copy, build APK, install, launch.

.PARAMETER TvIp
  IP address of the Android TV (e.g. 10.142.91.100).
#>

param(
    [Parameter(Mandatory = $true, HelpMessage = "IP address of the Android TV (e.g. 10.142.91.100)")]
    [string]$TvIp
)

# -------------------------------------------------
# SETTINGS – adjust if the folder layout changes
# -------------------------------------------------
$ProjectRoot = "B:/new_projects/home_server/frontend_tv"
$AndroidRoot = Join-Path $ProjectRoot "android"
$ApkPath    = Join-Path $AndroidRoot "app/build/outputs/apk/debug/app-debug.apk"

# -------------------------------------------------
# 1️⃣ Build the web assets (npm run build)
# -------------------------------------------------
Push-Location $ProjectRoot
Write-Host "🏗️  Running npm run build …"
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Error "❌ npm build failed (exit code $LASTEXITCODE)."
    Pop-Location
    exit 1
}
Pop-Location

# -------------------------------------------------
# 2️⃣ Copy assets into the Capacitor Android project (npx cap copy)
# -------------------------------------------------
Push-Location $ProjectRoot
Write-Host "🔄  Running npx cap copy …"
npx cap copy
if ($LASTEXITCODE -ne 0) {
    Write-Error "❌ npx cap copy failed (exit code $LASTEXITCODE)."
    Pop-Location
    exit 1
}
Pop-Location

# -------------------------------------------------
# 3️⃣ Build the Android debug APK (gradlew)
# -------------------------------------------------
Push-Location $AndroidRoot
Write-Host "🏗️  Running Gradle clean assembleDebug …"
./gradlew clean assembleDebug
if ($LASTEXITCODE -ne 0) {
    Write-Error "❌ Gradle build failed (exit code $LASTEXITCODE)."
    Pop-Location
    exit 1
}
Pop-Location

# -------------------------------------------------
# 4️⃣ Install the APK on the TV via ADB
# -------------------------------------------------
if (-not (Test-Path $ApkPath)) {
    Write-Error "❌ APK not found at $ApkPath"
    exit 1
}

# Ensure TV IP is provided
if (-not $TvIp) {
    Write-Error "❌ TV IP address not supplied. Use -TvIp <IP>."
    exit 1
}

Write-Host "🚀 Installing APK on TV ($TvIp)…"
# Connect to the device (if not already connected)
adb connect "$TvIp:5555" | Out-Null
# Install the APK
adb -s "$TvIp:5555" install -r -t -d "$ApkPath"
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Installation succeeded!"
} else {
    Write-Error "❌ adb install returned error (exit code $LASTEXITCODE)."
    exit 1
}

# -------------------------------------------------
# 5️⃣ Launch the app automatically (optional)
# -------------------------------------------------
# Write-Host "📺 Launching the app on the TV…"
# adb -s "$TvIp:5555" shell am start -n "com.vedesh.tvplayer/.MainActivity"
# Write-Host "✅ Done. The TV Player should now appear on the Home screen."

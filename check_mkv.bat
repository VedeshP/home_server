@echo off
if "%~1"=="" (
    echo Usage: check_mkv.bat "filename.mkv"
    echo Example: check_mkv.bat "Dhurandhar.mkv"
    exit /b 1
)

:: This will run the python script inside the api container!
docker compose exec api python check_mkv.py "/app/media/raw_movies/%~1"

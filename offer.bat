@echo off
chcp 65001 > nul
setlocal

echo ==========================================
echo MULTILEASE - TEST BAT V2
echo ==========================================
echo.

set "IN=%~1"
set "DIR=%~dp0"
set "PIPELINE=%DIR%offer-pipeline.py"

echo [DEBUG] Folder BAT:
echo "%DIR%"
echo.

echo [DEBUG] Wejscie:
echo "%IN%"
echo.

echo [DEBUG] Pipeline:
echo "%PIPELINE%"
echo.

if "%IN%"=="" (
    echo [BLAD] Nie podano pliku.
    pause
    exit /b 1
)

if not exist "%IN%" (
    echo [BLAD] Plik nie istnieje:
    echo "%IN%"
    pause
    exit /b 1
)

if not exist "%PIPELINE%" (
    echo [BLAD] Nie znaleziono pipeline:
    echo "%PIPELINE%"
    pause
    exit /b 1
)

echo [DEBUG] Przechodze do folderu projektu...
cd /d "%DIR%"

echo [DEBUG] Aktualny folder:
cd
echo.

echo [DEBUG] Lista plikow w folderze:
dir /b
echo.

echo [DEBUG] Python:
py --version
echo.

echo [DEBUG] Node:
node --version
echo.

echo [START] Uruchamiam pipeline...
echo ------------------------------------------
py -u "%PIPELINE%" "%IN%"
echo ------------------------------------------

set "ERR=%ERRORLEVEL%"

echo.
echo [DEBUG] Kod zakonczenia pipeline: %ERR%
echo.

echo [DEBUG] Lista PDF po uruchomieniu:
dir /b *.pdf
echo.

echo [DEBUG] Lista JSON po uruchomieniu:
dir /b *.json
echo.

if not "%ERR%"=="0" (
    echo [BLAD] Pipeline zakonczyl sie bledem.
    pause
    exit /b %ERR%
)

echo [SUKCES] Pipeline zakonczony poprawnie.
pause
endlocal
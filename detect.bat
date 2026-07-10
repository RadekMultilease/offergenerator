@echo off
setlocal

REM Change this to your Python script file name
set SCRIPT_NAME=detect.py

REM Move to the folder where this .bat file is located
cd /d "%~dp0"

if "%~1"=="" (
    echo Drag and drop one or more PDF files onto this .bat file.
    echo.
    pause
    exit /b 1
)

if not exist "%SCRIPT_NAME%" (
    echo Python script not found: %SCRIPT_NAME%
    echo Make sure this .bat file is in the same folder as %SCRIPT_NAME%.
    echo.
    pause
    exit /b 1
)

echo Starting PDF analysis...
echo.

:loop
if "%~1"=="" goto done

echo Processing:
echo %~1
echo.

python "%SCRIPT_NAME%" "%~1"

echo.
echo ----------------------------------------
echo.

shift
goto loop

:done
echo Finished.
echo.
pause
endlocal